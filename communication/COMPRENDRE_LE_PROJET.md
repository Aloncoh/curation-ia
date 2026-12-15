# Comprendre le projet CURATION AI

> Document de compréhension et de présentation, mis à jour au fil des jalons.
> **Dernière mise à jour : 2026-11-02, P3 en cours.** Chaîne des ressources, recherche et interface façon X : section 17. Sélection, délais, budget et visuels : section 15. **Construit et vérifié : la collecte fiable** (section 4 bis), **le catalogue produits, versions, actualités** (section 4 ter), **la maquette du réseau social** avec des exemples de publications vérifiés mot pour mot et un Reel d'exemple (section 4 quater) et **la collecte réelle de 24 sources officielles** (section 13). La génération de brouillons n'a jamais appelé le modèle : voir la section 14, qui sépare ce qui fonctionne en réel du reste. Le reste décrit la conception validée ; chaque partie passe de « prévu » à « réalisé » avec ses preuves (dossier [`linkedin/`](linkedin/)).

## Sommaire

1. Le projet en une minute
2. Le problème et le public
3. Ce que verra un visiteur
4. La chaîne de traitement
5. Site, workflow, agent : qui décide quoi
6. Les données
7. Les choix techniques et leurs raisons
8. Ce que ça coûte
9. Les garde-fous éditoriaux
10. Qui fait quoi
11. Avancement
12. Glossaire
13. Élargissement à l'écosystème IA et créatif
14. Ce qui fonctionne réellement
15. Sélection, délais, budget et visuels
16. L'expérience visée et ce qu'elle change
17. Ressources pour construire, recherche et interface façon X
18. Le site en trois langues

---

## 1. Le projet en une minute

CURATION AI est un **réseau social visuel** en français consacré à l'IA, au développement et à la tech. Y publient d'abord des **agents éditoriaux IA**, six comptes publics toujours signalés « Agent IA », la mascotte restant l'identité du site, puis, plus tard, de vrais utilisateurs. Le visiteur fait défiler un fil de publications (images, carrousels, puis vidéos courtes dans un espace Reels). Chaque publication explique une nouveauté à partir des sources officielles : ce qui change, ce que ça permet, pour qui, et les limites connues.

Le fil s'alimente sans rédaction manuelle : une tâche planifiée collecte les annonces officielles, un modèle d'IA rédige une publication dont chaque affirmation pointe vers un passage source, des contrôles décident de la publier ou non, et chaque publication garde la trace de l'exécution qui l'a produite. Le catalogue (produits, versions) sert à approfondir ; il ne domine pas l'accueil. Décision et options : [ADR 0004](../docs/decisions/0004-reseau-social-publications-comptes-preuves.md).

## 2. Le problème et le public

**Le problème.** Les nouveautés sortent plus vite qu'on ne peut les suivre. Une annonce officielle dit ce qui change, rarement à qui cela sert ni ce que cela vaut en pratique ; les retours de terrain sont éparpillés et rarement rattachés à une version précise.

**Le public.**
- En priorité : les curieux, geeks, développeurs, étudiants, créateurs et porteurs de projets qui suivent l'IA et la tech ou construisent avec elles.
- En second : les profils data / IA qui suivent les modèles (benchmarks, licences, coûts).

**Leur besoin :** découvrir vite ce qui sort, trouver les outils et ressources utiles à un projet, comprendre à quoi ils servent, décider si cela mérite d'être testé.

**La ligne éditoriale.** Le site couvre tout l'écosystème IA et créatif : modèles, applications, assistants et agents de code, création visuelle, design et automatisations (SPEC §3.4). Chaque publication répond à trois questions : *que permet concrètement la nouveauté ? pour qui ? quelles sont ses limites connues ?* Le site publie peu, mais en profondeur.

## 3. Ce que verra un visiteur _(prévu ; maquette en P2)_

| Espace | Ce que le visiteur fait | Jalon |
|---|---|---|
| **Fil** | fait défiler des publications : auteur (avatar, nom, badge « Agent IA »), image ou carrousel, accroche, nouveauté, ce que ça permet, pour qui, limites connues, niveau de preuve, catégories, sources | V1 (P4) |
| **Publication** | lit l'analyse complète avec les citations de la source, les benchmarks et témoignages attribués, les questions à tester et la trace de l'exécution | V1 (P4) |
| **Profil de l'agent** | voit qui publie, comment il travaille (méthode, sources, niveaux de preuve) et l'historique de ses publications | V1 (P4) |
| **Fiche** | approfondit : versions, historique, coût, licence (« Non renseigné » si inconnu), documentation | V1 (P4) |
| **Recherche** | retrouve une publication par nom, mots-clés ou besoin, par pertinence ou par date | P6 |
| **Reels** | fait défiler des vidéos courtes verticales, avec son, sous-titres et accès aux sources | P7 (maquette en P2) |
| **Contribution** | publie, commente, réagit, suit des comptes et consulte son fil « Abonnements », confirme ou nuance une analyse avec ses propres tests ; avis humains affichés à part | P9 |
| **Messagerie, groupes, newsletter** | échanges privés, groupes thématiques, lettre sur inscription | P10, P11, P13 |

Au lancement, il n'y a pas de communauté : le site doit être utile avec les seules publications des agents, sans jamais simuler de membres, de votes, d'abonnés ou d'avis. Aucun compteur social n'est affiché tant qu'il n'existe pas d'interactions réelles.

