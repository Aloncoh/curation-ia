# ADR-0024 : Moteur de découverte — tri par importance, moteur de skills, repères OpenRouter, contrôle des annonces manquées

**Statut :** acceptée ; code écrit et testé en local le 2026-12-11, envoyé sur `main` le 2026-12-13 ; effet en ligne pas encore mesuré.
**Date :** 2026-12-11
**Décideurs :** l'utilisateur (cahier des charges « Amélioration du moteur de découverte », « Oui, lance A à E », cahier des charges « Skill Discovery Engine »), Claude (voie technique)

## Contexte

Audit du 2026-12-09 ([docs/audit-decouverte-2026-12-09.md](../audit-decouverte-2026-12-09.md)), sur 42 annonces réelles du 3 au 9 décembre : 5 publiées, 3 examinées, 11 collectées mais jamais lues par la rédaction, 23 absentes de la collecte. Causes mesurées :

- **Cadence :** la chaîne ne tourne que 2 à 3 fois par jour (le déclencheur externe ne part pas).
- **Débit :** 1 780 actualités collectées en 7 jours, 203 examinées. Le même événement prenait plusieurs places.
- **Sources :** des journaux de versions officiels n'étaient pas suivis (Claude, plateforme Claude, MiniMax, DeepSeek…).
- **Dépôts :** recherche triée par total d'étoiles avec un seuil de 100 : toujours les mêmes profils, du spam, aucun skill récent.