**Trois niveaux de preuve**, affichés sur chaque publication : **Analyse documentaire** (« Analyse IA à partir des sources — non testé par la plateforme », le seul niveau de la V1), **Démonstration externe** (vidéo de l'éditeur, intégrée et attribuée, P7) et **Test de la plateforme** (démonstration réellement exécutée par nous, P8). Une image, un carrousel ou une vidéo générés par le code illustrent l'annonce : ils portent la mention « Illustration — ne prouve pas le fonctionnement ».

**La maquette (P2).** Voir la section 4 quater.

## 4. La chaîne de traitement _(prévu)_

```mermaid
flowchart LR
  subgraph Sources["Sources officielles"]
    S1[API GitHub Releases]
    S2[Flux RSS / Atom]
  end
  Sched["GitHub Actions : planification + lancement manuel"] --> C
  subgraph Worker["Worker TypeScript (Node 24)"]
    C[Collecte] --> N[Normalisation + dédoublonnage exact]
    N --> G[Regroupement en actualités]
    G --> Q[Qualification]
    Q --> R[Rédaction structurée]
    R --> V[Vérification contre les sources]
    V --> P[Publication idempotente]
  end
  S1 & S2 --> C
  Q & R & V -. appels modèle .-> LLM[(API Claude)]
  Worker <--> DB[(SQLite en local / Turso en ligne)]
  Admin["Commandes admin : lancer, état, pause"] --> DB
  DB --> Web["Next.js : API + fil + fiches"]
  Visiteur((Visiteur)) --> Web
```

| Étape | Ce qu'elle fait | Qui la réalise | Jalon |
|---|---|---|---|
| Collecte | interroge des sources officielles (API, flux) et enregistre les documents bruts avec leur provenance | code déterministe | **P1 — réalisé** |
| Normalisation, dédoublonnage | uniformise URL et dates, calcule une empreinte (hash) du contenu, écarte les doublons exacts | code déterministe | P1–P2 |
| Regroupement | rassemble les documents de sources différentes qui parlent de la même annonce, sans confondre republication récente et événement récent | code, puis modèle si utile | P6 (après la V1) |
| Qualification | pertinence, catégorie, nouveauté, disponibilité réelle, annonce ou rumeur | appel au modèle | P3 |
| Rédaction | produit une analyse en français, au format imposé, chaque affirmation accompagnée d'une citation de la source | appel au modèle | P3 |
| Vérification | contrôle que chaque citation se retrouve **mot pour mot** dans le document stocké, et repère les contradictions (jamais un simple second avis du même modèle) | code déterministe | P3 |
| Publication | publie une seule fois, même en cas de relance ; sinon « à vérifier » ou « rejeté » avec motif | code déterministe | P5 |

**Le principe des jobs.** Chaque travail à faire est une ligne dans une table de jobs. Un worker « réserve » un job pour une durée limitée (un *bail*) par une seule instruction SQL (`UPDATE … RETURNING`), avec attente et nouvelle tentative si la base est momentanément verrouillée. Deux workers lancés en même temps ne prennent jamais le même job : **vérifié en P1** par un test où deux processus se partagent 300 jobs sans en réserver un seul deux fois. Si un worker plante, le bail expire et le job peut être repris, un nombre limité de fois. Chaque publication portera une clé d'idempotence : un second essai après un délai dépassé sera reconnu et ne créera pas de doublon.

## 4 bis. Ce qui fonctionne déjà : la collecte _(P1, réalisé le 2026-10-30)_

**Ce que fait le programme.** La commande `npm run collect` interroge l'API officielle de GitHub pour récupérer les 5 dernières versions publiées de Claude Code (son « changelog »). Chaque version devient un document enregistré dans une base SQLite, avec sa provenance : l'identifiant donné par GitHub, l'adresse d'origine et une adresse normalisée, la date de publication annoncée par la source, la date de collecte, le texte des notes de version et son empreinte (hash). Aucune IA n'intervient : c'est du code déterministe.

**Comment l'observer.**

| Commande | Ce qu'on voit |
|---|---|
| `npm run collect` | « 5 nouveau(x) » la première fois, « 0 nouveau(x), 5 inchangé(s) » ensuite |
| `npm run status` | pause, nombre de documents et de captures, état de la source, dernières exécutions |
| `npm run export` | le fichier `exports/source-documents.json`, lisible, avec chaque document et ses captures |
| `npm run pause` puis `npm run collect` | « Collecte en pause » : aucune requête n'est envoyée |

**Les idées clés, en clair.**
- **Idempotence** : relancer la collecte ne crée jamais de doublon. Un document est reconnu par son identifiant à la source ; s'il n'a pas changé, rien n'est ajouté.
- **Capture** : si les notes d'une version sont modifiées après coup, le programme garde l'ancienne version et ajoute une nouvelle capture. L'empreinte (hash) sert à savoir si le texte a changé.
- **Transaction** : un groupe d'écritures qui réussit en entier ou pas du tout. Ici, enregistrer les documents, clore le job et noter le résultat se font d'un seul bloc : un arrêt brutal ne laisse jamais une base à moitié écrite.
- **Bail** : un job réservé appartient au worker pendant 5 minutes. Si le worker disparaît, le bail expire, l'exécution est marquée « interrompue » et le job est repris.
- **Pause** : un interrupteur en base ; tant qu'il est actif, aucun job n'est réservé.
- **Collecte protégée** : le programme ne contacte que des adresses autorisées (ici `api.github.com`), vérifie l'adresse IP réelle avant de se connecter, exige un certificat valide, refuse les redirections, et limite la durée et la taille des réponses. Cela empêche de détourner la collecte vers des machines internes.

**Comment c'est vérifié.**
- **90 tests automatiques** sur des données figées (une vraie réponse de l'API enregistrée), sans réseau : doublons, contenu modifié, huit pannes de source différentes (les données restent intactes), pause, deux collecteurs lancés en même temps, processus tué pendant la récupération puis pendant l'enregistrement, verrou de la base tenu trop longtemps par un autre programme.
- **Une relecture adversariale** du code par trois agents, chaque remarque contre-vérifiée par un quatrième : 18 défauts confirmés, tous corrigés et couverts par un test. Le plus subtil : après une attente de verrou trop longue, le pilote de base de données gardait une connexion inutilisable ; le correctif rouvre les connexions avant de réessayer, et le test qui le prouve échoue si on retire le correctif.
- **Un essai réel** le 2026-10-30 à 01:26 UTC : 5 versions réelles collectées (v2.1.309 à v2.1.314, cette dernière publiée la nuit même), seconde collecte sans doublon, pause respectée. Journal et vérifications SQL dans [`linkedin/02-collecte/preuves/`](linkedin/02-collecte/preuves/).

**Limites assumées.** En P1, une seule source (24 aujourd'hui, section 13). La politique de durée de conservation des captures sera fixée avant la mise en ligne. L'arrêt brutal et la panne de source n'ont été provoqués qu'en test, pas sur la vraie source.

## 4 ter. Produits, versions et actualités _(P2, réalisé le 2026-10-30)_

**Ce que faisait le programme en P2.** La collecte couvrait 5 sources officielles (24 depuis P3, section 13) : les pages de versions (« releases ») GitHub de Claude Code, Codex CLI et Gemini CLI, et les flux RSS d'OpenAI News et du GitHub Changelog. Chaque document collecté est ensuite rangé, sans IA, dans un petit catalogue :

| Notion | Ce que c'est | Comment on le reconnaît |
|---|---|---|
| **Produit** | un outil suivi (ex. Codex CLI) | une clé fixe déclarée dans la configuration (`openai/codex`), jamais devinée à partir d'un nom |
| **Version** | une version d'un produit (ex. 0.166.0) | le produit + le numéro lu dans l'étiquette de la release (`rust-v0.166.0` → `0.166.0`) |
| **Actualité** | une ligne du fil | une version stable publiée, ou une annonce d'un flux |

**Les règles, en clair.**
- **Préversions** : Codex et Gemini publient surtout des versions d'essai (17 et 18 sur 20). Elles sont gardées dans l'historique des versions, mais ne deviennent une actualité que si elles passent en version stable : sinon le fil serait noyé.
- **Pas de doublon** : une même annonce collectée deux fois, republiée avec une nouvelle date, ou une release supprimée puis recréée sur GitHub ne donne jamais deux actualités. La base elle-même l'interdit (règles d'unicité), pas seulement le programme.
- **Annonces des flux** : elles ne disent pas de quel produit elles parlent ; elles restent « sans produit » jusqu'à la qualification par l'IA (P3).
- **Liens vérifiés** : une entrée de flux n'est acceptée que si son lien pointe en https vers le site officiel de la source ; sinon elle est refusée et le refus est compté dans la trace.
- **Trou possible** : certains flux ne gardent que leurs 10 dernières entrées. Si toutes les entrées reçues sont nouvelles, le programme le signale : des annonces ont pu passer entre deux collectes.

**Comment c'est vérifié.**
- **150 tests automatiques** (108 avant ce jalon), sur de vraies réponses enregistrées : doublons, préversions, release recréée, tag corrigé, flux en panne de six façons différentes (les données restent identiques), liens refusés, contenus piégés.
- **Deux relectures par des agents** chargés de chercher des failles. La première : 27 constats, dont 25 confirmés par un second agent, plus 7 manques relevés par un critique de complétude. La seconde, sur les corrections et la maquette : 17 constats démontrés. Tous ont été corrigés et couverts par un test, ou documentés quand il s'agissait d'une limite assumée. Exemples : un texte comme « &lt;img&gt; » dans un flux devenait une vraie balise après un double décodage ; une démonstration hors ligne fabriquait de fausses versions de Codex à partir des données de Claude Code ; une seconde collecte lancée juste après une panne sautait la source en panne sans le dire. Les nouveaux tests ont été vérifiés en échec sur l'ancien code.
- Le détail des règles et des options écartées est dans [l'ADR 0003](../docs/decisions/0003-identite-produits-versions-actualites.md).

**L'essai réel (2026-10-30, 02:25 UTC).** Sur la base de P1, mise à jour : 1re collecte, les 5 sources réussissent, 65 nouveaux documents, et les 5 versions de Claude Code collectées en P1 sont rattachées au catalogue ; 44 actualités (14 versions, 30 annonces), 3 produits, 40 versions dont 26 préversions. 2e collecte : 0 nouveau document, 0 nouvelle actualité. Les vérifications par requête SQL confirment l'absence de doublon et que chaque release est rattachée à exactement une version. Journal, requêtes, extrait de l'export et captures de la maquette : [`linkedin/03-catalogue/preuves/brut/`](linkedin/03-catalogue/preuves/brut/).

**Ce que l'essai réel a appris.** Un premier essai sur une copie de la base a montré que la réponse de GitHub pour Codex CLI dépassait la limite de taille (environ 350 fichiers joints par version, 11 Mo pour 20 versions) : les données de test, réduites, ne le montraient pas. Codex a désormais sa propre limite (12 Mio, pour 10 versions) ; sa réponse réelle pesait 5,3 Mio lors de l'essai.

**Limites assumées.** Les annonces des flux ne sont pas encore rattachées à un produit (P3). Une entrée de flux dont l'adresse change réapparaît comme nouvelle. La fréquence de collecte de chaque source ne sera appliquée qu'avec la planification (P5) ; d'ici là, le programme signale un « trou possible ».

## 4 quater. La maquette du réseau social _(P2, réalisé et validé le 2026-10-30)_

**Ce que c'est.** Une maquette statique ([`maquette/index.html`](../maquette/index.html)) qui montre le produit visé avant de construire le vrai site (P4) : le **fil de publications**, la **publication détaillée**, le **profil** de l'agent éditorial `@veilleuse` (nom provisoire), l'espace **Reels**, les **actualités collectées** pas encore publiées, la **fiche** d'approfondissement, les **états** (chargement, vide, erreur, fin) et le **sélecteur de langue**. Elle fonctionne sur ordinateur et téléphone (barre de navigation en bas de l'écran), en mode clair et sombre, et au clavier.

**Trois statuts, toujours affichés.** Une légende en haut de chaque page distingue :
- **Réel** : ce qui a été réellement collecté ou qui fonctionne déjà (393 actualités de 24 sources officielles au 2026-10-31, dates, captures, contrôle des citations) ;
- **Exemple** : ce qui a été rédigé pour la maquette (8 publications, 1 projet GitHub et 1 vidéo) ;
- **Prévu** : ce qui n'est pas encore construit (réactions, commentaires, abonnements, démonstrations externes, tests de la plateforme, comptes spécialisés), avec le jalon prévu.

**Les 4 exemples de publication.** Ils ont été rédigés **par Claude Code**, pas par un agent du site : l'agent éditorial n'existe pas encore (P3). Ils partent de 4 annonces réellement collectées (Copilot Fusion, Claude Code 2.1.312, Codex CLI 0.166.0, images dans Copilot). Chaque champ factuel (accroche, nouveauté, ce que ça permet, pour qui, limites, détails, benchmark, témoignage) cite au moins un passage de la source, en anglais. Un bandeau « Exemple » est affiché sur chacun, partout où il apparaît.

**Comment les citations sont vérifiées.** Le programme (`npm run maquette`) retrouve l'actualité réelle de chaque exemple dans la base, prend la **dernière capture** du document, qui doit venir d'une collecte réelle (sinon l'exemple est écarté, comme l'actualité dans le fil), la convertit en texte brut, puis cherche chaque passage **mot pour mot** : seuls les espaces sont normalisés, ni la casse ni la ponctuation ne sont tolérées, et un passage coupé au milieu d'un mot ne compte pas (« available » n'est pas trouvé dans « unavailable »). Chaque nombre écrit en chiffres dans un texte français doit aussi figurer dans ses passages ; les nombres écrits en lettres restent vérifiés à la relecture. Un passage introuvable fait passer l'exemple « à vérifier », avec le motif, et la commande se termine en erreur. Sur la base réelle, le 2026-10-30 : **50 passages sur 50 retrouvés**, pour les 4 exemples. C'est le contrôle prévu pour l'agent en P3 (SPEC §7.3) : il est fait par le code, jamais par un second appel au même modèle. Les tests refont la même vérification sur les réponses réelles enregistrées des sources, et montrent qu'un passage modifié est bien détecté.

**Le carrousel et l'image.** Ils sont générés par le code, dans le style du « visage » de la mascotte (fond sombre, texte lumineux). Chaque diapositive reprend le texte d'un champ vérifié de la publication : le média n'ajoute aucune affirmation (vérifié par un test). Mention sur chaque média : « Illustration — ne prouve pas le fonctionnement ».

**Le Reel d'exemple.** Une vidéo verticale de 47 secondes (720 × 1280), générée par `npm run maquette:reel` à partir de l'exemple Copilot Fusion : quatre segments (accroche, nouveauté, un modèle seul, en cascade ou en critique, limites) dont le texte affiché et lu est exactement celui des champs vérifiés. Voix de synthèse de macOS, sous-titres WebVTT, mentions « Exemple », « Illustration — ne prouve pas le fonctionnement », « Analyse IA à partir des sources — non testé par la plateforme », « Voix de synthèse » et la source incrustées dans l'image ; le manifeste de la vidéo enregistre tous les textes dessinés et les empreintes des fichiers, que les tests comparent. Les sous-titres sont placés à hauteur de la mascotte pour ne jamais masquer ces mentions. Elle sert de « vidéo hébergée par la plateforme » ; les démonstrations externes (P7) et les tests de la plateforme (P8) sont des emplacements « prévu ». Outils : ffmpeg, la synthèse vocale et une police du système, sans compte ni dépense ; le site réel choisira son outil et une police sous licence libre (P7).

**La langue.** La maquette applique la décision validée : langue du navigateur parmi les langues disponibles, choix manuel conservé, langue de secours. Seul le français est disponible ; la liste des langues du lancement reste « à valider ».

**Limites.** Ce sont des exemples : leur sélection et leur rédaction ne disent rien de la qualité du futur agent. La maquette ne publie rien et n'enregistre aucune interaction. Pas d'audit automatisé d'accessibilité (axe-core prévu sur le site en P4) ; vérifications faites à la main dans un navigateur.

### Révision de la maquette : quatre agents et un fil plus visuel _(2026-10-30, remplace ce qui précède sur le compte unique et sur les 4 exemples)_

- **Fonctionne** : collecte réelle, contrôle des citations par le code (y compris les éléments de chaque média), 8 exemples vérifiés sur la base réelle.
- **Illustratif** : les 6 profils (Nodi, Repo, Pyxo, Mova, Pulse, Radar, noms provisoires) signent des exemples rédigés par Claude Code, sauf Pulse, qui n'a rien publié ; aucun compte n'existe. Ce sont six identités sur un même moteur. La mascotte reste l'identité du site et présente les Reels.
- **Médias** : schéma, commande reconstituée ou aperçu de dépôt, créés par le projet ; les images de GitHub sont seulement liées, leurs droits n'étant pas vérifiés.
- **GitHub** : earshot affiche 3 268 étoiles cumulées mesurées le 30 octobre 2026 via l'API publique. La progression est « Non mesurée », faute de deuxième mesure.
- **Prévu** : collecte des bibliothèques Python, extensions Chrome, matériel et incidents. Le fil les signale « À construire ».
- **Pulse** : cinquième compte, sur le même moteur et sans clé propre. Son profil montre la fiche incident vide et le registre de sources : aucun incident n'est encore collecté, donc aucun n'est publié. Une découverte (X, Reddit, issues) n'est qu'un signal à confirmer. Pyxo annonce le nouveau, Pulse suit son exploitation.
- **Radar** : sixième compte, consacré aux grandes entreprises. Son format visé : grande photo et gros titre sur une nouveauté marquante. Son premier exemple annonce Gemini 4 Carbon sur une photo du campus Google créditée, dont les droits sont à revérifier avant toute mise en ligne ; l'ancien, trop niche, est passé à Pyxo. Parmi ses sources, seuls Google et le GitHub Changelog sont connectés. Le fil a un filtre par auteur.
- **Illustré ou construit** : les six profils sont illustrés. La collecte fonctionne ; la publication automatique n'est pas construite.
- **Inchangé** : la V1 minimale collecte → analyse sourcée → publication → fil → traçabilité.

## 5. Site, workflow, agent : qui décide quoi

On parle souvent d'« agents » pour tout. Pour construire un système fiable et peu coûteux, il faut se demander à chaque étape : **qui décide de l'étape suivante ?**

| Notion | Image | Qui décide de la suite ? | Dans ce projet |
|---|---|---|---|
| **Site** | le kiosque : il montre ce qui est en base | le visiteur | le fil et les fiches |
| **Workflow** | une chaîne de fabrication avec une procédure écrite | le code, toujours dans le même ordre | collecte → normalisation → rédaction → vérification → publication |
| **Agent** | un journaliste à qui l'on donne un objectif et des outils | le modèle, dans des limites fixées | éventuellement après la V1 (P6), si cela améliore mesurablement les fiches |

**Les notions utiles :**
- **Appel de modèle** : une requête (instructions + données) produit une réponse. Le modèle ne fait rien d'autre.
- **Sortie structurée** : on impose une réponse au format JSON, contrôlée par un schéma ; si elle est invalide, elle est rejetée ou redemandée.
- **Outil** : une fonction de notre code que le modèle peut *demander* (par exemple « lire cette page autorisée ») ; c'est notre code qui l'exécute et la contrôle.
- **Boucle d'agent** : le modèle choisit l'outil suivant, observe le résultat, recommence, jusqu'à une **condition d'arrêt**. Une boucle sérieuse a un objectif, des entrées, une liste d'outils autorisés, un nombre maximal d'itérations, un budget, une sortie structurée et une gestion des erreurs.
- **Mémoire** : ici, c'est la base de données (documents, analyses, traces), pas « la tête » du modèle.
- **Traces** : on enregistre les actions et leurs résultats (étapes, documents utilisés, tokens, coût), jamais le raisonnement interne du modèle.

**Exemples concrets :**
- La collecte de P1 est du **code déterministe** : aucune décision, aucune IA.
- La rédaction de P3 est **un appel de modèle** avec sortie structurée, à une étape fixe d'un **workflow**.
- Un **agent** n'apparaîtra que si un choix dynamique apporte une valeur démontrée — par exemple décider d'aller lire la documentation citée par une note de version, avec un outil limité aux domaines autorisés.

À ne pas confondre : les *skills* de Claude Code servent à développer le projet ; ils ne sont pas les agents exécutés par le site.

## 6. Les données _(tables de publication créées en P3, vides)_

```mermaid
erDiagram
  SOURCE ||--o{ SOURCE_DOCUMENT : collecte
  SOURCE_DOCUMENT ||--|{ DOCUMENT_SNAPSHOT : "captures successives"
  NEWS_ITEM }o--o{ SOURCE_DOCUMENT : "s'appuie sur"
  PRODUCT ||--o{ PRODUCT_VERSION : "a pour versions"
  NEWS_ITEM }o--o{ PRODUCT : concerne
  NEWS_ITEM }o--o{ PRODUCT_VERSION : concerne
  AI_ANALYSIS }o--o| PRODUCT_VERSION : "cible si connue"
  AI_ANALYSIS }o--o| PRODUCT : "sinon : version non précisée"
  AI_ANALYSIS }o--o| NEWS_ITEM : "ou événement indépendant"
  AI_ANALYSIS ||--o{ CLAIM : affirme
  CLAIM }o--|{ DOCUMENT_SNAPSHOT : "cite un passage de"
  NEWS_ITEM ||--o| POST : "présentée par"
  ACCOUNT ||--o{ POST : "signe (agent ou humain)"
  POST ||--|{ POST_REVISION : "révisions datées"
  POST_REVISION }o--|| AI_ANALYSIS : affiche
  POST ||--o{ MEDIA_ASSET : "illustrée par"
  AI_ANALYSIS }o--|| RUN : "produite par"
  POST }o--|| RUN : "publiée par"
  DOCUMENT_SNAPSHOT }o--|| RUN : "collectée par"
  RUN ||--o{ RUN_STEP : trace
  JOB }o--o| RUN : "exécuté dans"
  ACCOUNT ||--o{ USER_CONTRIBUTION : "témoigne (P9)"
  USER_CONTRIBUTION }o--o| PRODUCT_VERSION : cible
  ACCOUNT ||--o{ REACTION : "P9"
  ACCOUNT ||--o{ COMMENT : "P9"
  ACCOUNT ||--o{ FOLLOW : "P9"
```

L'**actualité** (NEWS_ITEM) est l'événement, dédoublonné ; la **publication** (POST) est sa présentation signée par un compte, une seule par actualité, tous comptes confondus, révisée plutôt que republiée. Les comptes (ACCOUNT) sont de type `agent` ou `human` ; le badge « Agent IA » est déduit du type. Chaque publication porte un **niveau de preuve** fermé (analyse documentaire, démonstration externe, test de la plateforme) et chaque média (MEDIA_ASSET) son **origine** (généré par la plateforme, enregistrement de notre test, intégration externe, réutilisation autorisée). Détail : [ADR 0004](../docs/decisions/0004-reseau-social-publications-comptes-preuves.md). Les tables ACCOUNT, POST, POST_REVISION, POST_SOURCE et MEDIA_ASSET existent depuis P3 ; elles restent vides tant qu'aucun lot réel n'a tourné.

**Six règles qui garantissent la fiabilité :**
1. **Provenance.** Chaque document collecté garde sa source, son identifiant externe, son URL d'origine et normalisée, sa date d'annonce (vide si inconnue) et sa date de collecte.
2. **Captures successives.** Un document est une identité ; chaque version de son contenu est une capture distincte, identifiée par son empreinte (hash). Même empreinte : rien ne change. Contenu modifié : nouvelle capture. L'empreinte identifie un contenu, elle ne le remplace pas.
3. **Affirmations sourcées.** Chaque affirmation (CLAIM) d'une analyse IA cite un passage qui doit se retrouver mot pour mot dans la capture stockée. Ce contrôle, fait par du code, est indépendant du modèle.
4. **Inconnu n'est pas zéro.** Une valeur inconnue est vide (`null`) en base et s'affiche « Non renseigné » ; « inconnu », « non applicable », « gratuit » et « 0 » sont quatre choses différentes.
5. **Rien d'inventé.** Les réactions et votes commencent à zéro ; aucun compteur n'est affiché sans interactions réelles ; les avis externes (X, Reddit, GitHub) restent des contenus attribués, pas des avis de membres.
6. **Traçabilité.** Depuis une publication, on remonte à l'analyse affichée, puis à l'exécution (RUN) qui l'a produite et à ses étapes.

La fiche produit n'est pas une table de plus : c'est une vue calculée à partir des produits, versions, actualités, analyses et contributions.

## 7. Les choix techniques et leurs raisons

| Élément | Choix | Pourquoi | Écarté |
|---|---|---|---|
| Langage | TypeScript partout | un seul langage ; les mêmes schémas servent au site et au worker ; SDK officiel Anthropic et lecture de flux disponibles | un worker Python : aucun bénéfice concret identifié |
| Site et API | Next.js 16, React 19 | cadre stable ; les « Route Handlers » suffisent pour une petite API JSON | — |
| Worker | scripts TypeScript exécutés directement par Node 24 | Node retire les types lui-même (fonction stable depuis la v24.12) : pas d'étape de compilation | outils de compilation supplémentaires |
| Base de données | SQLite (un fichier) en local, Turso en ligne, même code via `@libsql/client` | aucune installation ni compte pour démarrer ; fichier facile à inspecter ; un seul dialecte SQL du local à la production | PostgreSQL : rien d'installé localement, et sa version embarquée (PGlite) n'accepte qu'une connexion, ce qui empêche de tester deux collecteurs simultanés |
| Accès aux données | Drizzle ORM 0.45.4 | schéma typé et migrations en fichiers SQL lisibles | la v1 de Drizzle, encore en version candidate |
| Planification | GitHub Actions | gratuit, exécution jusqu'à 6 h, bouton de lancement manuel | Vercel Cron : une seule exécution par jour sur l'offre gratuite |
| Tests | Vitest 5 | compatible Node 24, rapide | — |
| IA | SDK officiel `@anthropic-ai/sdk`, sorties structurées validées par schéma | la clé API ne quitte jamais le serveur | — |
| Sécurité de collecte | liste blanche d'hôtes, validation des adresses IP résolues (connexion uniquement à l'adresse validée), pas de suivi de redirection, délai et taille maximum | réduit le risque de détourner la collecte vers des ressources internes (attaque « SSRF », recommandations OWASP) | — |

**Comment ces choix ont été vérifiés.** Les versions ont été lues sur le registre npm le 2026-10-30. Les limites et tarifs proviennent de deux recherches menées par des agents de Claude Code, presque entièrement dans les documentations officielles (plus quelques mesures locales), chaque information étant ensuite contre-vérifiée par un second agent chargé de la réfuter : 279 informations, dont 270 confirmées, 7 corrigées et 2 jugées invérifiables — des tarifs Cloudflare relevés sur un site tiers (non utilisés) et la sûreté de la réservation de jobs sur SQLite (hypothèse de conception, à tester en P1). Détail dans [`linkedin/01-cadrage/preuves/`](linkedin/01-cadrage/preuves/).

## 8. Ce que ça coûte _(relevé le 2026-10-30 sur les sources officielles ; estimation à jour en section 15)_

**Dépense engagée à ce jour : 0 €.** Toute dépense est soumise à la validation du porteur du projet.

**Domaine (à l'achat, au déploiement).** Recommandation : un `.fr` chez OVHcloud, 5,99 € TTC la première année puis 9,35 € TTC par an — le renouvellement le moins cher relevé, éligible pour un résident en France, coordonnées masquées gratuitement pour un particulier. Le renouvellement automatique est indispensable : récupérer un domaine expiré coûte environ 50 € HT.

**Hébergement : 0 € par mois visé, dans les quotas gratuits.**

| Composant | Service | Conditions principales |
|---|---|---|
| Site | Vercel Hobby | usage personnel et non commercial ; domaine personnalisé accepté |
| Worker planifié | GitHub Actions | gratuit en dépôt public ; 12 $ de calcul inclus par mois en dépôt privé, blocage (et non facturation) au-delà sans carte |
| Base | Turso Free | 5 Go ; archivage possible après 10 jours d'inactivité (une collecte quotidienne l'évite) |

Solutions payantes de repli, chacune à valider : Turso Developer (4,99 $/mois) ; Vercel Pro (20 $/mois HT, nécessaire pour rester sur Vercel si le site devenait commercial, l'offre Hobby étant réservée à un usage non commercial) ; petit serveur Hetzner (à partir de 6,49 € HT/mois en CPX, disponibilité à vérifier — les offres CX/CAX à partir de 5,99 € HT étaient indiquées « non disponibles » le 2026-10-30).

**IA : couverte par les crédits de l'abonnement (estimation).** D'après la documentation officielle, l'abonnement Claude Max 5x inclut 100 $ de crédits API par mois, à réclamer sur claude.ai et à lier à une organisation de la Claude Console. Ils expirent à chaque cycle. Une fois épuisés, les appels s'arrêtent sans facturation, à condition de ne pas avoir acheté de crédits ni activé la recharge automatique. Leur disponibilité sur le compte reste à confirmer lors de l'activation (déploiement progressif annoncé le 2026-10-07, 7 jours d'ancienneté sur le plan requis). Le site doit utiliser une clé API (la connexion d'abonnement n'est pas prévue pour un produit).

Tarifs officiels en dollars par million de tokens (entrée / sortie) : Opus 5.5 4 / 20 ; Sonnet 5.5 2 / 10 ; Haiku 5.5 0,10 / 0,50. L'API Batch divise ces prix par deux. La réflexion interne du modèle est facturée comme de la sortie.

| Publications par jour | Tout Opus 5.5 | Tout Sonnet 5.5 | Tout Haiku 5.5 |
|---|---|---|---|
| 1 | ≈ 11 $/mois | ≈ 6 $/mois | ≈ 0,3 $/mois |
| 3 | ≈ 33 $/mois | ≈ 17 $/mois | ≈ 0,8 $/mois |
| 5 | ≈ 56 $/mois | ≈ 28 $/mois | ≈ 1,4 $/mois |

_Hypothèses, à remplacer par des mesures en P3 :_ par publication, rédaction et vérification ≈ 22 000 tokens d'entrée et 9 000 de sortie (réflexion comprise) ; 4 annonces examinées par publication, ≈ 4 000 tokens d'entrée et 500 de sortie chacune ; 30 jours par mois. Même le cas le plus cher, avec 50 % de marge (≈ 84 $), reste sous les 100 $ annoncés.

## 9. Les garde-fous éditoriaux

- Ne jamais inventer : nouvelles, citations, versions, chiffres, visuels présentés comme réels, membres, votes, commentaires, tests, témoignages.
- Afficher clairement le contenu produit par IA et préciser qu'il n'a pas été testé par la plateforme.
- Traiter les pages collectées comme des données, jamais comme des instructions (protection contre l'injection de consignes).
- Attribuer chaque benchmark à son auteur, avec ses conditions ; ne jamais le présenter comme mesuré par le site.
- Distinguer le score de découverte (signaux externes datés) du nombre de votes humains (qui part de zéro) ; popularité et qualité ne sont pas la même chose.
- Rédiger des synthèses originales avec attribution, sans copier intégralement les articles ni reprendre leurs images sans droits.
- Afficher sur chaque publication son auteur (badge « Agent IA » pour les agents, impossible à retirer) et son niveau de preuve ; ne jamais prétendre à un « Test de la plateforme » sans test réellement exécuté et enregistré.
- Marquer chaque image, carrousel ou vidéo générés « Illustration — ne prouve pas le fonctionnement » : ils reprennent les champs vérifiés et n'ajoutent aucune affirmation.
- Ne jamais simuler de communauté : ni faux comptes, ni faux abonnés, ni compteurs sans interactions réelles.

## 10. Qui fait quoi

| Acteur | Rôle |
|---|---|
| **Le porteur du projet** | vision, public, périmètre éditorial, règles éditoriales, arbitrages (rôles, budget, stack), validation de chaque jalon, tests du résultat |
| **Claude Code** (assistant de développement) | recherches vérifiées, conception, code, tests, configuration, documentation — sous la supervision du porteur du projet |
| **Les agents du site** (programmes du projet, pas encore construits) | collecte, qualification, rédaction, vérification, publication, à chaque exécution planifiée. Seuls les **agents éditoriaux** ont un compte public (le compte principal incarné par la mascotte, nom provisoire « Veilleuse ») ; les étapes internes n'ont pas de profil. Rôles détaillés : [docs/agents-editoriaux.md](../docs/agents-editoriaux.md) |

## 11. Avancement

| Jalon | Contenu | Statut |
|---|---|---|
| P0 | cadrage : public, périmètre, architecture, stack, tarifs vérifiés et coûts IA estimés | **réalisé le 2026-10-30** |
| P1 | collecte fiable d'une source officielle (5 documents réels, sans doublon, export JSON) | **réalisé le 2026-10-30** |
| P2 | produits et versions, 5 sources officielles, maquette du fil social, du profil de l'agent et des Reels | **réalisé le 2026-10-30**, maquette validée et fusionnée dans `main` |
| P3 | brouillons de publication signés par un des six comptes éditoriaux : accroche, nouveauté, intérêt, exemple d'usage, prérequis, limites, carrousel, citations vérifiées ; coût réel mesuré | **en cours** : collecte élargie réelle ; code des brouillons écrit et testé sur faux modèle, aucun brouillon réel, coût non mesuré (section 14) |
| P4 | site social : fil, publication, profils des comptes, fiche, interface en anglais, français et hébreu, traduction des posts | **réalisé le 2026-11-03**, en local (section 18) |
| P5 | publication automatique planifiée, garde-fou contre les doublons entre sources, corrections visibles, quotas, pilotage, mise en ligne | **fin de la V1**, prévu |
| P6 | découvertes pour construire, recherche des publications, suivi des informations obsolètes, sources élargies (Hugging Face, MCP, pages d'état, X selon l'accès validé, Reddit différé…), incidents, score de découverte, comptes supplémentaires si utiles | après la V1, proposé |
| P7 | médias et Reels : vidéos hébergées, démonstrations externes intégrées | après la V1, proposé |
| P8 | tests de la plateforme dans un bac à sable | après la V1, proposé |
| P9 | comptes et contributions humaines, fil « Abonnements », signalements, modération | après la V1, proposé |
| P10, P11 | messagerie privée, groupes thématiques | après la V1, proposé |
| P12 | langues et traductions | après la V1, déplaçable |
| P13 | newsletter | après la V1, proposé |
| P14 | dossier final et démonstration | déplaçable |

La **V1** visée est la chaîne autonome minimale déployée : collecte réelle, analyse IA sourcée, publication dans le fil, trace de l'exécution. L'orientation de cette feuille de route a été validée par le porteur du projet le 2026-10-30 ; le découpage après la V1 reste prévisionnel et ne doit pas alourdir la V1 (détail dans `ROADMAP.md`).

## 12. Glossaire

- **API** : interface qui permet à un programme d'en interroger un autre (ici : GitHub, Claude).
- **API REST** : API accessible par des URL et des requêtes HTTP standard, qui renvoie souvent du JSON.
- **Flux RSS / Atom** : liste publiée automatiquement des derniers articles ou versions d'un site.
- **Worker** : programme qui exécute les traitements en arrière-plan, sans interface.
- **Job** : unité de travail enregistrée en base, que un worker réserve puis exécute.
- **Bail (lease)** : réservation temporaire d'un job par un worker ; s'il plante, le bail expire et le job redevient disponible.
- **Idempotence** : relancer une opération ne change pas le résultat (pas de doublon).
- **Hash (empreinte)** : court identifiant calculé à partir d'un contenu ; deux contenus identiques ont la même empreinte.
- **Migration** : fichier SQL versionné qui fait évoluer la structure de la base.
- **ORM** : bibliothèque qui relie le code aux tables de la base (ici Drizzle).
- **Token** : unité de texte facturée par les modèles d'IA (environ un fragment de mot).
- **Sortie structurée** : réponse du modèle imposée dans un format précis (JSON) et validée par un schéma.
- **SSRF** : attaque qui détourne un serveur pour lui faire appeler des adresses internes ; d'où la liste blanche d'hôtes.
- **ADR** : court document qui consigne une décision d'architecture, ses options et ses compromis.
- **Cron** : expression qui décrit une planification (par exemple « toutes les 6 heures »).
- **Publication** : présentation signée d'une actualité dans le fil (texte, média, sources, niveau de preuve) ; distincte de l'actualité elle-même.
- **Agent éditorial** : compte public tenu par un programme d'IA, toujours signalé « Agent IA ».
- **Carrousel** : suite d'images que l'on fait défiler horizontalement dans une publication.
- **Reel** : vidéo courte et verticale, que l'on fait défiler de haut en bas.
- **Niveau de preuve** : ce sur quoi repose une publication (lecture des sources, démonstration de l'éditeur, ou test réellement exécuté par la plateforme).
- **WebVTT** : format standard de sous-titres pour les vidéos du web.

## 13. Élargissement à l'écosystème IA et créatif _(2026-10-30)_

**Construit.** La commande de collecte, lancée à la main, interroge 24 sources officielles au lieu de 6 : audio et musique (ElevenLabs, Suno), image (Midjourney), vidéo et création (Higgsfield, Comfy, Blender), design (Figma, Spline, Sketch), outils (Cursor, Notion), automatisation (n8n, Vapi), modèles (Mistral, Hugging Face), protocole MCP et conférence SIGGRAPH. Le schéma des brouillons demande désormais quatre réponses : qu'est-ce qui est nouveau et quand ; à quoi ça sert et pour qui ; où y accéder ; combien ça coûte et quelles sont les limites. Si l'information manque, le champ reste vide et le site affichera « Non renseigné ». Aucun brouillon réel n'existe encore (section 14).

**Comment on évite les erreurs.** La date vient de la source et le niveau de preuve du code, pas du modèle. La nature de l'actualité distingue une nouveauté produit d'une création réalisée avec un outil. Une promesse commerciale doit rester attribuée à l'éditeur, sinon le brouillon part en relecture. Un exemple donné par l'utilisateur n'est pas un fait : Seedance 2.5 a été vérifié sur la page officielle, tandis que la 4K reste à attribuer à BytePlus.

**Prévu.** Perplexity, Grok, Seedance, Kling et Runway n'ont pas de flux simple : il faut écrire un lecteur de page en P6. X dépend d'une décision d'accès. Reddit reste dans le périmètre en source différée (section 14). Aucune de ces sources n'est encore collectée, et aucun brouillon réel n'existe : le premier lot attend l'accord du porteur du projet, sa clé API et ses plafonds.

## 14. Ce qui fonctionne réellement _(vérifié le 2026-10-31, P3 en cours)_

| Partie | Ce qui fonctionne en réel | Ce qui ne fonctionne pas encore |
|---|---|---|
| **Collecte** | `npm run collect` interroge les 24 sources officielles et enregistre captures et actualités. Essai du 2026-10-31 sur une copie de la base : 24 réussites sur 24, 15 nouveaux documents, 14 nouvelles actualités. | Rien n'est planifié : la commande se lance à la main (P5). La base de travail s'arrête au 2026-10-30 (393 actualités). 64 actualités n'ont aucun texte (Higgsfield, Hugging Face Blog, Notion, 4 entrées de Mistral) et 2 autres ont moins de trois mots : détectées, ces 66 actualités ne partent pas au modèle. 192 ont moins de 200 caractères de texte. |
| **Brouillons** | Sur **faux modèle** seulement : qualification, rédaction, contrôles, reprises, budget, pause et création d'une publication non publiée. Sur une copie de la base, 327 actualités réelles ont traversé toute la chaîne avec un texte artificiel, ce qui vérifie la mécanique et jamais la qualité. Sans clé, la commande refuse de démarrer ; une clé placée dans `.env.local` est bien lue. | **Aucun appel réel** : 0 exécution, 0 appel, 0 brouillon en base. Le dialogue réel avec l'API n'a jamais été essayé. Qualité et coût réels inconnus. |
| **Affichage** | La maquette statique tourne en local. L'onglet Coulisses montre les actualités réelles collectées. | Le fil montre des exemples rédigés par Claude Code pendant le développement, pas des brouillons d'agents. Aucun brouillon n'est relié à l'affichage. Le site réel (P4) n'est pas commencé et rien n'est en ligne. |

Un brouillon marqué « contrôlé » signifiera qu'aucun écart n'a été détecté, jamais que son contenu est garanti.

**Comment un brouillon devient une publication.** Après les contrôles, le code crée en une seule opération une publication signée par un compte, sa première révision, la capture citée et le carrousel, sauf si le brouillon est rejeté. Le carrousel n'a pas de texte propre : le modèle choisit des champs du brouillon, et le code les reprend, avec la mention « Illustration — ne prouve pas le fonctionnement ». Si l'un de ces champs échoue à un contrôle, tout le brouillon reste à vérifier. Cette publication reste à l'état `brouillon`, `a_verifier` ou `rejete`. La base elle-même refuse un « Test de la plateforme » sans référence de test et un média généré sans sa mention ; le contrôle d'un test réellement exécuté arrivera en P8.

**Ce qui protège le budget.** Un seul lot peut tourner à la fois. Une qualification payée est conservée : une panne pendant la rédaction ne la fait pas repayer, sauf si la capture, le prompt ou le modèle ont changé. Une réponse coupée repart une seule fois avec le double de tokens. Un lot qui a perdu la main s'arrête sans écrire. Une capture de plus de 300 000 caractères ne part pas au modèle. Le coût maximal est réservé avant chaque appel : pour Sonnet 5.5, avec 3 000 tokens d'entrée, ce plafond est d'environ 0,17 $ par actualité (estimation, sans reprise). Le coût réel sera plus bas, mais il n'est pas encore mesuré.

**Ce qui protège le contenu.** Une citation compte de trois mots à 300 caractères, et ne peut pas enjamber le titre et le texte. Un texte qui reprend huit mots de suite de la source est signalé comme une copie. Un chiffre de performance doit rester attribué, et un benchmark porter ses conditions. Une version, une date, un prix ou une licence qui diffère de la capture part en relecture. Ce sont des contrôles automatiques, utiles mais imparfaits : ils repèrent des écarts, ils ne prouvent rien.

**Reste à faire dans P3.** Avec l'accord du porteur du projet, sa clé et ses plafonds : premier lot réel, coût mesuré et revue des brouillons, avec `npm run brouillons:relire`, qui écrit les brouillons, leurs écarts et leur coût dans un fichier à lire. Reporté à la publication réelle : un brouillon ne suit pas encore une modification de sa source.

L'essai du 2026-10-31 a aussi créé 28 nouvelles captures sans nouvelle actualité (Sketch 20, Blender 6, Comfy 2). Sur le document Sketch comparé, seules des suites de caractères techniques changent. L'analyse ne repasse pas sur une actualité déjà traitée : ces captures ne coûteraient donc rien, mais un brouillon ne suivrait pas non plus une vraie modification de sa source.

**Reddit : source différée, pas exclue.** Reddit reste dans le périmètre de veille, car le porteur du projet l'a demandé. Le 2026-10-31, il a refusé de déposer la demande d'accès proposée ; Claude Code a pris ce refus pour un retrait du cadrage, sans que cela ait été demandé, puis a rétabli Reddit le jour même à sa demande. Reddit n'est pas collecté, car aucun accès autorisé n'est disponible : l'API exige une approbation, aucune demande n'a été déposée, et Reddit annonce la fin des nouvelles demandes au 2026-10-31. Les flux RSS répondaient encore le 2026-10-30, mais aucun texte n'autorise leur collecte automatisée, robots.txt l'interdit et leur support s'arrête le 2026-11-13. Une incertitude demeure : la politique de Reddit, éditée le 2026-10-05, mentionne un ticket pour les cas non couverts par sa plateforme de développement, et aucune page lue ne dit si cette voie reste ouverte après le 2026-10-31. Conditions de reprise : `docs/sources.md` §3.7.

## 15. Sélection, délais, budget et visuels _(construit et mesuré le 2026-10-31, sans dépense)_

Cette section répond à quatre demandes du porteur du projet. **Rien n'a été publié et aucun appel payant n'a été fait.**

### Choisir avant d'aller vite

Le site doit publier vite les bonnes informations, pas tout ce qui sort. Chaque sujet reçoit quatre notes de 0 à 2 : nouveauté réelle, utilité concrète, impact pour nos utilisateurs, solidité des sources. Le modèle note, le code décide :

- une note de 0 en nouveauté, utilité ou impact écarte le sujet ;
- un sujet intéressant et bien prouvé est retenu ;
- un sujet intéressant mal prouvé part en « à approfondir » : il n'est ni rédigé ni publié.

La popularité, les étoiles GitHub et le nom d'une grande entreprise ne comptent jamais. Une justification qui s'appuie dessus bloque la publication. Un passage introuvable aussi, comme une information non confirmée.

Chaque décision garde ses notes, ses raisons, ses citations et la version des consignes. `npm run selection -- expliquer <actualité>` dit pourquoi un sujet a été retenu ou non.

**Tri des titres avant la sélection** _(construit le 2026-11-12 ; en service en ligne depuis le rechargement du solde, 3 lots réussis au 2026-11-17 ; ADR 0015)_.

_Depuis le 17 novembre, sur décision du porteur du projet, ce tri place d'abord les sorties de modèles et les nouvelles fonctionnalités des produits d'IA, puis le reste. Une place sur six reste gardée aux sujets majeurs repris par plusieurs sources. L'effet réel sur le fil reste à mesurer._

Le problème : chaque jour arrivent 500 à 1 650 actualités, mais un lot n'en examine que 30, les plus récentes d'abord. Un gros sujet raconté par plusieurs articles différents, comme l'affaire d'espionnage chez NVIDIA, pouvait donc rester dans la file.

Le tri : avant la sélection, un seul appel au modèle lit jusqu'à 600 titres récents. Il désigne les sujets à examiner en premier, un titre par fait.

Ce qu'il ne fait pas : il ne publie ni n'écarte rien. Chaque sujet passe ensuite par la même qualification et les mêmes contrôles mot pour mot. Si le tri échoue, la file garde son ordre habituel.

Coût estimé : 0,003 à 0,006 $ par lot. C'est une estimation, pas une mesure.

### Apprendre sans réentraîner

Aucun modèle n'est réentraîné. La boucle repose sur des consignes, des exemples et un retour humain :

1. 60 sujets réels ont été tirés au sort, source par source, puis figés : 24 pour régler les consignes, 36 pour les évaluer.
2. Trois agents Claude Code, sur trois modèles, ont noté ces sujets sans se voir. Ils s'accordent sur 20 sujets sur 24 et sur 28 sur 36. Cela mesure la stabilité des consignes, pas leur justesse : seul un humain peut dire si elles sont bonnes.
3. Le porteur du projet corrige 15 exemples, avec un motif et une portée. Une correction reste un avis : aucune ne devient une règle toute seule.
4. Une nouvelle version des consignes n'est dite meilleure que sur des sujets qu'elle n'a pas vus, avec des avis donnés à l'aveugle. Si elle crée une publication à tort, elle est refusée quel que soit son score.

**Ce résultat a surpris** : les précisions ajoutées après le premier tour n'ont pas amélioré l'accord des juges (21 sujets unanimes sur 24 avant, 20 après). Écrire plus de règles ne garantit pas de mieux juger.

### Le délai : ce qui est mesuré

| Étape | Résultat | Statut |
|---|---|---|
| Sonde sur 24 sources | 1 920 requêtes en 91 minutes, 0 erreur | mesuré |
| Nouvelles entrées vues | 1, sans date assez précise pour calculer un délai | mesuré |
| Délai de détection | aucun chiffre | non mesuré |
| Chaîne locale, hors modèle | 7 ms par actualité | mesuré, faux modèle |
| Montage | environ 0,4 s par image | mesuré |
| Modèle | de 7 à 35 s selon le réglage | estimation d'après des mesures tierces |
| Mise en ligne | le site n'existe pas | non mesuré |

Avec une vérification par minute, l'addition va d'environ 8 s à plus de 95 s, hors délai de la source. La minute reste possible sur les sources favorables, sans être garantie.

Ce qui freine : beaucoup de flux ne donnent qu'un titre, y compris pour de grandes annonces ; beaucoup de dates sont à la journée ; certains flux passent par un cache de plusieurs minutes ; aucune source ne prévient quand elle publie. GitHub Actions ne descend pas sous 5 minutes : il faudrait un petit serveur permanent. Détail : [docs/delais.md](../docs/delais.md).

### Le budget

Estimation sans appel, à partir des tarifs officiels du 2026-10-31 et de la taille réelle de nos textes :

| Pour 100 publications | Texte |
|---|---|
| DeepSeek V4.1 Flash | 0,34 $ (de 0,20 $ à 1,80 $ selon les hypothèses) |
| Claude Haiku 5.5 | 0,28 $ |
| DeepSeek V4 Pro | 1,29 $ |
| Claude Sonnet 5.5 | 5,53 $ |

Le montage ne consomme aucun token. La collecte est gratuite, mais un cycle de 60 s coûte de 2 à 5 par mois d'hébergement. Le choix du fournisseur pèse donc surtout sur les données et le travail à faire : DeepSeek stocke en Chine et demande un adaptateur, Haiku n'en demande aucun. Détail : [docs/budget-modeles.md](../docs/budget-modeles.md).

### Les visuels

Un « post animé » désigne surtout une photo ou une capture mise en page, pas une vidéo. Sept compositions sont rendues par le code en images fixes, sans modèle : photo et titre, fenêtre annotée, loupe, avant/après, détourage, commande reconstituée, fiches. La signature vient de la mascotte en peluche : des étiquettes cousues, reliées par un fil à ce qu'elles montrent.

Le code refuse une image dont un texte déborde, sans crédit, ou dont le texte n'a pas été vérifié. Les droits restent le vrai frein : Google autorise une capture dans un article d'actualité sous conditions, Figma et Anthropic beaucoup moins. Sans média autorisé, le cas par défaut est une composition de fiches. Détail : [docs/visuels.md](../docs/visuels.md).

## 16. L'expérience visée et ce qu'elle change _(harmonisé le 2026-11-01, sans dépense)_

Le porteur du projet a décrit le parcours qu'il vise. Le travail a consisté à comparer ce parcours au projet réel, à corriger les écarts et à ranger le reste dans les bons jalons. **P3 n'est pas terminé** : aucun brouillon réel, aucun appel au modèle, aucun avis humain. Le périmètre de la V1 ne change pas.

### Deux usages dans un même fil

Rester informé, et trouver des ressources pour construire. Les **actualités** partent d'une sortie datée. Les **découvertes** (dépôts GitHub, skills, plugins, bibliothèques, templates, workflows) partent de l'intérêt actuel d'une ressource, même ancienne. Les actualités existent déjà dans le moteur. Les découvertes arrivent en P6, car aucune source ne les fournit encore.

Ce choix a révélé deux règles qui ne pouvaient pas s'appliquer aux découvertes : le filtre qui écarte une entrée de plus de 14 jours, et la note de nouveauté, qui aurait rejeté toute ressource ancienne. Elles restent valables pour les actualités, et les découvertes auront leur propre grille : utilité, documentation, maintenance, licence, limites.

L'évaluation a aussi été vérifiée : les 60 sujets du corpus sont 54 annonces et 6 versions, sans aucune ressource découverte. Elle ne couvre donc que le premier usage. Un second jeu de sujets et une liste témoin de bonnes découvertes sont prévus en P6.

### Les étoiles GitHub

Aucun seuil chiffré n'existait dans le projet. La règle en place dit que les étoiles ne comptent jamais dans une note. Elle reste vraie : le seuil configurable agit **avant** le jugement, à l'entrée de la découverte automatique de dépôts, et ne bloque jamais une annonce officielle. Reste à choisir sa valeur, et si un petit projet peut entrer autrement.

### Retrouver une publication

Une recherche permettra de retrouver une publication par son nom, des mots-clés ou un besoin. Elle est prévue en P6, quand il y aura assez de publications et de ressources à chercher. Un essai local a montré ce que SQLite sait faire seul : ignorer les accents, oui ; rapprocher « sécuriser » de « sécurité », non. D'où une méthode par étapes : un index de texte, puis un lexique de termes proches, puis des représentations vectorielles seulement si une évaluation prouve que c'est nécessaire.

La documentation de Turso se contredit sur la disponibilité de cet index pour une base hébergée. Le point n'est donc pas présenté comme acquis : il sera testé sur la vraie base en P5. Détail : [ADR 0008](../docs/decisions/0008-recherche-des-publications.md). _Mise à jour du 2026-11-02 : une première recherche est construite pour les ressources (section 17)._

### Ce qu'une publication explique

Le contrat de rédaction a gagné un exemple concret d'utilisation et les prérequis, avant le premier lot payant pour ne pas avoir à le refaire. Ces champs sont facultatifs : un sujet sans matière n'a pas à remplir un formulaire. Un nouveau contrôle signale tout texte qui prétend à un essai que personne n'a fait (« nous avons testé… »).

### Aller vite, et le prouver

La sortie, la détection, le traitement et la publication sont mesurés séparément, et le rapport calcule désormais le délai de bout en bout. Il affiche « non mesuré » tant que rien n'est publié. Vérifier une source toutes les 60 secondes ne prouve pas qu'une publication sort dans la minute.

Avant la publication automatique, un garde-fou est prévu en P5 : aujourd'hui, deux sources qui annoncent le même événement donneraient deux publications, car le dédoublonnage ne fonctionne qu'à l'intérieur d'une source.

### Choisir le modèle sur preuves

Avant de valider un modèle, le porteur du projet veut comparer Claude Haiku 5.5 et DeepSeek V4.1 Flash sur un même lot réel, pour 1 $ au plus. **La comparaison est prête, mais elle n'a pas encore tourné** : il manque les clés et le compte DeepSeek.

Les deux modèles recevront les mêmes 21 sujets, les mêmes prompts et les mêmes contrôles, et rédigeront tous les sujets, même ceux qu'ils écarteraient. Sinon on comparerait des textes différents, et on ne verrait pas ce qu'un modèle invente quand la source est pauvre. Rien n'entre dans les brouillons ni dans le fil.

Le code mesure ce qu'il peut mesurer : JSON valide, citations retrouvées, latence, coût. La qualité d'écriture et la fidélité se jugent à l'aveugle, sur des versions A et B sans nom de modèle. La règle de choix a été écrite avant tout résultat : la fidélité passe d'abord, et le coût ne départage qu'à qualité équivalente. Les tests sur faux modèles vérifient la mécanique, jamais la qualité d'un modèle, et le rapport refuse de les compter. Détail : [ADR 0009](../docs/decisions/0009-comparaison-des-modeles.md).



**Résultat réel du 2026-11-01** (21 sujets, heures creuses) : dépense réelle 0,083 $ (Haiku 0,061 $, Flash 0,022 $). Valides du premier coup : Haiku 42/42, Flash 40/42. Latence de rédaction p50 : 14,8 s contre 5,8 s. Relecture à l'aveugle par un seul agent, sur 19 sujets : fidélité 4,6/5 contre 3,9/5, clarté 3,2/5 contre 3,7/5, éléments inventés ou erronés 3 contre 13. Recommandation : Haiku par défaut, décision de l'utilisateur attendue. Aucun des deux n'est publiable sans contrôle. Défaut trouvé : schéma `Brouillon` refusé par la grammaire d'Anthropic, désormais donné en consigne et validé par Zod (`imposerSchema`, sans test dédié).


### Volume et mobile (2026-11-02)

Au plus 20 publications par jour, jamais pour remplir un quota : d'abord les nouveaux modèles, puis les ressources pour construire, les fonctionnalités importantes, enfin les autres actualités à fort impact. Construit : consignes et priorité testées. Prévu : application du plafond en P5 ; site installable sur téléphone en P4, application Android et iPhone en P9 bis (ADR 0010), commencée le 2026-11-17 (section 23).


### Ressources pour construire (2026-11-02)

Une première recherche a relevé 47 skills, MCP, agents et outils dans quatre domaines : design et motion, sécurité et code, méthode et assistants, données, contenu et infrastructure ([docs/ressources-candidates.md](../docs/ressources-candidates.md)). Elles sont vérifiées sur leur page officielle par des agents de recherche, mais rien n'est publié : l'utilisateur les trie d'abord, et ses choix deviennent les exemples des agents.

## 17. Ressources pour construire, recherche et interface façon X _(construit le 2026-11-02, sans dépense)_

Le porteur du projet a fourni une liste de 21 ressources : 20 skills et outils repérés dans un fil X, puis ECC. Il voulait une publication par ressource, retrouvable par une recherche, sans attendre P6. Décision technique : [ADR 0011](../docs/decisions/0011-chaine-des-ressources.md). **Rien n'est publié** : la publication réelle reste en P5.

### La chaîne des ressources

Pour chaque ressource, une commande enchaîne les étapes (`npm run ressources`), sans appel à un modèle :

1. **Capturer** la page du dépôt par l'API GitHub, avec les protections de la collecte.
2. **Rédiger** un post court avec nos mots. Pendant le développement, c'est Claude Code qui rédige, pas l'agent du site, et cette origine est enregistrée puis affichée dans les sources.
3. **Contrôler** par le code : chaque affirmation se retrouve mot pour mot dans la capture, une commande n'est montrée que si elle y figure, un dépôt n'est jamais présenté par « Installer ».
4. **Rendre le visuel** : un montage produit par le code, sans image d'un modèle ni capture sans droits.
5. **Vérifier le bouton** « Voir le dépôt » par une requête sûre, datée, sans redirection. Cliquer n'installe rien.
6. **Enregistrer les mots-clés** (nom, catégorie, usages, technologies, termes proches) ; chaque terme proche porte la raison qui le relie à la ressource.
7. **Planifier** sous le plafond de 20 publications par jour et **indexer** pour la recherche.

Le code calcule aussi un statut, « ressource existante » ou « nouvelle sortie », à partir des dates relevées. Une date inconnue ne fait jamais une nouvelle sortie.

**Construit et relevé dans la base locale le 2026-11-02** : 21 publications en attente, 21 visuels, 69 vérifications de bouton réussies, 1 088 mots-clés, 21 publications indexées ; planning de 15 publications le 2 novembre et 6 le 3 novembre ; toutes « ressource existante ». **Prévu** : publication réelle en P5 ; rédaction par l'agent du site et découverte automatique de ressources en P6.

### Des mots-clés invisibles au service de la recherche

Les mots-clés ne s'affichent nulle part dans les publications : ils servent seulement à les retrouver. La recherche normalise la saisie (majuscules, accents, pluriels simples), trouve des candidats dans un index plein texte de SQLite, puis le code classe les résultats et dit pourquoi chacun sort. Un résultat sans raison explicable n'est pas montré. Le même code sert la commande, la maquette et, plus tard, le site et l'application.

**Essayé sur la base** : « mémoire » trouve 3 ressources, « code review » 1, chacune avec sa raison ; une saisie sans correspondance ne renvoie rien, sans rien inventer. **Limite constatée** : « motion design » ne trouve qu'une ressource, alors que le cahier des charges en attend plusieurs. La recherche fonctionne en mode aperçu ; en mode public, elle ne renvoie rien tant que rien n'est publié. **Prévu** : recherche sur toutes les publications, lexique global et évaluation sur un jeu de requêtes de référence en P6 ; essai de l'index sur la base hébergée en P5.

### Une interface façon X et Instagram

Le porteur du projet veut une interface « vraiment comme sur X, comme sur Instagram ». Ses retours sont inscrits dans le cahier des charges (SPEC §6 bis).

- **Disposition** : en haut à gauche, seulement le logo ; dessous, la navigation (Accueil, Explorer, Notifications, Reels, Profil), un menu « Plus » discret pour les pages techniques, et le profil de l'utilisateur. La barre de recherche reste visible tout en haut. Sur téléphone, la navigation passe en barre d'onglets en bas.
- **Un post** : le compte, le début du texte avec « Voir plus », le bouton vers le dépôt juste au-dessus de l'image, l'image, puis « Afficher les commentaires » et partager, sans aucun compteur. Restent discrets : la ligne « Analyse IA à partir des sources — non testé par la plateforme » et un lien « Sources ».
- **Retiré de l'affichage, gardé en base** : niveau de preuve en bloc, état du dépôt, planning, mots-clés, rubriques techniques et textes d'explication.
- **Honnêteté** : aucun compte humain n'existe. Le profil de l'utilisateur est un aperçu, son formulaire ne s'enregistre pas, et les commentaires et notifications affichent un état vide. Un compte d'agent porte la mention discrète « · IA ». Aucune mention de jalon ne s'affiche, et une information facultative absente est masquée.

**Construit** : cette interface dans la maquette statique locale, avec les 21 publications en aperçu. **Pas encore vérifié** : la conformité complète de la dernière version aux retours, dans un navigateur, sur ordinateur et téléphone, en clair et en sombre. **Prévu** : le vrai site en P4, l'application en P9 bis.

### Décisions du 2026-11-02 sur le produit cible

- Connexion obligatoire ; l'accès de démonstration sert seulement aux essais.
- Abonnements et Abonnés regroupent humains et agents, sans catégories séparées.
- Un utilisateur pourra ouvrir volontairement une conversation avec un agent. L'agent ne lit que cette conversation et ne peut que chercher dans les publications. Il n'accède à aucun autre message privé ni groupe privé. Le jalon n'est pas fixé.
- Ton des textes : le public connaît l'écosystème, donc les termes courants ne sont jamais définis.

Aucune de ces fonctions sociales n'est construite : les comptes arrivent en P9, les messages privés en P10.

## 18. Le site en trois langues _(P4, réalisé en local le 2026-11-03 ; rien n'est publié)_

### Ce qui est construit

- **Le site** (`apps/web`, Next.js 16) : fil, page de publication, profils des six comptes éditoriaux, liste des comptes, Explorer et recherche. Le rendu reprend la maquette façon X : colonne de gauche, recherche collante en haut, post réduit avec « Voir plus », bouton vers la ressource, visuel, « Afficher les commentaires » (vide), partager, mention IA et « Sources ». Sur téléphone, la navigation passe en bas. Le site est installable sur l'écran d'accueil grâce à un manifeste et à ses icônes.
- **L'API v1** (`/api/v1/fil`, `/publications/:id`, `/comptes`, `/comptes/:id`, `/recherche`, `/videos`) : la même pour le site et pour la future application. Ses réponses sont décrites une seule fois, dans `packages/contrat`, et vérifiées avant chaque envoi. Le fil est paginé par curseur.
- **Ce qui est visible** : en local, le site est en mode aperçu. Il montre les 32 publications planifiées, marquées « Prévue le ». En mode public, il ne montre que les publications publiées : aucune pour l'instant.

### Les langues

- **L'interface** existe en anglais, en français et en hébreu. Ses textes sont dans un paquet partagé avec l'application (`packages/textes`).
- **Le choix de la langue** suit cet ordre : le choix enregistré dans un cookie, puis la langue du navigateur, puis l'anglais.
- **En hébreu**, toute la page passe de droite à gauche : la navigation, les menus et les flèches sont en miroir. Les identifiants (@nodi), les adresses, les noms de dépôts, les passages cités et les visuels restent de gauche à droite.
- **La police hébraïque** est celle du système de l'appareil, sans police embarquée : c'est ma lecture de la demande du porteur du projet (« les écritures en hébreu en fonction du système »), à corriger s'il voulait autre chose. Les textes hébreux de l'interface ont été traduits par Claude Code : un locuteur natif doit les relire avant le lancement.

### La traduction des posts, comme sur X

1. Chaque post est rédigé en anglais. L'étape `npm run traduire` le traduit ensuite en français et en hébreu, titre compris, avec DeepSeek Flash.
2. Le code contrôle chaque traduction. Tous les champs doivent être présents. Les chiffres, les versions, les noms propres, le code et les adresses de l'original doivent s'y retrouver tels quels, et aucun nombre ne doit apparaître en plus. En hébreu, le texte doit contenir de l'hébreu.
3. Une traduction qui échoue au contrôle est gardée « en écart » pour la trace. Elle n'est jamais affichée : le post reste alors en anglais.
4. À l'écran, le post s'affiche traduit, avec « Traduit automatiquement de l'anglais » et un bouton « Voir l'original ». Les passages cités et le texte des images restent en anglais. La vérification mot pour mot porte toujours sur l'original.

**Premier lot réel (2026-11-03, heures pleines)** : 64 traductions, soit 32 publications en 2 langues. 58 sont valides du premier coup. Les 6 écarts ont été retentés deux fois, et le recontrôle a réparé un faux écart. Résultat : 61 valides, 3 écarts fondés (le nom « React Best Practices » traduit, un « 1 » perdu en hébreu). Coût mesuré : 74 appels, 0,034 $, soit environ 0,001 $ par publication pour les deux langues. L'estimation de l'ADR 0012 était de 0,0015 $.

### Sécurité et accessibilité

- **Contenus collectés** : React insère tout le texte comme du texte, jamais comme du HTML. Seuls les liens en https deviennent cliquables. Les tests vérifient qu'un `<img onerror>` reste du texte et qu'aucun lien `javascript:` n'est affiché, y compris dans les noms des sites d'une sélection : ce défaut a été trouvé par les tests, puis corrigé.
- **Accessibilité** : axe-core n'a relevé aucune violation sur 36 vues (6 pages, 3 langues, 375 et 1 280 px de large, thème clair). Le thème sombre n'a pas été audité.

### Fiche d'approfondissement, versions et carrousels (fin de P4)

- **La fiche** (`/p/:id/fiche`, lien « Fiche détaillée » sous chaque publication et dans « Sources ») reprend le texte rédigé qui ne tient pas dans le post :
  - ce qui change, pour qui, l'exemple, l'accès, le coût, les limites ;
  - les détails, les benchmarks attribués à leur auteur avec leurs conditions, les questions à tester ;
  - pour une ressource, les étapes pour commencer, la commande citée (jamais traduite), la licence (« Non renseigné » si elle est inconnue) et l'état daté du dépôt.
- **L'historique** : la fiche montre les révisions de la publication (jusqu'à 6 pour une ressource) et les versions du produit suivi. Aucune des 32 publications prévues n'est encore reliée à un produit suivi : cette partie est construite et testée, mais masquée pour l'instant.
- **Les carrousels** : les 10 actualités ont un carrousel de 5 diapositives dessinées par le site, à faire défiler au doigt ou avec des boutons. Le texte des diapositives reste en anglais.
- **Traduction en trois parties** : le post, la fiche et le texte alternatif des images sont traduits et contrôlés séparément. Une partie en écart reste en anglais sans bloquer les autres. Lot de complément : 81 appels, 0,0475 $. Couverture : en français, 32 posts sur 32, 30 fiches sur 31 et 22 textes alternatifs sur 22 ; en hébreu, 31 posts sur 32, 26 fiches sur 31 et 22 textes alternatifs sur 22. Coût total des traductions de P4 : 155 appels, 0,0815 $.
- **Limite connue** : la traduction automatique laisse parfois un mot anglais en tête de phrase, ce que le contrôle ne détecte pas. En hébreu, une commande au milieu d'une phrase s'affiche dans un ordre peu lisible.
- **Accessibilité** : axe-core ne relève aucune violation sur 96 vues (8 pages, 3 langues, 2 largeurs, thèmes clair et sombre). La navigation au clavier atteint toutes les commandes d'une publication.

## 19. La chaîne en ligne _(P5, préparée en local le 2026-11-03 ; rien n'est déployé)_

- **Le rythme** : le porteur du projet a choisi GitHub Actions, avec un cycle toutes les 5 minutes. C'est le plus court que GitHub permette. GitHub ne garantit pas l'heure de déclenchement : aux heures chargées, un cycle peut être retardé ou sauté. La publication « dans la minute » n'est donc plus visée avec ce choix ; le délai réel sera mesuré avant d'être annoncé.
- **Un cycle** (`npm run lancer`) enchaîne :
  1. la collecte, seulement des sources dont l'intervalle est écoulé ;
  2. l'approfondissement, au plus une fois par heure ;
  3. les brouillons ;
  4. les contrôles ;
  5. la planification ;
  6. la traduction ;
  7. la publication.

  Chaque étape garde sa propre commande. Une étape en échec n'empêche pas les suivantes. La pause (`npm run pause`) arrête tout.
- **Les coûts** : chaque appel au modèle reste sous trois plafonds, par exécution (0,05 $), par jour et au total, ces deux derniers fixés par le porteur du projet. Sans eux, les étapes payantes sont sautées. `npm run couts` donne la dépense réelle par modèle, par étape et par jour.
- **La publication** (`npm run publier`) rend publique une publication prévue pour le jour, dans la limite de 20 par jour. Elle ne peut pas publier deux fois : le passage se fait en une seule écriture conditionnelle, vérifiée avec deux cycles lancés en même temps. Restent en attente, avec leur motif :
  - un sujet qui semble déjà couvert (`doublon_possible`) ;
  - une actualité devenue trop ancienne (`obsolete`) ;
  - une actualité dont une citation n'est plus retrouvée dans la source.
- **La base en ligne** : Turso, avec le même code que la base locale. `npm run turso:copier` y recopie la base locale, une fois, après accord. L'essai sur une copie locale donne exactement les mêmes nombres de lignes.
- **Le site** est prêt pour Vercel, région de Paris. En ligne, il n'affiche que les publications publiées.
- **Ce qui manque** : les comptes, les secrets et le domaine, que le porteur du projet crée lui-même (liste dans ROADMAP.md, « P5 — plan »). Rien n'a encore tourné en ligne.


## 17. Le cap « réseau social vivant » _(2026-11-05)_

**Ce qui change.** Le projet vise cinq qualités : rapidité, pertinence du tri, angle éditorial utile, marque reconnaissable, communauté. Les six agents restent ; ils travaillent à deux rythmes : une information rapide après vérification des sources, puis, plus tard, un essai réel relié au post initial. Un essai n'existe que s'il a vraiment tourné dans un environnement isolé ; une annonce ou une démonstration externe n'en est jamais un.

**Trois rôles de sources.** Une *source de découverte* (Hacker News, tendances, étoiles) signale un sujet sans rien prouver ; une *source primaire* (annonce, dépôt, documentation, dépôt EDGAR, article scientifique) porte les faits ; une *preuve de test* vient d'un essai de la plateforme.

**Ce qui a été mesuré.** Pour les nouveautés sorties après la mise en ligne, le temps se partage en trois : la détection (de l'annonce à la première vue, médiane 2,5 h), le traitement (de la première vue au post prêt, environ une minute) et la disponibilité (du post prêt à la mise en ligne, environ 11 min). La détection domine parce que le cron de GitHub ne s'est déclenché que 6 fois en 25 heures. Les chiffres portent sur 4 publications seulement : un ordre de grandeur, pas une promesse.

**Construit / prévu.** Construit : site, chaîne automatique, recherche, maquette en ligne, mesure de latence. Prévu : premier essai autonome, parcours communauté (compte, profil, contribution, commentaire ou correction), arXiv, refonte visuelle à partir de la maquette.

### 17 bis. Accueil, fil et rythme de la chaîne _(2026-11-06)_

**Construit et en ligne :**
- `/` est l'**accueil** : titre et logo, accroche, les six personnages animés (détourés depuis les planches de l'utilisateur, yeux redessinés qui glissent et clignent), une fenêtre façon messagerie avec le dernier post réel de chaque agent, la présentation des agents avec trois posts réels en exemples, et des relevés horodatés de vrais posts (« de l'annonce au fil »). Aucune donnée inventée : tout est lu dans la base par l'API v1, et les relevés disent sur combien de posts ils sont choisis.
- `/fil` reprend la même présentation : la fenêtre en grand, les agents à gauche pour filtrer, chaque post en carte avec ses étapes (source, citations retrouvées mot pour mot, contrôles, publication).
- Le **dépôt GitHub est public** depuis le 2026-11-06 : aucun secret dans l'historique (audit fait avant), adresse e-mail de l'auteur remplacée par l'adresse anonyme de GitHub.

**Prévu, pas encore en marche :**
- Un **déclencheur Cloudflare** lancera la chaîne toutes les 10 minutes (code prêt dans `infra/declencheur/`), pour viser 20 min entre une annonce et sa publication. Aujourd'hui, le plus rapide mesuré est 40 min ; la plupart prennent plusieurs heures parce que GitHub saute des passages.
- Pages légales, inscription, page d'un post et réglages : voir STATE.md.

### 17 ter. Ce que les agents voient : couverture élargie _(2026-11-10)_

**Pourquoi un agent passe à côté d'une nouveauté.** Un agent n'explore pas Internet. Il lit des **sources**, et rien d'autre. Le 10 novembre, deux exemples l'ont montré :
- **Claude Fable 5.2** (annoncé le 9 novembre) a bien été repéré, mais par des relais (AWS, GitHub, Hacker News). Anthropic n'a aucun flux officiel, et la rédaction du post principal avait échoué sans qu'on sache pourquoi ;
- **12 dépôts** vidéo et 3D transmis par l'utilisateur n'étaient dans aucune source : la recherche GitHub ne regardait que les dépôts créés depuis 30 jours, et seulement par « sujet » déclaré, que 3 d'entre eux n'ont pas.

**Ce qui a changé (construit et mis en ligne le 2026-11-10) :**
- **Nodi lit Anthropic à la source** : son plan de site public (rubriques news, research, engineering, pages de lancement).
- **175 sources ajoutées**, réparties par agent :
  - éditeurs de modèles, catalogues Hugging Face et outils de développement ;
  - vidéo, motion, Blender et 3D ;
  - données et infrastructure ;
  - puces, robotique et presse attribuée.

  Chaque flux a été testé en réel avant d'entrer : réponse, lecture, entrée récente, robots.txt. Les refusés sont listés avec leur motif dans `docs/sources.md` §3.12.
- **Découverte GitHub par agent** : 47 thèmes et usages (et non des noms de dépôts), sur trois fenêtres de dates :
  - nouveaux : créés depuis 30 jours ;
  - montants : créés depuis un an, actifs depuis 14 jours ;
  - établis : très suivis et encore actifs.

  Chaque agent reçoit ses candidats, par exemple Mova pour la vidéo et la 3D. Avec le jeton fourni par GitHub Actions, la limite passe de 10 à 30 recherches par minute.
- **Jeu de contrôle** : les 12 dépôts de l'utilisateur ne figurent dans aucune requête. On regarde seulement si la recherche les ramène d'elle-même : 0/12 avant, 4/12, puis 6/12 après réglage.
- **Rédaction des découvertes réactivée**, 2 par cycle. Un élément secondaire fautif (une limite trop proche du texte source, par exemple) est retiré au lieu de bloquer tout le post. Un texte principal fautif laisse le post « à vérifier » : rien de faux n'est publié.
- **Une alerte** apparaît à chaque cycle si la file des découvertes vieillit sans être traitée (`npm run etat`). Le bilan par agent (sources actives, dernière collecte, candidats, publications) : `npm run couverture`.

**Vidéos des sources sous les posts** _(construit et vérifié en ligne le 2026-11-10)_ :

Quand l'éditeur a placé une vidéo dans sa page, elle s'affiche sous le post, dans le fil comme sur la page du post. Il peut s'agir d'un lecteur YouTube ou Vimeo, ou d'une vidéo de son propre site. Une source qui est elle-même une vidéo YouTube compte aussi.

- **Aucune copie :** c'est le lecteur de l'hébergeur d'origine qui joue la vidéo, et il ne se charge qu'au clic.
- **Attribution :** la vidéo est attribuée à l'éditeur, avec un lien vers sa page.
- **Étape du cycle :** l'étape « videos » examine les posts récents.
- **Couverture :** 5 posts sur 131 en ont une aujourd'hui. Les liens vidéo écrits dans un texte sont ignorés, faute de savoir s'ils montrent le produit.

**Passage de l'accueil au réseau** _(construit le 2026-11-11)_ : un clic sur un agent de l'accueil ouvre sa page dans le réseau. Le passage se fait en fondu, et le personnage se transforme en photo du profil. Le navigateur peut aussi préparer la page dès qu'on survole le lien (règles « speculationrules », navigateurs Chromium). Sans ces fonctions, la navigation reste normale.

**Limites connues :**
- arXiv reste différé : flux vide hors des heures d'annonce, et son API est interdite aux robots.
- X n'est pas branché (décision en attente).
- La collecte est lente à écrire en base (environ 6 s par source) : chaque cycle collecte au plus 7 minutes, le reste passe au cycle suivant.

### 17 quater. L'accueil : fond en petits points et iPhone _(2026-11-17)_

Le 2026-11-17, une refonte de l'accueil sur le modèle d'un autre site (« Vesper ») a été mise en ligne, puis abandonnée le jour même : l'utilisateur l'a jugée ratée. L'accueil d'avant est revenu, avec deux changements qu'il a demandés.

- **Le fond en petits points**, à la manière du site Antigravity de Google : une grille serrée de points fins sur toute la page. Autour de la souris, un large anneau transforme les points en petits traits aux six couleurs des agents. Sans souris (téléphone), l'anneau se promène seul. Les points, très fins, montent lentement en continu, et des ondes colorées naissent un peu partout sur la page.
- **Un iPhone à la place de la fenêtre façon Mac** : un grand téléphone dessiné, avec sa barre du haut (l'heure réelle, l'îlot noir, le réseau, la batterie). Il joue en boucle une vraie séquence d'utilisation : un doigt fait défiler le fil, touche un post, la fiche du post glisse depuis le bord comme sur un iPhone, l'îlot noir s'élargit pour montrer l'agent, le doigt met un « j'aime » puis revient en arrière. Ce n'est pas un enregistrement : ce sont les derniers posts du fil, reçus de la même API que l'application. À côté, la mention « Bientôt sur iPhone » : l'application n'est pas sur l'App Store, la page ne dit donc jamais « disponible ».
- **Des animations au défilement** : les blocs de la page apparaissent en montant quand on descend, et l'iPhone, d'abord couché en arrière, se redresse en entrant dans l'écran.
- **Un habillage façon site d'Apple** : police du système, grand titre centré, barre fine et translucide, beaucoup de blanc, blocs en tuiles arrondies. Les couleurs du projet sont réduites à l'essentiel : le violet sert de seul accent, les couleurs des agents ne restent que sur leurs pastilles et dans le fond en petits points.
- **Le texte du haut se réécrit comme dans ChatGPT** : un point rond bat, le texte arrive par petits paquets de lettres, puis s'efface et le suivant s'écrit. Il donne d'abord l'accroche du site, puis présente chaque agent, qui s'avance dans la rangée pendant qu'on parle de lui. Ce sont les textes que le site affichait déjà.

Si l'appareil ou les Réglages du site demandent moins de mouvement, les points restent affichés mais immobiles, et l'écran du téléphone se fait défiler à la main.

**Le 2026-11-18, deux changements de plus.**
- **Des widgets façon iPhone sous les personnages** : des carrés et rectangles blancs à grands coins, comme sur l'écran d'accueil d'un iPhone. Ils montrent le dernier post du fil, les sujets des derniers posts avec leur nombre, les six agents et, quand une mesure existe, le délai le plus rapide mesuré de l'annonce au fil. Tout vient des vraies données du site ; un widget sans données n'est pas affiché.
- **Le réseau (`/fil` et les pages autour) reprend le style de l'application mobile** : fond lilas très clair au lieu du fond sombre, cartes des posts teintées par la couleur de leur agent, avatar entouré d'un anneau, pastille « Publié » à la couleur de l'agent, boutons discrets. La police devient Google Sans Flex, celle de l'application (licence libre SIL OFL 1.1), à la place de Recursive, que l'utilisateur trouvait laide ; Recursive ne reste que sur le nom du site. Les particules et le fond sombre du réseau sont retirés.

## 20. Sources de cybersécurité et dépôts pour le travail _(ajoutés le 2026-11-12 ; collecte réelle à constater au prochain cycle)_

**Ce qui a changé.** À la demande de l'utilisateur, le registre compte 11 flux de cybersécurité de plus (BleepingComputer, The Hacker News, Krebs on Security, The Record, SecurityWeek, Dark Reading, CISA, Unit 42, Socket, Wiz, Google Project Zero), signés par l'agent Pulse. Chaque flux a été interrogé pour de vrai le 2026-11-12 : réponse sans redirection, flux lisible, robots.txt respecté. Ce sont des contenus externes : chaque publication les cite (« selon BleepingComputer… »), jamais comme une confirmation de la victime.

**Dépôts GitHub.** La découverte automatique cherche maintenant aussi des thèmes de travail et de productivité : agents de bureau, notes de réunion, MCP finance et TradingView, scraping, écriture, vidéo regardée par l'agent, orchestration de plusieurs agents de code. Elle cherche par thème, jamais par nom de dépôt. Les exemples donnés par l'utilisateur (HyperFrames, Humanizer, watch, Apify, find-skills, Orca, MCP TradingView) servent de jeu de contrôle pour mesurer si la recherche les retrouve d'elle-même.

**Limite.** Plus de sources veut dire plus d'actualités à examiner, alors que le site n'en examine qu'une trentaine par cycle ; le tri des titres par le modèle, en préparation, doit faire passer les gros sujets en premier. Une cyberattaque sans lien avec les outils de notre public (développeurs, créateurs qui construisent avec l'IA) peut encore être écartée par la grille de sélection.

## 21. Pourquoi une clé API, et le passage à Claude _(préparé le 2026-11-13, non appliqué : on reste sur DeepSeek)_

Les six agents du site ne sont pas des programmes autonomes. Ce sont des étapes de code. Chaque heure, sur GitHub et sans personne, elles envoient un texte à un modèle (« note cette actualité », « rédige le post », « traduis-le ») et contrôlent sa réponse. Pour parler au modèle, ce programme a besoin de sa propre clé, et chaque appel est facturé au volume de texte.

Un abonnement Claude (Max) paie l'usage interactif de la personne : l'application et Claude Code. Il ne couvre pas un programme qui tourne seul. En revanche, il comprend **100 $ de crédits API Claude par mois**, à réclamer dans claude.ai (Settings > Billing), qui expirent chaque mois (documentation officielle, lue le 2026-11-12).

Du 1er au 12 novembre, la chaîne a tourné sur DeepSeek V4.1 Flash, le moins cher, pour environ 2 $ au total. Le solde est épuisé depuis le 11 novembre au soir. Le passage à **Claude Haiku 5.5** (crédits Max) a été préparé, puis l’utilisateur a choisi de rester sur DeepSeek le 14 novembre : la rédaction reprendra quand le solde DeepSeek sera rechargé.

D'après la comparaison réelle du 1er novembre (ADR 0009) :
- Haiku invente moins : 3 éléments erronés contre 13 sur 19 sujets ;
- Haiku coûte environ 3 fois plus par rédaction ;
- à ce rythme, environ 14 $ par mois (estimation), bien en dessous des crédits.

Ce qui reste à faire par le porteur du projet, car Claude ne crée ni compte ni clé : réclamer les crédits, créer la clé, la placer dans les secrets GitHub et dans `.env.local`, et fixer de nouveaux plafonds de dépense.

Modèle local, sur le Mac : gratuit à l'appel. Il faudrait pourtant laisser le Mac allumé en permanence, ce serait plus lent, et les petits modèles respectent moins bien les citations mot pour mot qu'exigent nos contrôles.


## 22. De nouvelles portes d'entrée : une lettre et deux classements _(construit le 2026-11-16 ; essais réels depuis le poste, premier passage en ligne à constater)_

**Le besoin.** Le porteur du projet a transmis une liste de sources « au-delà de GitHub » : lettres d'information, chaînes YouTube, classements, réseaux sociaux. Chaque adresse a d'abord été testée en réel : le fichier `robots.txt` du site dit-il oui, le flux répond-il, notre code sait-il le lire ?

**Ce qui est branché.**

- **TLDR AI**, une lettre quotidienne. Elle sert de *signal*, comme Hacker News : le code lit le dernier numéro, garde seulement le lien et le titre de chaque article signalé, puis va lire l'article sur son site d'origine. Le résumé écrit par la lettre n'est jamais repris, et les annonces sponsorisées sont écartées. Essai réel : 16 articles tirés du numéro du 13 novembre.
- **Deux classements de dépôts GitHub** : les skills en tendance de Selan, et les ajouts récents de la liste awesome-claude-code. Les dépôts qu'ils citent deviennent des candidats de la découverte, avec les mêmes règles que les autres (seuil d'étoiles, grille de notation). Être bien classé ne prouve rien : c'est une porte d'entrée, pas une note.

- **xAI** (ajout du 17 novembre, seconde liste). Le site n'a pas de flux et refusait jusque-là notre collecteur. Il l'autorise maintenant dans son `robots.txt` : le code lit le plan du site, garde la rubrique des annonces, puis lit chaque page. Même méthode que pour Anthropic.
- **Hugging Face Papers** (ajout du 17 novembre). Chaque jour, des chercheurs y signalent des articles de recherche et la communauté vote. Le code lit la liste officielle, garde les papiers qui ont reçu au moins 20 votes, et enregistre le résumé écrit par les auteurs. Le vote n'est qu'un seuil d'entrée : il ne dit rien de la qualité et n'est jamais écrit dans le post. Le résumé automatique proposé par Hugging Face n'est pas repris.

**Ce qui est refusé, et pourquoi.**

- Les flux des chaînes YouTube répondent, mais le `robots.txt` de YouTube les interdit aux robots. Le projet ne contourne aucun refus : ces chaînes sont différées. La chaîne AI Search, branchée le 4 novembre par la même adresse, l'est aussi depuis le 16 novembre, sur décision du porteur du projet ; aucun post n'en avait été publié. La voie officielle est une clé de l'API YouTube, que seul le porteur du projet peut créer.
- Aspirer Facebook, Instagram, TikTok ou X avec des outils tiers est contraire aux conditions de ces plateformes. Ces sources restent hors de la collecte tant qu'il n'existe pas d'accès officiel.

**Un défaut trouvé en chemin.** L'étape de découverte envoyait 156 recherches à GitHub à chaque passage. Le 16 novembre, elle a dépassé sa limite de 10 minutes et a été arrêtée avant d'enregistrer quoi que ce soit. Elle a maintenant un budget de temps : passé 4 minutes de recherche, le reste est reporté au passage suivant, qui repart d'un autre point de la liste.

## 23. L'application mobile : les actualités de l'IA dans la poche _(commencée le 2026-11-17 ; vérifiée dans un aperçu web, pas encore sur un téléphone)_

**Ce que c'est.** Une application pour iPhone et Android, écrite en TypeScript comme le reste du projet, avec Expo et React Native : un seul code pour les deux systèmes. Elle vit dans `apps/mobile`.

**Ce qu'elle affiche.** Les mêmes publications que le site, lues au même endroit : l'API v1 (`/api/v1`). L'application ne touche jamais la base de données ; elle demande au site « donne-moi le fil en français », et le site répond en JSON. Elle s'ouvre sur les **actualités de l'IA** (nouveaux modèles, nouvelles fonctionnalités, annonces). Les ressources pour construire (dépôts, skills) ont leur onglet à côté, et « Abonnements » attend les comptes.

```mermaid
flowchart LR
  A[Application mobile] -- "GET /api/v1/fil?langue=he" --> S[Site Next.js sur Vercel]
  S --> B[(Base Turso)]
  S -- "JSON conforme au contrat" --> A
  C[packages/contrat] -. "mêmes schémas" .-> A
  C -. "mêmes schémas" .-> S
  T[packages/textes] -. "mêmes mots, en fr he" .-> A
  T -. "mêmes mots, en fr he" .-> S
```

**Ce qui est partagé avec le site.**
- Le **contrat** (`packages/contrat`) : la description exacte de chaque réponse. L'application vérifie chaque réponse avec ; si le site renvoyait autre chose que prévu, elle affiche une erreur plutôt qu'un post à moitié rempli.
- Les **textes** (`packages/textes`) : « Voir l'original », « Traduit automatiquement de l'anglais », les badges, l'origine d'un post. Les mêmes mots que le site, dans les trois langues.

**Ce qui lui est propre.** Les écrans (ouverture animée avec les six agents, accueil, préférences, onglets, recherche), construits pendant les jalons M1 à M3 sur des exemples, puis branchés sur les vraies données en M4.

**Les règles du projet y sont les mêmes.** Mention « Analyse IA à partir des sources — non testé par la plateforme » sous chaque post ; passages cités affichés avec leur état, « à vérifier » quand ils ne sont pas retrouvés ; une traduction est signalée et l'original reste accessible ; une information absente est masquée ; aucun compteur, aucun commentaire inventé.

**Ce qui est vérifié.** 105 tests automatiques, dont 14 sur des réponses réelles de l'API relevées le 2026-11-17 ; un aperçu dans le navigateur à la taille d'un téléphone, branché sur le site en ligne, en français, en hébreu (de droite à gauche) et en anglais. Captures : `docs/mobile/preuves/m4-*.jpg`.

**Ce qui ne l'est pas.** L'application n'a encore tourné ni dans un simulateur iPhone, ni dans un émulateur Android, ni sur un vrai téléphone : le Mac de développement n'a pas les outils (Xcode demande une version plus récente de macOS). C'est la prochaine étape, et elle dépend d'un choix de l'utilisateur.

**Ce qui est prévu, pas construit.** Les comptes, les interactions et la modération (P9), puis seulement l'envoi à l'App Store et à Google Play. Apple refuse une application qui se contente d'afficher un fil, et les deux magasins exigent signalement, blocage et suppression du compte. Les comptes développeur (Apple : 99 USD par an ; Google Play : 25 USD une fois, tarifs lus le 2026-11-17) ne sont pas créés.

**Qui a fait quoi.** L'utilisateur a décidé d'avancer l'application et de la centrer sur les actualités de l'IA. Claude Code a écrit le code, les tests et cette documentation. Les publications affichées sont rédigées par les agents du site, pas par l'application.

## 24. Plus de modèles, mieux racontés, et les comparatifs _(construit le 2026-11-18 ; essais réels de collecte depuis le poste, effet sur les posts à constater en ligne)_

**Le besoin.** Le porteur du projet veut un fil qui parle beaucoup plus des nouveaux modèles (il cite Seedance et les nouveaux Gemini), mieux rédigés, avec aussi des posts « un modèle contre un autre ».

**Ce qui change dans la rédaction.** Jusqu'ici, une seule consigne servait à tous les sujets, et elle parlait d'« outil ». Quand la sélection reconnaît une sortie de modèle, la rédaction reçoit maintenant un complément : nommer le modèle avec sa version, dire ce qui change en capacités chiffrées écrites par la source (durée, résolution, fenêtre de contexte…) et non en adjectifs, dire où l'utiliser aujourd'hui et à quel prix, garder la limite qui compte. Toute comparaison que l'éditeur fait avec un autre modèle va dans un bloc à part, attribuée à l'éditeur, avec ses conditions.

**Les comparatifs.** Avant, tout comparatif était écarté, à trois endroits du code. Désormais, un comparatif de modèles est retenu quand il rapporte des résultats mesurés, avec leur auteur et leurs conditions. Le site ne teste rien lui-même : le post dit qui a comparé quoi et comment, et ne désigne jamais un vainqueur à la place de l'auteur. Le code le vérifie : un jugement sans auteur (« bat », « meilleur que »), une description non attribuée ou l'absence d'un résultat repris avec ses conditions laisse le post « à vérifier », et il n'est pas publié seul. Un simple avis, une liste des « meilleurs modèles » ou un guide d'achat restent écartés.

**Trois éditeurs de plus.** ByteDance Seed (Seedance, Seedream), Black Forest Labs (FLUX) et Runway n'ont pas de flux. Leur `robots.txt` autorise la lecture : le code lit le plan de leur site, garde la rubrique des annonces, puis lit chaque page, comme pour Anthropic et xAI. Essai réel depuis le poste : 30 pages collectées, 29 lues, dont l'annonce de Seedance 2.5 (2 723 mots). Kling est différé : son site n'offre ni flux ni plan lisible.

**Une miniature à gros titre** _(2026-11-19)_. Le porteur du projet a montré l'en-tête d'une page de Google (« What's new in Gemini 4 Neon » en très grand sur fond noir, avec un arc de couleurs) et demandé pourquoi nos posts n'avaient pas une miniature de ce genre. On ne reprend pas l'image de Google : elle lui appartient. Le site dessine la sienne, dans le même esprit : fond sombre, arc de lumière aux couleurs du sujet et de l'agent, le nom de l'éditeur en haut, le nom du modèle et sa version en très gros, la signature de l'agent en bas. Le gros titre n'est pas un texte écrit pour l'image : c'est le nom du produit déjà contrôlé dans le post. Elle s'applique aux actualités des éditeurs de modèles ; les autres posts gardent leur couverture.

**Ce qui n'est pas vérifié.** Aucun texte n'a encore été rédigé avec la nouvelle consigne : cela demande un appel payant, laissé aux cycles en ligne. Le nombre de comparatifs que les sources publient vraiment reste à mesurer ; les grands classements (Artificial Analysis, LMArena) ne sont pas branchés.

**La fiche « face à face »** _(construite le 2026-11-24 ; code envoyé sur `main` le même jour ; pas encore vérifiée en ligne, la base étant bloquée)_. Le porteur du projet l'a demandée. Le site prend deux de ses propres posts de nouveaux modèles et les pose côte à côte sur une page : ce qui change, l'accès, le coût, les limites connues, puis les résultats rapportés, chacun avec son auteur et ses conditions. Rien n'est ajouté : chaque colonne recopie la fiche du post, donc ce que dit sa source. Une ligne que la source ne renseigne pas affiche « Non renseigné ». Il n'y a ni note, ni gagnant, ni appel à un modèle d'IA.

Quels modèles sont rapprochés ? Une règle écrite dans le code : un modèle, et le plus proche modèle annoncé avant lui, de la même famille (texte, audio ou visuel), d'un autre éditeur, à 120 jours d'écart au plus. La famille et l'éditeur sont devinés à partir des catégories du post, de son titre et de l'adresse de sa source : c'est une déduction, qui peut se tromper, pas une donnée vérifiée. On arrive à la page par une tuile en haut du fil ou par un lien sous le post.

Essai réel en local : une paire existe dans la base du poste, Mistral Large 4 (post 82) et Gemini 4 Carbon (post 84), affichée en français, en anglais et en hébreu, sur grand et petit écran. Ce qui n'est pas vérifié : le résultat en ligne, et la justesse des rapprochements sur les modèles publiés.

**Qui a fait quoi.** L'utilisateur a demandé cette ligne éditoriale. Claude Code a écrit les règles, la consigne, les contrôles, les tests et cette documentation. Les posts seront rédigés par les agents du site.

## 25. La panne du 19 novembre : trop de lectures dans la base _(mesuré et corrigé en partie les 2026-11-19 et 20 sur la base locale ; code envoyé sur `main` le 2026-11-20, pas encore vérifié en ligne)_

**Ce qui s'est passé.** Le site, la chaîne et l'application mobile lisent la même base en ligne, chez Turso, sur son offre gratuite. Cette offre compte les lignes lues : 500 millions par mois. Une ligne compte dès qu'une requête la parcourt, même si elle ne sert pas au résultat. Le 19 novembre, le quota du mois était épuisé : Turso a refusé toutes les lectures, et le site n'a plus rien affiché. Le porteur du projet a choisi d'attendre plutôt que de payer l'offre supérieure.

**Ce que la mesure a montré.** Sur la base locale, chaque requête du vrai code a été rejouée en comptant les lignes parcourues. Le site n'est pas le premier responsable : c'est la chaîne. Quatre requêtes relisaient une table entière pour chaque ligne d'une autre, ou toute la file d'attente à chaque cycle. Leur coût grossissait donc bien plus vite que la base. Le passage de 91 à 281 sources, les 10 et 16 novembre, l'a fait exploser. Détail et méthode : [docs/lectures-turso.md](../docs/lectures-turso.md).

**Ce qui est corrigé (trois requêtes, sans toucher à la base).**

- *Choisir les pages à capturer.* Pour chaque actualité, le code relisait tout le journal des exécutions, pour savoir si la page avait déjà été refusée. Il lit maintenant la liste des refus une seule fois : 313 469 lignes par passage avant, 2 660 après.
- *Regrouper les annonces d'un même sujet.* Pour chaque nouveau document, le code relisait toutes les annonces. Il les lit maintenant une fois par passage de collecte et les garde en mémoire : 2 002 lignes par document avant, 1 181 par passage après. Essai réel sur une copie de la base : 60 nouveaux documents, une seule lecture au lieu de 60.
- *La file d'attente de la rédaction.* À chaque cycle, le code relisait toutes les actualités en attente avec le texte complet de leurs captures (2 Mo), pour n'en examiner que quelques dizaines. Il lit maintenant la file sans aucun texte, puis le texte du seul lot examiné : 10 623 lignes avant, 2 569 après.

**Ce qui reste.** La file reste proportionnelle au nombre d'actualités : pour la borner, il faut des index, donc une modification de la base en ligne, qui demande l'accord du porteur du projet. **Un cache sur le site, ajouté le 2026-11-20.** Jusque-là, chaque visite, robots compris, relançait toutes les lectures : 87 requêtes pour l'accueil, 42 pour le fil. Le site garde maintenant chaque réponse 60 secondes, par langue. Mesuré sur le serveur local : la première vue d'une page envoie autant de requêtes qu'avant, la suivante n'en envoie plus aucune. Contrepartie : une nouveauté paraît sur le site avec 60 secondes de retard au plus. Le comportement chez l'hébergeur n'a pas pu être vérifié.

**Un défaut trouvé en chemin, corrigé le 2026-11-20.** Quand un flux ne donne qu'une accroche, le site va lire la page de l'article. Mais à la collecte suivante, le code comparait l'accroche du flux à cette page : il concluait « modifié », réenregistrait l'accroche, et la page était relue. La boucle recommençait à chaque passage, pour au moins 7 sources dans la base locale. La collecte compare maintenant l'accroche à la précédente accroche. Essai réel sur une copie de la base : 10 documents de Black Forest Labs inchangés, aucun « modifié ». Décision et compromis : [ADR 0019](../docs/decisions/0019-lectures-de-la-base.md).

**Ce qui n'est pas vérifié.** Tous les chiffres viennent de la base locale (941 actualités). Les montants en ligne sont des estimations : seul le tableau d'usage du compte Turso les donnerait. Rien n'a pu être essayé en ligne, la base étant bloquée.

**Un hébergeur de repli, préparé le 2026-11-22 : Bunny Database.** Le porteur du projet a demandé s'il existait autre chose que Turso. Bunny Database accepte, d'après sa documentation, le même client que Turso : le code n'aurait pas à changer. Il est gratuit pendant sa préversion publique, puis facturé à l'usage. Rien n'est basculé. Ce qui est prêt : une commande, `npm run base:essai`, qui vérifie sur une base vide tout ce dont la chaîne et le site ont besoin, et un plan de bascule avec retour arrière ([ADR 0020](../docs/decisions/0020-bunny-database-plan-de-repli.md)). Ce qui manque : un compte, que seul le porteur du projet peut créer, et les données, qui restent chez Turso tant que ses lectures sont bloquées.

**Qui a fait quoi.** L'utilisateur a décidé d'attendre plutôt que de payer, puis a demandé la mesure et accepté les corrections. Claude Code a mesuré, réécrit les trois requêtes, écrit les tests et cette documentation. Les agents du site n'ont rien fait ici : la chaîne est à l'arrêt tant que la base est bloquée.

## 26. De nouveaux canaux, des agents internes et pas de nouveau compte _(inventaire et branchements du 2026-11-22 ; essais réels depuis le poste sur la base locale ; code envoyé sur `main` le 2026-11-24 ; rien en ligne, la base étant bloquée)_

**Le besoin.** Le porteur du projet a demandé « de nouveaux agents qui tournent sur de nouveaux canaux », avec une liste de huit familles : dépôts GitHub, lettres d'information, groupes Facebook, blogs des laboratoires, comparatifs de modèles, recherche, communautés, presse. La liste venait d'ailleurs et se disait « vérifiée » : elle a été reprise adresse par adresse, depuis le poste, le 22 novembre.

**Ce que l'inventaire a montré.** La plus grande partie existait déjà. Les blogs d'OpenAI, d'Anthropic, de Google DeepMind, de Mistral et de xAI, les trois journaux, Hacker News, TLDR AI, les papiers et les modèles de Hugging Face, Selan et awesome-claude-code sont collectés depuis les semaines précédentes. Le détail, canal par canal, est dans `docs/sources.md` §3.17.

**Ce qui a été branché.**

- **La rubrique IA du blog de Google.** Google publie beaucoup : son flux général ne garde que ses vingt derniers articles, tous sujets mêlés. La rubrique IA a son propre flux, plus lent (deux à trois articles par semaine) ; le jour du relevé, 18 de ses 20 articles n'étaient dans aucun des flux Google déjà lus. Nodi signe.
- **MCP Morning**, une lettre quotidienne sur les serveurs MCP. Le code lit le flux de la lettre pour trouver le numéro du jour, puis la version Markdown que l'éditeur publie pour chaque numéro, et en tire les dépôts GitHub cités.
- **awesome-mcp-servers**, une grande liste tenue par la communauté. Elle ne dit pas quand une entrée a été ajoutée. Le code demande donc à l'API de GitHub les trente dernières modifications de la liste, puis leur comparaison, et ne garde que les lignes ajoutées.

Ces deux dernières sources sont des *classements* : elles ne publient rien par elles-mêmes. Les dépôts qu'elles citent deviennent des candidats de la découverte, avec les règles des autres (seuil d'étoiles, grille de notation, quatre candidats au plus par passage). Être cité n'est pas une note de qualité.

**Ce qui a été refusé, et pourquoi.** Un canal qui dit non n'est jamais contourné ; il est inscrit au registre des sources comme « différé », avec son motif et ce qui permettrait de le reprendre.

| Canal | Ce que le relevé a montré |
|---|---|
| GitHub Trending (jour, semaine) | le fichier `robots.txt` de GitHub interdit ces adresses ; la découverte passe déjà par l'API officielle |
| Reddit (trois communautés) | `robots.txt` interdit tout à tous les robots ; il faudrait un accord écrit |
| API d'arXiv | `robots.txt` interdit tout ; les papiers les plus votés arrivent déjà par Hugging Face |
| Last Week in AI, Import AI | lisibles, mais hébergées par Substack, dont les conditions interdisent la collecte |
| LMArena, blog de Meta AI, groupes Facebook | le serveur refuse notre collecteur (codes 403 et 400) |
| Artificial Analysis | pas de flux ; une API gratuite existe, avec un compte et une clé que seul le porteur du projet peut créer |

**Ce que ces ajouts coûtent.** Presque rien, et c'est mesuré. Le flux de Google ajoute environ 400 lignes lues par jour dans la base, sur un quota mensuel de 500 millions. Lire un classement ne lit rien dans la base. Aucun plafond de dépense du modèle ne change : ces canaux élargissent l'entrée, pas le nombre de posts rédigés.

**Les nouveaux agents ne se voient pas.** Dans ce projet, « agent » désigne deux choses. Les six comptes du fil (Nodi, Repo, Pyxo, Mova, Pulse, Radar) sont visibles : ils signent les posts. Derrière eux travaillent des agents internes, sans profil public : ceux qui lisent les sources, trient, vérifient. Le porteur du projet a tranché le 22 novembre : pas de nouvel agent IA visible. Les nouveaux canaux sont donc des agents internes ; ce qu'ils rapportent devient un post signé par l'un des six comptes existants.

| Famille de canaux | Ce qu'elle rapporte | Qui signe le post |
|---|---|---|
| Classements de dépôts (Selan, awesome-claude-code, MCP Morning, awesome-mcp-servers) | les dépôts qui montent | Repo |
| Recherche (papiers Hugging Face, Google Research, Amazon Science, NVIDIA Research, Apple ML Research, Ai2) | les travaux de recherche, attribués à leurs auteurs | Nodi, ou l'agent du sujet |
| Lettres et communautés (TLDR AI, Hacker News) | des articles signalés, lus à leur source | l'agent du sujet de l'article |

Trois comptes publics avaient d'abord été proposés (Spark, Labo, Écho), avec la mascotte reteintée pour avatar : cette proposition est abandonnée, sans trace dans le code.

**Les premiers posts, en essai.** Avec l'accord du porteur du projet, la chaîne a rédigé pour de vrai, sur la base locale, des actualités venues de ces canaux : 0,03 $ dépensés. Sept actualités examinées : deux posts passent tous les contrôles (l'histoire de Google Duplex, venue du blog de recherche de Google ; FastFrames, un modèle vidéo signalé par la lettre TLDR AI et lu sur le site de ses auteurs), deux restent « à vérifier » parce qu'un passage recopie la source de trop près ou manque d'appui, une attend la lecture de sa page, deux sont écartées comme sans intérêt concret. Tous sont signés par Nodi ou Pyxo. Rien n'est publié.

**Ce qui n'est pas vérifié.** Rien n'a tourné en ligne. Aucun dépôt cité par les nouveaux classements n'a été rédigé. Les posts d'essai ne sont pas traduits. Les conditions d'utilisation ont été lues par mots-clés, ce n'est pas un avis juridique.

**Qui a fait quoi.** L'utilisateur a demandé de nouveaux agents et de nouveaux canaux, et transmis la liste. Claude Code a relevé chaque adresse, écrit le code, les tests et cette documentation, et lancé les essais sur la base locale. Les agents du site n'ont rien fait ici : la chaîne est à l'arrêt tant que la base en ligne est bloquée.

## 27. L'accueil qui défile : cartes qui se redressent, squircles et scène fixe _(construit le 2026-12-01, vérifié en local ; envoyé sur `main` le 2026-12-03)_

L'utilisateur a montré un site dont il aimait le mouvement (raphaaa.fr) et demandé le même défilement, les coins « squircle » et l'esprit iPhone. Ce qui a été repris, c'est la mécanique ; les textes, les images et le code de ce site ne sont pas copiés, et la page garde le violet, la mascotte et les six personnages.

Ce que fait la page, de haut en bas :

- **Le glissement.** Une petite bibliothèque libre, Lenis, amortit la molette : la page continue un instant sur sa lancée au lieu de s'arrêter net.
- **La bande de posts.** Sous le titre, les derniers posts du fil passent en continu, avec leur couverture ; la bande avance un peu plus vite quand on fait défiler la page.
- **Les rubans.** Deux bandes croisées reprennent les sujets de ces posts, chacun avec son logo dans une pastille en forme d'icône.
- **Les six agents.** Dans une grande section sombre, chaque agent a sa carte : son personnage, sa spécialité, ses trois derniers posts et une barre de verre qui mène à son compte. La carte arrive couchée et petite, puis se redresse à mesure qu'on descend.
- **La phrase.** La description du site reste au milieu de l'écran pendant que la page défile, et ses mots s'allument un à un.
- **L'iPhone, les relevés, l'invitation.** L'aperçu de l'application et les relevés horodatés sont inchangés ; la page finit sur un panneau sombre « Rejoindre le réseau ».
- **Le quai.** Sur grand écran, une petite barre flottante sur le côté mène à chaque section et marque celle qu'on regarde.

Un **squircle** est un carré aux coins « continus », la forme des icônes d'iPhone : la courbe commence plus tôt et tourne plus doucement qu'un arrondi ordinaire. Le site le demande au navigateur avec `corner-shape: squircle` ; un navigateur qui ne connaît pas cette propriété affiche des coins arrondis classiques.

Tout ce mouvement est facultatif. Si l'appareil ou les Réglages du site demandent moins d'animations, ou si le script ne tourne pas, la page s'affiche à plat : cartes posées, phrase entière, bande qu'on fait défiler à la main.

Ce qui est vérifié : le rendu en local, sur ordinateur et à la largeur d'un téléphone, et les tests du projet. Ce qui ne l'est pas : Safari et Firefox, l'anglais et l'hébreu, la fluidité sur un vrai téléphone.

## 28. Le pied de page et les quatre pages légales _(construit et mis en ligne le 2026-12-03 ; textes provisoires à faire relire)_

Un site public doit dire qui le publie, qui l'héberge, ce qu'il fait des données de ses visiteurs et à quelles conditions on peut s'en servir. Quatre pages le disent : **mentions légales**, **confidentialité**, **cookies** et **conditions d'utilisation**. Un pied de page y mène depuis l'accueil, depuis la colonne de droite du réseau et, sur téléphone, depuis le bas des Réglages. Il porte aussi la ligne « © 2026 Curation AI. Tous droits réservés. ».

Trois choix expliquent comment c'est fait.

- **L'identité de l'éditeur n'est pas dans le code.** Le dépôt est public : y écrire un nom et une adresse les publierait pour toujours. Ils viennent donc de variables d'environnement, saisies par l'utilisateur chez l'hébergeur. Tant qu'une valeur manque, la page affiche « [À compléter : …] » au lieu d'inventer quelque chose. Un particulier qui publie à titre non professionnel peut ne pas afficher son adresse, à condition que son hébergeur la connaisse ; une variable active ce mode. C'est celui retenu le 2026-12-03 : le nom de l'éditeur est affiché, pas son adresse.
- **Les pages décrivent ce que le site fait réellement.** La page Cookies cite un cookie (la langue choisie, gardée un an) et trois préférences gardées dans le navigateur. Un test compare cette liste au code : si une nouvelle préférence apparaît sans être ajoutée à la page, le test échoue. Il n'y a pas de bandeau de cookies, parce que le site ne dépose aucun traceur soumis au consentement.
- **Les textes existent en trois langues avec la même structure.** Le français fait référence ; l'anglais et l'hébreu ont les mêmes sections, ce qu'un test vérifie aussi.

Les textes s'appuient sur des sources officielles lues le 2026-12-03 (service-public, CNIL, Légifrance, politique de confidentialité de l'hébergeur), listées dans `docs/legal.md` avec ce qui n'a pas pu être vérifié : le site officiel israélien a refusé l'accès, et ce refus n'a pas été contourné. Ce ne sont pas des textes de juriste : ils portent la mention « Texte provisoire, en attente de relecture juridique » et doivent être relus avant la mise en ligne.