Contraintes : aucune dépense nouvelle (5 $ par mois en tout), aucun contournement de refus (robots.txt, 403, conditions d'utilisation), rien d'inventé, un skill découvert n'est jamais exécuté.

## Décision

Quatre mécanismes déterministes, sans appel au modèle, branchés sur l'architecture existante.

### 1. Ordre de la file de rédaction (`src/selection/importance.ts`)

Les actualités récentes non examinées sont regroupées par événement, notées, puis servies par lots avec des quotas.

**Regroupement.** Deux titres décrivent le même événement s'ils nomment le même modèle (famille + version, par exemple « minimax m4 ») ou partagent au moins 60 % de leurs mots utiles. La tête du groupe est la source officielle ; les autres membres passent après tous les événements.

**Note d'un événement (points) :**

| Signal | Points |
|---|---|
| Sortie de modèle (famille connue + version dans le titre) | +6 |
| Produit phare (ChatGPT, Codex, Claude, Gemini, Dots…) | +5 |
| Modèle référencé par une place de marché (OpenRouter) | +4 |
| Signalé par une lettre de veille | +3 |
| Annonce importante en attente depuis plus de 24 h (rattrapage, seulement si la note atteint déjà 6) | +3 |
| Fonctionnalité ou lancement, quand le titre parle d'IA | +2 |
| Le titre parle d'IA | +2 |
| Source officielle de l'éditeur | +2 |
| Levée de fonds, rachat, partenariat | +2 |
| Retenu par le tri des titres (ADR 0015) | +2 |
| Chaque autre source indépendante (3 au plus) | +1,5 |
| Création indépendante (« Show HN », « I built »…) | +1 |
| Modèle vu seulement par une page de plan de site | +2 (à la place de +6) |
| Modèle vu seulement par sa distribution (« now available on… ») | +3 (à la place de +6) |
| Conversion d'un modèle existant (GGUF, NVFP4…) | pas de points de sortie |
| Version corrective d'un dépôt | −3 |
| Article promotionnel ou générique | −3 |
| Incident | −5 |

**Quotas par lot de 30 :** 4 événements par entreprise, 3 par source. Un événement en trop attend le lot suivant ; rien n'est supprimé.

La popularité n'entre pas dans la note. La note règle un ordre d'examen : la décision de publier reste celle de la grille et des contrôles existants.

### 2. Moteur de skills (`src/ressources/skills.ts`)

Une porte d'entrée de plus vers la chaîne des découvertes (ADR 0011), à chaque passage de `ressources -- decouvrir` :

1. **Dépôts suivis** (officiels Anthropic, OpenAI, Hugging Face, Vercel, puis ceux que le moteur trouve) : l'arbre du dépôt est relu et comparé au relevé précédent. Un `SKILL.md` de plus est un skill ajouté par un commit, même dans un dépôt ancien.
2. **Recherche GitHub** de dépôts créés depuis 30 jours, **sans seuil d'étoiles**, par 44 requêtes tournantes dont 36 thèmes (frontend, backend, tests, DevOps, sécurité, mobile, data, finance…).
3. **Recherche de code** `filename:SKILL.md`, tentée seulement avec un jeton (l'API la refuse sans).
4. **Registre des créateurs** : les nouveaux dépôts publics d'un créateur déjà découvert sont examinés.

Un candidat n'est gardé que si son arbre contient réellement un `SKILL.md`. Les deux dépôts les plus récents passent d'abord, quel que soit leur nombre d'étoiles, puis ceux qui gagnent le plus d'étoiles par jour ; deux par thème au plus, les thèmes les moins vus d'abord.

**Nouveau ou ancien :** un skill est « nouveau » si le premier commit de son fichier a moins de 14 jours ; sinon c'est un skill ancien découvert aujourd'hui, et la sortie le dit. Sans date établie, il n'est pas dit nouveau.

**Incrémental :** l'état (dépôts suivis, créateurs, skills vus, rang de la prochaine requête) est gardé dans le réglage `decouverte.skills.etat`. Un passage envoie une trentaine de requêtes (limites lues le 2026-12-09 : 60 par heure sans jeton, 1 000 avec ; recherche 10 puis 30 par minute) et s'arrête au premier 403 ou 429.

**Sécurité :** le moteur ne lit que l'API de GitHub. Aucun fichier de skill n'est téléchargé pour être exécuté ou installé ; son contenu reste une donnée non fiable.

La découverte générale change aussi : tri par étoiles gagnées par jour (au lieu du total) et filtre des dépôts indésirables (cartes virtuelles, clones à double tiret…), comptés comme écartés.

### 3. Repères OpenRouter (`src/collect/openrouter.ts`)

Nouveau type de source `openrouter_models` : les modèles référencés depuis moins de 10 jours deviennent des documents avec fenêtre de contexte, sortie maximale, modalités, prix par million de jetons, et cinq modèles référencés juste avant (un par éditeur) pour comparer. Chaque chiffre est celui d'OpenRouter, écrit comme tel dans la capture : « published by OpenRouter; they are not measured by this site ». Aucun benchmark n'est repris.

### 4. Contrôle des annonces manquées (`src/selection/manquees.ts`)

À chaque cycle, `npm run etat` liste les annonces importantes (note ≥ 6) détectées depuis plus de 24 h et jamais examinées, hors événements déjà traités sous une autre actualité. Au-delà de 48 h, un avertissement est émis dans le journal du cycle. Les mêmes annonces gagnent 3 points dans la file (rattrapage).

## Options envisagées

| Option | Appréciation |
|---|---|
| **Tri déterministe + quotas (retenue)** | Gratuit, explicable, testable ; formule à entretenir à la main. |
| Faire noter chaque titre par le modèle | Meilleure compréhension des titres ; coût par cycle, incompatible avec 5 $ par mois à ce volume. |
| Regroupement par plongements sémantiques | Demandé dans le cahier des charges (« recherche sémantique et clustering ») ; exige un service ou une base vectorielle, écartés par la stack sans besoin démontré. La clé de modèle et le recouvrement de mots couvrent les cas mesurés. |
| Garder le seuil de 100 étoiles pour les skills | Simple ; exclut par construction les skills qui viennent de sortir. |
| Lire skills.sh, Glama, Smithery | Refusés par robots.txt, clé ou compte requis : non contournés. |

## Compromis

- La formule reconnaît les familles de modèles connues. Un éditeur inconnu passe par OpenRouter, une lettre de veille ou plusieurs sources.
- Sans seuil d'étoiles, le moteur de skills ramène des dépôts de qualité inégale. La vérification du `SKILL.md`, le filtre des indésirables, 4 candidats au plus par passage et la grille existante limitent le bruit ; la grille coûte un appel par candidat.
- Les thèmes viennent de mots-clés sur le nom et la description : une ressource mal nommée tombe dans « autre ».
- Le rejeu de l'ordre sur la semaine du 3 au 9 décembre donne un gain modeste (voir Conséquences) : le débit dépend d'abord de la cadence des cycles.

## Conséquences

Mesures du 2026-12-11 :

- **Sources :** 12 nouvelles sources collectent réellement en local ; 6 des 23 annonces de référence absentes de la collecte sont désormais collectées (Claude changelog, MiniMax). 2 sources restent différées (Chrome Releases, Perplexity).
- **Ordre de la file (rejeu sur 1 618 actualités, lecture seule de la base en ligne) :** annonces de référence dans les 210 premières places, 9 avant et 10 après ; dans les 420 premières, 11 avant et 13 après. MiniMax M4 passe du rang 21 au rang 2, Cognition de 745 à 33 ; MAI-Transcribe recule (983 à 1 541).
- **Moteur de skills (deux passages réels, sans jeton) :** 29 requêtes par passage ; 12 dépôts de skills retenus, créés entre le 1er et le 11 décembre, de 0 à 58 étoiles ; 146 fichiers `SKILL.md` relevés dans six dépôts de référence.
- **OpenRouter (collecte réelle) :** 5 modèles récents, dont Nano Banana 3, Qwen4 35B, MiniMax M4, GLM 5.4.
- **Contrôle (base en ligne, lecture seule) :** 10 annonces importantes en attente depuis plus de 24 h, dont 9 depuis plus de 48 h (Arcus, Grok Build Multiplayer Agents…).

Non mesuré : l'effet en ligne (rien n'est déployé), la recherche de code avec le jeton de GitHub Actions, l'effet du filtre élargi de Hacker News.

## Actions

1. Envoyé sur `main` le 2026-12-13 à la demande de l'utilisateur ; refaire la mesure de couverture après quelques cycles.
2. Vérifier au premier cycle en ligne que le jeton d'Actions est accepté par la recherche de code ; sinon la porte reste fermée, sans effet sur les autres.
3. Rétablir le déclencheur externe (compte de l'utilisateur) : aucune formule ne compense 2 à 3 cycles par jour.
4. Collections thématiques (`npm run ressources -- collections`) : l'assemblage existe et ne publie rien. Le format de publication d'une collection reste à soumettre à l'utilisateur.