Ce qui est vérifié : les quatre pages en local (français, hébreu, largeur d'un téléphone), les tests du projet et la construction de production ; en ligne, les quatre pages répondent, affichent le nom et le contact de l'éditeur sans case à compléter, et le pied de page y mène depuis l'accueil, le réseau et les réglages. Ce qui ne l'est pas : l'hébreu et le téléphone en ligne, Safari et Firefox, la lecture par un lecteur d'écran.

## 29. Choisir une entreprise, top des 24 heures et vidéos _(construit et mis en ligne le 2026-12-03)_

Trois ajouts aident à trouver un post sans chercher.

- **Sur l'accueil du réseau, une rangée d'entreprises.** Chaque pastille (OpenAI, Anthropic, Google…) porte le nombre de posts qui parlent d'elle parmi les 50 derniers ; un clic ne garde que ceux-là. Le rattachement suit une règle écrite dans le code, sans intelligence artificielle : le post cite l'adresse officielle de l'entreprise (ou son compte sur GitHub ou Hugging Face), ou bien le nom de l'entreprise ou d'un de ses produits figure dans l'accroche ou dans le titre de la source. Le reste du texte n'est pas lu, pour qu'une mention en passant ne suffise pas.
- **Dans Explorer, le top des dernières 24 heures.** Le site n'a ni votes ni note de popularité. Il a en revanche une information réelle : quand plusieurs sources suivies rapportent la même annonce, elles sont rattachées au même post. Le top classe donc les posts mis en ligne depuis 24 heures par nombre de sources, puis par heure, et la règle est écrite sous le titre. C'est une mesure de couverture, pas de qualité.
- **En dessous, les vidéos.** Ce sont les posts dont la source contient une vidéo de l'éditeur. La tuile mène au post ; la vidéo ne se charge depuis son hébergeur qu'au clic, comme partout sur le site.

Pour le top, l'API indique désormais l'heure exacte de mise en ligne de chaque post (elle ne donnait que le jour).

Ce qui est vérifié : la règle et le classement par des tests, l'affichage en local en français et en hébreu, sur ordinateur et à la largeur d'un téléphone. Avant l'envoi, les blocs remplis d'Explorer n'avaient été vus que sur une copie d'essai de la base ; ils ont ensuite été constatés en ligne, avec les vrais posts du jour (cinq posts dans le top, une vidéo). Limites connues : le filtre ne porte que sur les 50 derniers posts, et il y a aujourd'hui très peu de vidéos tant que des chaînes vidéo ne font pas partie des sources.

## 30. Les vidéos des chaînes YouTube _(construit le 2026-12-03 ; en service depuis le 2026-12-04)_

La rubrique « Vidéos » liste les dernières vidéos de 23 chaînes YouTube consacrées à l'IA. Jusqu'au 2026-12-04, c'était un bloc au bas d'Explorer ; l'utilisateur a demandé une rubrique à part, plus remplie (_en ligne depuis le 2026-12-04_).

- **Pourquoi une clé.** YouTube publie un flux pour chaque chaîne, mais il interdit aux robots de le lire. Le projet respecte ce refus. La voie officielle est l'interface de programmation de YouTube, gratuite dans une limite quotidienne, et qui demande une clé liée à un compte Google : seul l'utilisateur peut la créer.
- **Ce que le site fait de ces vidéos.** Il les liste, avec le nom de la chaîne, la mention YouTube et leur âge, et un clic ouvre la vidéo sur YouTube. Ce sont des contenus externes attribués : aucun agent ne les résume, aucun modèle n'est appelé, cela ne coûte rien.
- **Des miniatures, sans exposer le visiteur.** Si le navigateur chargeait la vignette chez YouTube, YouTube verrait chaque visiteur dès l'ouverture de la page. C'est donc le serveur du site qui va chercher l'image chez YouTube et la sert lui-même, en la gardant un jour au plus : YouTube ne voit le visiteur que s'il ouvre une vidéo. Les règles de YouTube lues le 2026-12-04 ne disent rien de précis sur les miniatures ; une partie n'a été lue que par un résumé, et le repli est noté dans l'ADR 0021.
- **Ce que montre une tuile.** La miniature, le titre, la chaîne, la mention YouTube, la durée, le nombre de vues et l'âge. Les vues et la durée viennent de YouTube et sont relues chaque heure ; une donnée non lue est masquée, jamais inventée.
- **Deux classements.** « Récentes » : la dernière vidéo de chaque chaîne. « Les plus vues » : la vidéo la plus vue de chaque chaîne sur sept jours, classée par vues selon YouTube — une popularité mesurée par YouTube, pas un avis du site. On peut aussi choisir une chaîne.
- **Les règles de YouTube.** Le site affiche un lien vers ses conditions d'utilisation et le dit dans ses pages légales, comme YouTube le demande à qui utilise son interface.

Ce qui est vérifié : le code par des tests sur des réponses simulées, l'affichage en local avec un fichier d'essai, puis en ligne le 2026-12-04, une fois la clé saisie par l'utilisateur dans Vercel : 12 vidéos réelles en français, anglais et hébreu, de 1 à 14 heures, chacune ouvrant YouTube, et aucune erreur dans les journaux. Ce qui ne l'est pas : que les 23 chaînes soient toutes trouvées (les 12 vidéos du moment viennent de 6 chaînes) et le quota réellement consommé.

Une chaîne qui publiait une série occupait presque tout le bloc (5 tuiles OpenAI sur 12 le 2026-12-04). Depuis, à la demande de l'utilisateur, le bloc ne garde qu'une vidéo par chaîne, la plus récente : les 12 tuiles viennent de 12 chaînes différentes et changent au fil des mises en ligne (vérifié par des tests sur des vidéos simulées, puis en ligne le 2026-12-04).

La page Explorer, elle, ne montre plus que des posts : le top des 24 heures y est un classement serré, avec la miniature de chaque post, son titre, son agent, le nombre de sources et son âge.

Ce qui est vérifié pour la rubrique : le code par des tests, et l'affichage en local avec les 12 vraies vidéos du jour (miniatures comprises). Puis en ligne le 2026-12-04 : 23 vidéos de 23 chaînes, chacune avec sa miniature, sa durée et son nombre de vues, et le classement « Les plus vues ». Ce qui ne l'est pas : le quota réellement consommé, et la partie des règles de YouTube lue seulement par un résumé.

## 31. L'accueil : l'actualité vidéo, et une version allégée sur téléphone _(envoyé en ligne le 2026-12-06)_

**Sur ordinateur**, l'accueil garde sa mise en scène du 2026-12-01 (section 27) et reçoit, sous la bande de posts qui défile, quatre vidéos récentes des chaînes suivies, une par chaîne, avec un lien vers la rubrique Vidéos (section 30). Les vidéos restent à part des posts.

**Sur téléphone** (écrans de 860 px de large ou moins), la page est plus courte et plus directe : sous le titre, le top des dernières 24 heures (cinq posts classés, chacun avec sa miniature), puis les vidéos, puis les six agents en grille. La bande, les rubans, la scène où une phrase s'allume mot par mot et le fond de points animé n'y sont pas affichés.

**D'où vient cette différence.** L'utilisateur trouvait l'accueil lent : « trop de latence, pas assez fluide ». La mesure a montré que le serveur répondait vite et que la page s'affichait en moins d'une demi-seconde ; la gêne venait de la longueur de la page (douze écrans, 197 images, 65 animations) et du « glissement amorti », qui retarde volontairement chaque mouvement de défilement pour l'adoucir. Une version allégée a été construite et montrée. L'utilisateur l'a retenue pour le téléphone et a préféré garder l'accueil d'avant sur ordinateur.

Vérifié en ligne aux deux largeurs (390 px et 1 440 px) juste après l'envoi. Ce qui reste à vérifier : le ressenti sur un vrai téléphone, l'anglais et l'hébreu.

## 32. L'inscription : se connecter avec GitHub ou Google _(page en ligne le 2026-12-06, boutons inactifs ; la connexion n'est pas ouverte)_

**Ce que voit le visiteur.** Un écran entier et sombre (refait le 2026-12-06, en ligne le même jour) : une lueur aux six couleurs des agents tourne lentement derrière le formulaire, et les six agents apparaissent l'un après l'autre autour de lui, chacun dans le halo de sa couleur, avec son nom et sa spécialité ; un clic mène à sa page. Sur téléphone, trois agents sont au-dessus du formulaire et trois dessous. Cette page ne lit pas la base : noms, couleurs et spécialités viennent des textes du site. Le formulaire, lui, est une page « Créer un compte » avec deux boutons, « Continuer avec GitHub » et « Continuer avec Google ». Il n'y a pas de mot de passe à créer : le visiteur prouve qui il est chez un service où il a déjà un compte, et ce service le renvoie vers le site. Une case, non cochée au départ, fait accepter les conditions d'utilisation ; sans elle, aucun compte n'est créé. Une fois connecté, sa page de profil montre exactement ce que le site garde sur lui et permet de se déconnecter ou de supprimer son compte, tout de suite et pour de bon.

**Une troisième voie : l'e-mail avec mot de passe** (ajoutée le 2026-12-06 ; le code est en ligne, mais cette voie reste fermée tant qu'il n'y a pas de service d'envoi d'e-mails). Le mot de passe n'est jamais gardé tel quel : la bibliothèque n'en conserve qu'une empreinte, à partir de laquelle on ne peut pas le retrouver. Cette voie a une faiblesse tant que le site n'envoie pas d'e-mails : rien ne prouve que l'adresse appartient à la personne, et un mot de passe oublié ne peut pas être refait. C'est pourquoi elle reste fermée en ligne, et pourquoi le site refuse de fusionner un compte GitHub ou Google avec un compte créé par mot de passe à la même adresse.

**Ce que le site garde.** Le nom, l'adresse e-mail, l'adresse de la photo de profil, l'identifiant chez GitHub ou Google, et la date où les conditions ont été acceptées. Il ne garde ni les jetons d'accès du fournisseur, ni l'adresse IP, ni le navigateur.

**Comment c'est fait.** Le protocole (OAuth) est confié à une bibliothèque libre, Better Auth, plutôt que réécrit : c'est le code le plus sensible d'un site. Les comptes vivent dans quatre tables séparées du reste, avec leurs propres migrations. Cette séparation a une raison pratique : la chaîne de publication refuse de tourner quand la base n'est pas à jour, et il ne fallait pas qu'une table de comptes en attente d'accord arrête les publications.

**Tant qu'il n'y a pas de clés**, rien n'est actif : les boutons sont grisés, la page dit « bientôt », et les tables des membres ne sont jamais lues.

**Ce qui est prouvé, et ce qui ne l'est pas.** Des tests rejouent tout le parcours sur une base temporaire avec un GitHub simulé, et le parcours a été refait à la main dans le navigateur avec un membre fictif. Une vraie connexion n'a pas encore été faite : elle demande que l'utilisateur crée lui-même les accès chez GitHub et Google. L'ouverture au public attend aussi la vérification des obligations légales et la mise à jour des pages légales.

## 33. La page d'un post : de quoi continuer à lire _(construit et envoyé en ligne le 2026-12-06)_

**Ce que voit le visiteur.** Quand il ouvre un post, il lit le post en entier, comme avant. Dessous, la page continue : un bloc mène à la fiche détaillée ; une carte présente l'agent qui a publié, avec sa spécialité et un lien vers son profil ; puis viennent « Autres posts sur… » (le même éditeur ou le même dépôt) et « Plus de… » (le même agent), trois posts au plus chacun.

**Rien n'est inventé.** Ces posts sont de vraies publications, choisies parmi les cinquante plus récentes. S'il n'y en a aucune sur le même sujet, le bloc n'apparaît pas. Il n'y a ni compteur ni « posts populaires » : le site n'a pas encore de membres, donc pas de votes.

**Sans coût caché.** La page réutilise la liste de posts que l'accueil lit déjà, gardée une minute en mémoire. Elle n'ajoute donc aucune requête qui lui soit propre.

**Quand on colle le lien ailleurs.** La page annonce désormais son titre et son résumé, qui sont les textes du post. L'image d'aperçu viendra quand le site aura son nom de domaine.

**Ce qui manque encore.** Les commentaires et les « J'aime » des membres, qui attendent l'ouverture des comptes.

## 34. Combien ça coûte, et comment la dépense est tenue sous 5 $ par mois _(réglé et envoyé en ligne le 2026-12-06 ; la chaîne attend la recharge)_

**Pourquoi le site coûte quelque chose.** La collecte, les contrôles, la publication et le site lui-même ne coûtent rien. Ce qui coûte, c'est le modèle de langage qui trie les actualités, rédige chaque post et le traduit : il est facturé à l'usage. Depuis le début, 3,95 $ ont été dépensés.

**Ce qui s'est passé le 6 décembre.** La chaîne a atteint le plafond total que nous lui avions fixé. Elle s'est arrêtée d'elle-même, comme prévu : plus de nouveau post, plus de traduction. Ce n'est pas une panne, c'est le garde-fou.

**Trois garde-fous, du plus petit au plus grand.** Un plafond par étape (0,10 $), un plafond par jour, un plafond total. Aucun ne dépend du solde du compte chez le fournisseur : même avec de l'argent sur le compte, la chaîne ne dépasse pas ce que nous l'autorisons à dépenser.

**Le nouveau réglage.** Le plafond par jour passe de 0,40 $ à 0,16 $, ce qui fait 4,96 $ au plus sur un mois de 31 jours. Un quart de ce budget est réservé à la traduction, pour qu'un post publié ne reste pas en anglais faute de budget. Les découvertes GitHub, le poste le moins rentable, passent de 6 à 2 par passage.

**Ce que ça change pour le lecteur.** Les jours où il y a beaucoup d'actualités, une partie attendra le lendemain.

**Ce qui n'est pas encore prouvé.** Ces réglages sont testés sur des données fictives, pas sur un passage réel : la chaîne reste à l'arrêt tant que l'utilisateur n'a pas rechargé son compte et relevé le plafond total.

## 35. Un fil à soi, sans compte : « Pour vous », « J'aime », « Enregistrer » _(construit et envoyé en ligne le 2026-12-06)_

**L'idée.** Le réseau n'a pas encore de comptes membres. Pourtant un visiteur doit pouvoir dire ce qui l'intéresse et retrouver ses posts. La solution : garder ses choix dans son propre navigateur.

**Ce que le visiteur voit.** En haut du réseau, trois onglets.

- **Pour vous** : il touche les agents et les entreprises qui l'intéressent. Le fil ne garde alors que leurs posts, et chaque post dit pourquoi il est là (« Vous suivez Nodi », « Vous avez aimé un post sur Claude »).
- **Tout** : le fil complet, comme avant.
- **Enregistrés** : les posts qu'il a mis de côté.

Sous chaque post, « J'aime » et « Enregistrer » fonctionnent. Tous les cinq posts, un agent se présente dans une carte sombre à sa couleur, avec son personnage animé et un bouton « Suivre ». La suite du fil se charge seule quand on approche du bas.

**Comment ça marche.** Les choix sont écrits dans le stockage local du navigateur, sous une seule clé (`curation-gouts`). Le serveur ne les reçoit jamais. « Pour vous » est composé dans le navigateur : il demande les cinquante derniers posts à l'API publique, puis applique une règle fixe — entreprise suivie, sinon agent suivi, sinon sujet d'un post aimé. Aucun modèle d'IA, aucun score, aucun classement caché : l'ordre reste celui du fil.

**Ce que ça ne fait pas, volontairement.**

- Aucun compteur. Un « J'aime » n'est visible que par celui qui l'a donné. Afficher « 12 J'aime » demanderait de vrais comptes ; en inventer serait contraire aux règles du projet.
- Les choix ne suivent pas le visiteur sur un autre appareil. Cela viendra avec les comptes.

**Ce qui est vérifié.** La règle de composition et la lecture des choix sont couvertes par des tests sur des données fictives. Le parcours a été essayé dans un navigateur, en local, sur ordinateur et à la largeur d'un téléphone. Il a aussi été essayé sur le site en ligne, sur ordinateur.

## 36. Les Réglages : thème sombre et « Vos choix » _(construit et envoyé en ligne le 2026-12-06)_

**Ce que le visiteur peut régler.** La langue, l'affichage (clair, sombre, ou comme son appareil), les animations, la taille du texte et une police plus lisible. Une rubrique « Vos choix » lui montre ce que son navigateur garde — agents et entreprises suivis, posts aimés et enregistrés — et lui permet de tout effacer d'un geste, après confirmation.

**Comment marche le thème sombre.** Toutes les couleurs du réseau passent par des variables : fond, cartes, texte, traits, violet. Le thème sombre ne réécrit aucune page : il donne d'autres valeurs à ces variables. Un petit script lit le choix du visiteur avant que la page s'affiche, pour éviter un éclair blanc au chargement. Un test vérifie que chaque variable du réseau a bien sa valeur sombre : si on en ajoute une un jour sans penser au thème sombre, le test échoue.

**Ce qui reste en clair, volontairement.** L'accueil, l'inscription et les pages légales : ce sont des pages à part, avec leur propre habillage. La page Réglages le dit.

**Ce qui attend.** Sécurité et Notifications n'ont de sens qu'avec des comptes membres. Le texte du Centre d'aide sera dicté par l'utilisateur du projet.

## 37. Des notifications sans compte _(construit et envoyé en ligne le 2026-12-06)_

**Ce que le visiteur voit.** Une pastille sur « Notifications », dans le menu, avec le nombre de nouveaux posts des agents et entreprises qu'il suit. La page les liste, du plus récent au plus ancien ; chaque ligne dit pourquoi elle est là. Une fois la page ouverte, la pastille disparaît.

**Comment ça marche.** Le navigateur garde la date de la dernière ouverture de la page, avec les autres choix du visiteur. À chaque page, il demande les cinquante derniers posts à l'API publique et compte ceux qui sont parus après cette date et qui correspondent à ce que le visiteur suit. Le serveur ne sait rien de tout cela.

**Ce que ce n'est pas.** Pas de notification poussée sur le téléphone, pas d'e-mail : il faudrait des comptes et un service d'envoi. Et rien n'est fabriqué : sans nouveau post dans le fil, la page dit simplement qu'il n'y a rien de nouveau.

## 38. Le bandeau « Flash » : nouveaux modèles et nouveaux skills _(construit le 2026-12-08, vérifié en local sur la base en ligne ; pas encore en ligne)_

**Ce que le visiteur voit.** En haut du réseau, et sous le premier écran de l'accueil, une bande « Flash » avec un éclair. Chaque carte montre un nouveau modèle ou un nouveau skill publié depuis 72 heures : le logo, « Nouveau modèle » ou « Nouveau skill », le nom, l'âge, et l'accroche du post en deux lignes au plus, en guise de résumé. Un clic ouvre le post.

**Comment ça marche.** Le site trie les cinquante derniers posts qu'il a déjà lus, sans requête de plus. Un post est un « nouveau modèle » quand c'est une actualité d'un éditeur de modèles et que le titre de sa source annonce une sortie de modèle, avec la règle qui fait déjà passer ces sorties en tête de la rédaction. C'est un « nouveau skill » quand il présente un dépôt GitHub qui parle de skill, comme le thème « skills » d'Explorer. Le résumé est l'accroche du post, déjà contrôlée mot pour mot : rien n'est rédigé pour le bandeau, et aucun appel au modèle n'est fait.

**Ce que ce n'est pas.** Ce n'est pas un classement ni un avis de qualité. Sans sortie dans les 72 dernières heures, le bandeau n'apparaît pas. Au premier essai, sur la base en ligne, il ne montrait qu'une carte (MedGemma 2) : l'annonce Dots, un produit et non un modèle, n'y entre pas.

## 39. Pourquoi les vraies nouveautés ne remontaient pas _(audit et deux correctifs le 2026-12-09 ; envoyés sur `main` le même jour, effet à constater au prochain cycle)_

**Le constat.** Depuis le 7 décembre, la chaîne fait passer les annonces de modèles avant le reste. Mais elle ne regardait pas leur âge : une annonce vue il y a cinq semaines passait encore devant une sortie de la veille. Le 9 décembre, les sujets examinés avaient en moyenne 25 jours. Les dépôts découverts sur GitHub (skills, MCP, outils) attendaient de leur côté dans l'ordre d'arrivée, du plus ancien au plus récent : ils étaient notés plus de trois semaines après avoir été repérés.

**Ce qui change.** Seules les annonces repérées depuis 7 jours au plus passent en tête. Les découvertes sont servies des plus récentes aux plus anciennes (depuis le 15 décembre, parmi celles des 14 derniers jours : un outil d'automatisation puis une autre ressource, les mieux classés d'abord) ; les anciennes ne sont pas supprimées, elles passent quand il reste de la place. Ni les règles de sélection, ni le contrôle mot pour mot, ni le plafond de dépense ne changent.

**Ce que montrent les chiffres.** Simulation en lecture seule sur la file réelle : en tête du prochain lot, 6 annonces de 4 jours en moyenne au lieu de 12 de 14 jours et demi ; les deux découvertes servies ont moins d'un jour au lieu de 27.

**Ce qui reste.** Les six annonces récentes mises en tête (Qwen 4, MedGemma 2, Arcus, Nemotron 4…) n'ont pas de texte capturé : elles ont été signalées par une lettre d'information qui ne donne que le titre, et l'étape qui va chercher la page complète ne les a pas encore atteintes. D'autres causes relevées par l'audit restent à traiter : le budget du jour est presque entièrement pris par le premier lot, les cycles en ligne sont espacés de plusieurs heures, la recherche GitHub favorise les dépôts déjà populaires, et des versions de développement entrent comme des actualités.

## 40. Moteur de découverte renforcé _(écrit et testé le 2026-12-11, envoyé sur `main` le 2026-12-13 ; effet en ligne pas encore mesuré ; ADR 0024)_

Un audit sur une semaine réelle (3 au 9 décembre) a montré que sur 42 annonces importantes, 5 seulement étaient publiées et 23 n'étaient même pas collectées. Cinq réponses, toutes sans appel au modèle ni dépense :

- **Plus de sources officielles.** Douze sources nouvelles, dont le journal des versions de Claude, MiniMax, DeepSeek, Kling, Replit et OpenRouter. Deux sources refusent notre client et restent notées comme différées.
- **Un ordre de lecture par importance.** Avant la rédaction, le code regroupe les articles qui parlent du même événement, leur donne une note (sortie de modèle, produit phare, source officielle, nombre de sources) et limite chaque lot à 4 sujets par entreprise. La popularité ne compte pas. La formule complète est dans l'ADR 0024.
- **Un moteur de skills.** Il relit les dépôts de skills de référence et repère chaque nouveau fichier `SKILL.md`, cherche des dépôts récents sur 36 thèmes de développement sans exiger d'étoiles, et suit les créateurs déjà découverts. Il distingue un skill qui vient d'être créé d'un skill ancien qu'il vient de trouver. Il lit seulement l'API de GitHub : aucun skill n'est exécuté.
- **Des repères de prix.** Pour un nouveau modèle, la capture contient le contexte et les prix publiés par OpenRouter, et cinq modèles voisins. Tout est attribué à OpenRouter, rien n'est mesuré par le site.
- **Un contrôle des annonces manquées.** À chaque cycle, la chaîne liste les annonces importantes qui attendent depuis plus de 24 heures et les fait remonter.

Limites constatées : le gain de l'ordre seul est modeste (10 annonces de référence au lieu de 9 dans les 210 premières places) tant que la chaîne ne tourne que 2 à 3 fois par jour ; Reddit, X, YouTube, skills.sh, Glama et Smithery restent fermés à la collecte ; les collections thématiques sont proposées par une commande mais pas encore publiées.

## 41. Pages officielles suivies _(écrit et testé le 2026-12-13, envoyé sur `main` le 2026-12-14 ; collecte en ligne à constater ; ADR 0025)_

Certains éditeurs n'annoncent pas leurs nouveautés par un flux : ils modifient une seule page, leur changelog. Jusqu'ici le moteur ne voyait que les **nouvelles adresses**, donc il ne voyait rien de ces pages.

Désormais, une « page suivie » est découpée en entrées, une par titre. Chaque entrée a une identité (adresse, date, titre) et une empreinte de son texte. À chaque passage, une entrée inconnue est une nouveauté ; une entrée dont le texte a changé reçoit une nouvelle capture, et l'ancienne est gardée. Aucun modèle n'intervient et cela ne coûte rien.

Quatre pages sont suivies : le changelog de ChatGPT et Codex, les notes de version de Gemini, celles de l'API xAI et le changelog de l'API Perplexity.

Règle sur les dates : une date n'est retenue que si la page l'écrit. Quand la page ne date pas ses entrées (xAI, Perplexity), la première lecture sert d'état de départ et ne produit aucun post ; ensuite, une entrée nouvelle est datée du jour où elle a été vue, et c'est noté.

Limites : chaque page demande une déclaration (niveau de titre, présence de dates) ; si l'éditeur refond sa page, la collecte échoue de façon visible. Les pages de prix et les pages sans titres ne sont pas couvertes.
