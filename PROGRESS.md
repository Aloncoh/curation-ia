# Historique

Évolution datée des jalons et des vérifications **réellement faites**. L'état courant est dans [STATE.md](STATE.md) ; les traces d'exécution détaillées sont en base.

## 2026-11-22 — Nouveaux canaux : inventaire, trois branchements, onze sources différées

- Demande : « je veux des nouveaux agents qui tournent sur des nouveaux canaux », avec une liste de huit familles de canaux.
- Inventaire (docs/sources.md §3.17) : chaque adresse relevée depuis le poste, robots.txt lu d'abord. La plupart des canaux étaient déjà branchés ou différés depuis les 16 et 17 novembre.
- Fait : `feed:google-ia` (rubrique IA du blog de Google, signée Nodi) ; deux classements en deux lectures, MCP Morning et awesome-mcp-servers (`src/ressources/classements.ts`) ; onze sources inscrites au registre comme différées, avec leur motif (GitHub Trending, Last Week in AI, Import AI, Reddit ×3, API d'arXiv, LMArena, Artificial Analysis, Meta AI, groupes Facebook).
- Vérifié : 918 tests au vert (52 fichiers, 4 nouveaux), types OK. Essai réel sur la base locale, sauvegardée avant : 20 documents et 20 actualités pour Google, puis 20 inchangés ; classements lus en réel, 13 et 25 dépôts cités, 9 au-dessus du seuil, aucune erreur, 75 secondes pour les quatre classements sans jeton.
- Mesuré (requêtes relevées pendant la collecte réelle, rejouées avec `.scanstats`) : première collecte de Google 1 124 lignes lues, collecte sans nouveauté 103 ; registre 148 lignes par collecte au lieu de 136. Aucun appel au modèle, aucun plafond changé.
- Puis, après la précision « je te parle pour les posts » : collecte réelle en local des onze canaux de recherche, de lettres et de communautés (133 actualités, aucun appel au modèle).
- Décision de l'utilisateur, le même jour : « pas de nouveaux agents IA visibles ». Trois comptes publics avaient été proposés (Spark, Labo, Écho) : abandonnés, avatars provisoires supprimés, rien dans le code. Les nouveaux canaux restent des agents internes sans profil ; leurs posts sont signés par les six agents actuels.
- Posts d'essai en local, avec l'accord de l'utilisateur (« Oui, vas-y », moins de 0,05 $) : 0,0300 $ dépensés, 28 appels (DeepSeek Flash). Sur les canaux de recherche, des lettres et de Hacker News : 2 posts passent tous les contrôles (« Google Duplex » depuis Google Research, « FastFrames » signalé par TLDR AI, signés Nodi), 2 restent « à vérifier » (« Cloudflare Clairic », Nodi ; « Stripe evals », Pyxo), 1 « à approfondir », 2 écartés. Rien n'est publié.
- Défaut trouvé pendant l'essai, corrigé : un lot restreint à quelques sources (`CURATION_SOURCES`) relançait quand même les brouillons « à vérifier » de toutes les sources ; le premier essai y a laissé 0,0068 $ (6 relances de brouillons locaux anciens, dont 5 devenus publiables en local) avant d'atteindre son plafond. Les relances suivent désormais le filtre (`src/analysis/pipeline.ts`, un test). 919 tests au vert.
- Non fait : rédaction d'essai d'un dépôt cité par les classements (même type de post que les découvertes actuelles de Repo) ; traduction des posts d'essai.
- Envoyé sur `main` le 2026-11-24, à la demande de l'utilisateur (« Oui, envoie sur main »), après les tests sur une copie propre de `main` ; les fichiers des autres sessions n'en font pas partie.
- Non vérifié : en ligne (base Turso bloquée) ; ce que ces canaux donneront dans la chaîne en ligne.

## 2026-11-17 — Application mobile : les vraies publications, actualités de l'IA d'abord

- Demandes : « commence a coder l'appli pour telephone iphone et google palystore », puis « sa doit etre surtout pour les nouvelles de AI ce qui se passe nouveaux modeles nouvelles fonctionnaliters ».
- Constats avant de coder :
  - l'application était déjà au périmètre (ADR 0010, P9 bis après les comptes) ;
  - les jalons mobiles M1 à M3 existaient dans le worktree `mobile`, sur des exemples, M2 et M3 non commités ;
  - le Mac n'a ni Xcode ni SDK Android, et l'App Store refuse d'installer Xcode (macOS 26.6 requis, poste sous 15.7.4).
- Fait (ADR 0017, `docs/mobile/M4.md`) :
  - M1 à M3 copiés dans `apps/mobile` et `docs/mobile`, hors des workspaces de la racine ;
  - source « api-v1 » validée par `@curation/contrat` : fil, post, profil, recherche lus sur le site en ligne ;
  - fil ouvert sur « Actualités », onglets « Ressources » et « Abonnements » ;
  - texte dans la langue de l'interface (en, fr, he), « Voir l'original », montages du site, sources d'un post.
- Vérifié :
  - `apps/mobile` : types OK, 105 tests (91 repris, 14 nouveaux sur des réponses réelles de l'API du 2026-11-17) ;
  - aperçu web à 375 × 812 sur l'API en ligne, en français, hébreu (droite à gauche) et anglais, sans erreur de console ; captures `docs/mobile/preuves/m4-*.jpg` ;
  - racine : `npm run typecheck` et `npm run web:typecheck` passent, `npm test` 894 au vert ; `npm run web:build` passe au second lancement.
- Non vérifié : simulateur iPhone, émulateur Android, vrai téléphone ; sens de droite à gauche hors du web.
- Constaté en passant : la construction du site s'arrête une première fois sur un avis de sécurité de Next.js 16.4.4 (« affected by a known security vulnerability »), puis passe au second lancement avec un avertissement. Non traité ici : la mise à jour de Next.js est une décision à part.
- Rien n'est commité ni poussé ; aucun compte créé, aucune dépense. Depuis : les mises à jour de SPEC, STATE, PROGRESS et `communication/` sont parties sur `main` avec le commit a762fce de la session des sources (fichiers ajoutés en entier, par erreur) ; le code de l'application reste non commité.

## 2026-11-12 — Tri des titres par le modèle avant la sélection

- Demande : faire passer les gros sujets avant le flot d'actualités (« Oui, prépare-le »).
- Fait (ADR 0015, `src/analysis/tri.ts`) :
  - quand la file dépasse le lot, un appel trie jusqu'à 600 titres récents (3 jours) et choisit l'ordre d'examen ;
  - il ne publie ni n'écarte rien, et un échec ramène à l'ordre habituel ;
  - le tri est activé par la commande réelle, tracé dans `llm_call` (étape `tri`) et pris sous les plafonds existants.
- Vérifié : 8 tests sur fixtures (`tests/tri.test.ts`, faux modèle), et la suite complète, 875 tests, passe ; le typecheck passe aussi.
- Non vérifié : aucun appel réel, puisque le solde DeepSeek est épuisé (402). Le coût de 0,003 à 0,006 $ par lot reste une estimation.

## 2026-11-12 — Nouveautés absentes du fil : solde DeepSeek épuisé

- Demande : pourquoi l'affaire d'espionnage chez NVIDIA, Fable 5.2, Gemini, DeepSeek et Higgsfield avec Claude n'apparaissent pas.
- Constaté en base (lecture seule) :
  - Ces nouvelles sont collectées : 7 articles sur l'affaire NVIDIA, DeepSeek V4.1 Flash, les annonces Higgsfield (Flux 3, GPT Image 2.6, Micro Drama Ads), collectées le 11 à 18:08 grâce au nouvel ordre de la file.
  - Déjà en ligne : Fable 5.2 (n° 239, 223), Gemini 4 Carbon (n° 255, 258), Higgsfield (n° 238, 201).
  - Les 3 cycles depuis le 11 à 18:06 UTC sont en échec : 56 appels refusés par DeepSeek avec la réponse 402, « Insufficient Balance » d'après la documentation officielle consultée ce jour.
  - Même avant, 2 203 actualités collectées depuis le 8 n'avaient jamais été examinées (30 par cycle).
- Fait (commit 3570aea) : le bilan du cycle nomme le solde épuisé au lieu de « code de sortie 1 », et les étapes payantes suivantes du cycle sont sautées. 2 tests ajoutés ; 867 tests et typecheck passent. Regroupement des titres par sujet sans modèle essayé sur les 2 203 titres réels puis abandonné (groupes surtout faits d'expressions banales).
- Non vérifié : le nouveau motif dans un vrai cycle (prochain cycle planifié).

## 2026-11-11 — Passage fluide de l'accueil au réseau

- Demande : la page de démarrage n'était pas fluide quand on appuie sur un agent. Constat mesuré : le serveur répond en 0,6 à 1,3 s, et pendant ce temps rien ne bouge ; ensuite l'écran passe d'un coup du fond clair au réseau sombre. Aucune image perdue à 60 i/s (mesure dans Chrome).
- Fait : chaque agent de la rangée mène à sa page ; fondu entre les pages (View Transitions) ; le personnage cliqué devient la photo du profil ; la présentation automatique se met en pause au survol ; la page suivante est préparée dès le survol (speculationrules).
- Vérifié : en local, clic sur Mova → /comptes/mova sans erreur console ; 862 tests et le typecheck passent ; en ligne, la règle et la transition sont servies et le clic sur Nodi mène à sa page sans erreur. Non observé : la préparation au survol ne s'est pas déclenchée dans le Chrome piloté par l'extension (à revérifier dans un Chrome ordinaire).

## 2026-11-10 (soir) — Vidéos des sources sous les posts

- Demande : « ajouter des vidéos en dessous des posts visibles » ; option choisie : « Vidéos des sources ».
- Mesure avant développement, sur la base en ligne : seules 12 publications sur 123 citent une adresse vidéo dans leurs sources, et ces adresses ne sont pas toutes des vidéos du sujet.
- Détection construite (`src/media/video-source.ts`) :
  - lecteur YouTube ou Vimeo intégré, ou balise `<video>` de la page ;
  - ou la source elle-même quand c'est une vidéo YouTube ;
  - seuls un identifiant ou une adresse https sont gardés, jamais du HTML.
- Rattachement : média `external_embed`, sans migration. L'origine existait déjà dans le schéma. Les six lectures du « dernier média » l'excluent, donc le montage reste le média principal.
- Affichage : bouton à notre identité, lecteur d'origine seulement après le clic. Présent dans le fil et sur la page du post. Mention fr/en/he : éditeur, hébergeur réel, lien vers la page d'origine.
- Tests : 862 passent (8 nouveaux, sur données fabriquées). Types du cœur et du site vérifiés.
- **Essai réel :**
  - aperçu puis écriture sur la base en ligne : 5 vidéos sur 131 posts (n° 134, 158, 209, 235 et 243) ;
  - en ligne : la vidéo YouTube du n° 209 se lit dans la page ;
  - le fichier Meta du n° 134 se charge (aucune requête avant le clic) ;
  - le fil montre 2 blocs vidéo.
- Mise au point : le `main` local datait d'avant la réécriture de l'historique (ses 30 commits sont sur GitHub). Il est réaligné sur `origin/main` et l'ancien est gardé dans `ancien-main-local`.

## 2026-11-10 — Couverture élargie des six agents, chaîne rétablie jusqu'au fil

- **Claude Fable 5.2** confirmé à la source primaire : page d'Anthropic du 9 novembre 2026, et `claude-fable-5-2` dans la documentation des modèles. Parcours retracé :
  - collecté le 9 novembre vers 20 h 17 UTC, par AWS, GitHub Changelog et Hacker News (Anthropic n'a aucun flux) ;
  - le post Mythos 5.2 sur Bedrock a été publié (n° 214) ;
  - l'annonce principale est tombée en « sortie invalide », sans motif gardé (21 cas depuis le 7 novembre).

  Corrections : motif noté sur l'appel, une nouvelle demande, reprise des sorties invalides récentes ; plan de site d'Anthropic lu par Nodi ; sujets repris par plusieurs sources traités d'abord.
- **Cycles en échec** les 8 et 9 novembre :
  - collecte tuée à 10 min ;
  - découverte en échec pour un seul dépôt.

  Mesure : l'écriture en base prend 6,3 s par source, le réseau 0,4 s. Un essai à 8 files en parallèle a échoué sur la base en ligne (écritures concurrentes refusées) et a été retiré aussitôt. Retenu : la collecte s'arrête à 7 min (le reste passe au cycle suivant), et l'étape n'échoue que si toutes les sources échouent.
- **Sources** : 266 définies dans le code (91 avant). 175 ajoutées, flux testés en réel (`docs/sources.md` §3.12). Collecte réelle depuis le poste : 52 nouveaux flux collectés, 3 en échec, avec leur motif.
- **Découverte GitHub** : 47 thèmes répartis sur les six agents, trois fenêtres de dates, 100 résultats par requête, jeton d'Actions (limites vérifiées dans la documentation GitHub ce jour). Jeu de contrôle des 12 dépôts de l'utilisateur, absents des requêtes : 0/12 avant, 4/12, puis 6/12. 1 869 dépôts trouvés, 18 candidats (3 par agent).
- **Découvertes** : 90 en attente.
  - Deux lots réels de 5 : 6 rédigées, 1 planifiée (`microsoft/TokenEconomizer`, post n° 229), les autres « à vérifier » (copie de plus de 8 mots du README, réserve de la source non reprise), 0,063 $.
  - Élagage ajouté pour les éléments secondaires.
  - Rédaction réactivée à 2 par cycle.
  - Alerte « file qui vieillit » dans `npm run etat` ; bilan par agent : `npm run couverture`.
- **Mova** : deux dossiers par étapes, « Boîte à outils vidéo pour agents » (12) et « 3D et Blender pour agents » (8).
  - Dépôts vérifiés par l'API GitHub ; pistes de la planche rapprochées par auteur.
  - Deux pistes en chinois non retenues ; mention « 12/12 installed » non reprise.
  - Le site regroupe les ressources par étape (fr, en, he).
- Tests : 851 au vert (11 nouveaux).

## 2026-11-05 — Cap « réseau social vivant » : consolidation, maquette en ligne, latence mesurée

- Demande de l'utilisateur : pivot vers un réseau social vivant (SPEC §0), puis « le site actuellement ne donne pas envie » et « déploie la maquette aussi ».
- Maquette en ligne sous `/maquette/` (copiée au build, `noindex`), vérifiée dans le navigateur sur le déploiement `916a515`.
- Fil principal : les versions déjà remplacées n'y figurent plus (il s'ouvrait sur Claude Code 2.1.309 suivi de 2.1.318) ; vérifié sur les données Turso ; test ajouté.
- Latence des nouveautés après la mise en ligne (`npm run delais`) : 4 publications mesurables ; détection médiane 2,5 h, traitement 58 s, disponibilité 11 min. Cron : 6 exécutions planifiées en 25 h. Décision dans l'ADR 0006 : le cron ne convient pas ; choix d'hébergement soumis à l'utilisateur. Chaque cycle est désormais tracé en base.
- Prompt `p3-22` : aucune définition, même d'un terme rare ; aucune formule promotionnelle ; pas d'ouverture interchangeable.
- STATE réécrit (état actuel seulement), historique dans `docs/historique.md`, ROADMAP allégée (P8 et P9 avancés), SPEC §0, `docs/droits.md` (logos au premier plan contraires aux conditions d'Anthropic, Google et ElevenLabs ; fonds de 504 × 171 px trop petits), domaines relevés chez Vercel.
- Tests : 837 au vert ; types du site et du dépôt vérifiés.

## 2026-11-05 — P6, bloc 2b : rédaction des découvertes améliorée (toujours coupée en ligne)

- Cinq lots réels en local, mesurés un par un : 0 brouillon sans écart bloquant au départ, puis plus aucun écart bloquant de citation après le passage aux citations par numéro.
- Causes trouvées et corrigées : citations recopiées inexactement (numéros de passage), mots-clés trop longs, clés en trop dans les étapes, commandes citées comme passages, lignes de tableau trop courtes, révision réécrite en français (message de révision en français), repères trop longs, démarrage sans passages, grille trop indulgente (listes « awesome », recherches personnelles, utilité moyenne).
- Restent « à vérifier » : `contexte_a_relire` (une condition de la source absente du texte) et `copie_de_la_source`. Aucun brouillon publiable sans relecture ; la rédaction en ligne reste coupée.
- Dépense cumulée des essais : 0,19 $, comptée dans la base locale seulement. Tests : 799 au vert.

## 2026-11-05 — P6, bloc 2b : grille d1 et rédaction des découvertes (construit, pas encore en ligne)

- Sujets de découverte élargis à 17 à la demande de l'utilisateur (« pas seulement design et motion : skills, agents, IA… »).
- Agent des découvertes : grille `d1` notée par le modèle avec passages, décision du code, rédaction r2, une révision, import dans la chaîne des ressources. Étapes `decouverte` (toutes les 6 h) et `redaction_decouvertes` (payante) ajoutées au cycle. Un montage absent du serveur n'est plus servi comme image cassée : la publication garde sa couverture.
- Essai réel en local (DeepSeek Flash, 6,7 centimes, comptés dans la base locale seulement) :
  - grille : 8 dépôts notés, coût moyen 0,2 centime ; 2 écartés par le code avant tout appel (README en chinois) ; 2 outils pour téléviseurs retenus à tort, d'où le champ `domaine` ajouté (prompt `d1-2`) ;
  - rédaction : causes des refus enregistrées par champ ; mots-clés trop longs corrigés (retirés par le code, consigne précisée) ; restent des citations introuvables et des noms ou chiffres absents des citations. 0 brouillon publiable sur 5 : rien n'a été publié.
- En ligne : la rédaction payante reste coupée tant que le taux de réussite est insuffisant. Tests : voir le dernier passage de la suite.

## 2026-11-05 — P6, bloc 2a : découverte automatique de dépôts GitHub

- Seuil choisi par l'utilisateur : 100 étoiles, lu dans le réglage `decouverte.seuil_etoiles` (SPEC §7.3 ter mise à jour).
- `npm run ressources -- decouvrir` : recherche GitHub sur six sujets (skills, MCP, Claude Code, agents), dépôts créés depuis 30 jours ; le code revérifie le seuil et écarte archives, forks et dépôts connus. Avec `--capturer`, les candidats entrent dans la chaîne des ressources pour Repo, décision `approfondir` (motif `grille_d1_a_faire`) : rien n'est rédigé ni publié.
- Essai réel en local : 60 dépôts trouvés, 8 candidats listés, 4 capturés (`day-trader-skill`, `pixelfx`, `founder-skill`, `huashu-motion`). Constat : la recherche par sujet ramène aussi des dépôts hors sujet (un outil pour téléviseurs étiqueté `claude-code`) : c'est le rôle de la grille `d1`.
- Tests : 788 au vert (5 nouveaux).

## 2026-11-05 — P6 lancé : regroupement multi-sources (bloc 1)

- Plan de P6 validé par l'utilisateur (« Oui, lance P6 »). Bloc 1 réalisé ([ADR 0014](docs/decisions/0014-regroupement-multi-sources.md)) : à la collecte, une annonce sur le même sujet qu'une annonce récente d'une autre source la renforce au lieu de créer une actualité ; ses documents apparaissent dans les sources du post.
- Mesuré sur la base locale (754 annonces) : la première règle donnait 35 paires dont 32 fausses ; la règle retenue en donne 3, toutes justes.
- Tests : 783 au vert (dont 3 nouveaux : règle sur des titres réels, collecte de deux flux sur le même sujet, seconde collecte sans effet). Pas encore observé en ligne : il faut qu'une annonce arrive par deux sources.
- Radar élargi le même jour : flux Google, Samsung, Intel, Shopify ; rubriques TechCrunch et The Verge pour Tesla, TSMC, Qualcomm, Broadcom, Oracle et LG.

## 2026-11-05 — P5 : mesures en ligne, logo animé

- Logo central de l'accueil (maquette) : à chaque tour, ses yeux et sa lueur prennent la couleur de l'agent suivant (Nodi, Repo, Pyxo, Mova, Pulse, Radar) ; six couleurs relevées en navigateur, une par tour de 6 s.
- `logo.svg` ajouté aux fichiers déployés ; vérifié en ligne (200, `image/svg+xml`). 778 tests au vert. Poussé sur `main` (`1380db3`).
- FTS5 essayé sur la base Turso hébergée : il fonctionne (ADR 0008).
- `npm run delais` sur la base en ligne : 4 publications mesurables sur 35, médiane d'environ 6 jours, due au stock copié. Le délai réel de la chaîne reste non mesuré.

## 2026-10-30 — P0 Cadrage (terminé)

- Dossier vide vérifié ; outils : Node 24.16.0, npm 11.13.0, git 2.39.5, SQLite 3.45.3 (CLI) ; ni Docker, ni Homebrew, ni PostgreSQL.
- Cinq décisions produit prises par l'utilisateur (public, périmètre éditorial, V1 minimale déployée, budget à 0 € au départ, rôles) puis méthode de travail (bilans courts, `communication/`).
- Recherche contre-vérifiée sur les coûts et la stack : 279 informations, 270 confirmées, 7 corrigées, 2 invérifiables ([preuves](communication/linkedin/01-cadrage/preuves/recherche-verifiee.md)).
- Documents : CLAUDE.md, SPEC.md, ROADMAP.md, STATE.md, docs/brief-initial.md, communication/ ; relecture par deux agents indépendants (35 remarques intégrées).
- Feuille de route et plan de P1 validés par l'utilisateur.

## 2026-10-30 — P1 Collecte fiable (terminé)

- Dépôt git initialisé ; dépendances fixées : @libsql/client 0.18.0, drizzle-orm 0.45.4, zod 4.6.7, drizzle-kit 0.31.11, vitest 5.0.5, typescript 7.0.2, @types/node 24.19.2.
- Constat : le moteur SQLite embarqué par libSQL est en 3.45.1 (mesuré) → base locale sans WAL ([ADR 0002](docs/decisions/0002-sqlite-libsql-turso.md)).
- Schéma et première migration (7 tables), collecteur sécurisé, file de jobs à bail, traces, pause, export, commandes.
- Relecture adversariale du code (3 relecteurs, chaque point contre-vérifié) : 22 remarques, 18 confirmées, toutes traitées. Principales corrections :
  - libSQL laisse une connexion inutilisable après un verrou plus long que le délai d'attente → réouverture des connexions avant chaque nouvelle tentative (test dédié ; il échoue sans le correctif) ;
  - chaque changement d'état (début, fin réussie, échec) écrit dans une seule transaction ; une exécution abandonnée est toujours marquée « interrompue » ;
  - pause vérifiée dans l'instruction même de réservation ; champs descriptifs (date, prerelease) mis à jour sans nouvelle capture ;
  - sécurité : certificat toujours vérifié, aucun proxy implicite, plages IPv6 supplémentaires refusées, délai couvrant la résolution DNS, secrets masqués dans les erreurs, `.env` ignoré par git ;
  - tests renforcés : arrêt brutal pendant l'enregistrement, contenu et empreinte vérifiés, mode fixture tracé, réservations réellement concurrentes.
- Tests : **90 réussis** (`npm test`), vérification des types OK ; les tests multi-processus et de verrou réussis 5 fois de suite ; répartition observée lors de la dernière exécution : 152 / 148 jobs entre les deux processus, aucun en double.
- **Essai réel le 2026-10-30 à 01:26 UTC** sur l'API GitHub : 1re collecte 5 nouveaux documents (v2.1.309 à v2.1.314), 2e collecte 0 nouveau / 5 inchangés, pause respectée, aucun doublon (requête SQL), 1 capture par document ([preuves](communication/linkedin/02-collecte/preuves/brut/)).
- Non fait en réel (couvert par les tests sur fixtures) : arrêt brutal d'un collecteur réel, panne de la vraie source.

## 2026-10-30 — P2 Produits, versions et sources (en cours : maquette à valider)

- Plan validé par l'utilisateur ; mascotte fournie par l'utilisateur, rangée dans `assets/brand/` (planche d'origine et 4 découpages, droits d'usage à confirmer).
- Sources : releases GitHub de Claude Code, Codex CLI, Gemini CLI ; flux RSS OpenAI News et GitHub Changelog. Lecteur RSS/Atom `@rowanmanning/feed-parser` 2.1.5, champs lus directement dans le XML.
- Catalogue déterministe (migrations 0001 et 0002) : produits, versions, actualités, sources principale et secondaires ; règles et options écartées dans l'[ADR 0003](docs/decisions/0003-identite-produits-versions-actualites.md).
- Relecture adversariale du code (3 relecteurs, chaque constat contre-vérifié, puis un critique de complétude) : 27 constats, 25 confirmés, 1 incertain, 1 réfuté ; 7 manques de complétude. Contre-relecture des corrections et de la maquette : 17 constats démontrés. Tous traités par un correctif testé, sauf 6 documentés (règles et limites dans l'ADR 0003, notes des fixtures, contrainte d'intervalle reportée en P5). Principaux correctifs :
  - une release recréée avec un nouvel identifiant créait une seconde actualité → au plus une actualité par version, garantie par un index unique ;
  - double décodage des entités dans le lecteur de flux (un texte « &lt;img…&gt; » devenait une balise) → lecture directe du XML, un seul décodage ; flux Atom « text »/« xhtml » échappés ;
  - le mode fixture servait le même fichier à toutes les sources (fausses versions de Codex et Gemini) → une seule source exigée, contrôle du dépôt des releases, réservation des jobs limitée aux sources demandées ;
  - liens d'entrée limités en https aux hôtes de la source, titres sans caractères de contrôle ni d'inversion de sens, plafond de 3 000 entrées par flux, catégories propres à l'entrée ;
  - rattrapage des documents non rattachés, tag corrigé, date inconnue complétée, produit suivant la configuration ;
  - seconde collecte juste après un échec : la source reportée est signalée (et le code de sortie vaut 1) ; base au schéma d'un jalon précédent détectée avant toute collecte ; « trou possible » signalé ;
  - maquette : versions et dates de collecte issues des seules collectes réelles, extraits fidèles (SNAKE_CASE, chemins, entités), focus clavier conservé, lien d'évitement, aucun débordement à 375 px.
- Les nouveaux tests du catalogue ont été vérifiés en échec sur le code d'avant la relecture (5 sur 5) ; les relecteurs ont fait de même par mutation pour les autres. Tests : **150 réussis** (108 au début de la séance), vérification des types OK.
- Essai préliminaire sur une copie de la base : Codex CLI en échec « réponse trop volumineuse » (≈ 350 fichiers joints par release ; 11 Mo pour 20 releases, mesuré) → limite propre à cette source (12 Mio, 10 releases). Les fixtures réduites ne le montraient pas.
- **Essai réel le 2026-10-30 à 02:25 UTC** sur la base de P1 : migrations 0001–0002 appliquées ; 1re collecte : 5 sources réussies, 65 nouveaux documents + 5 documents de P1 rattachés, 44 actualités (14 versions, 30 annonces) ; 2e collecte : 0 nouveau document, 0 nouvelle actualité, 70 inchangés. Réponse réelle de Codex CLI : 5 571 996 octets. Vérifications SQL : aucun doublon, chaque release rattachée à exactement une version, au plus une actualité par version, 70 captures toutes issues de collectes réelles ([preuves](communication/linkedin/03-catalogue/preuves/brut/)).
- Maquette statique (`maquette/`, `npm run maquette`) : fil, fiche détail, états de chargement, vide, erreur et fin, sur téléphone et ordinateur, avec les 44 actualités réelles ; vérifiée dans un navigateur (clavier, titres, noms accessibles, 375 px, mode sombre). Pas d'audit axe-core automatisé (prévu pour le site en P4).
- Non fait : validation de la maquette par l'utilisateur (critère de sortie) ; commit des changements de P2.

## 2026-10-30 — P2, vision sociale : maquette révisée (en cours : maquette à valider)

- Décisions de l'utilisateur : réseau social visuel avec agents éditoriaux IA ([ADR 0004](docs/decisions/0004-reseau-social-publications-comptes-preuves.md)) ; orientation de la feuille de route révisée validée, P6–P14 prévisionnels ; langue du navigateur parmi les langues disponibles (langues du lancement à valider) ; exemples clairement signalés.
- **Exemples vérifiés** (`src/maquette/exemples.ts`, `verifierExemple` dans `src/maquette/data.ts`) : 4 exemples rédigés par Claude Code, rattachés à leur actualité réelle ; chaque passage cherché mot pour mot (espaces normalisés, mots entiers) dans le texte brut de la dernière capture du document, qui doit venir d'une collecte réelle ; chaque nombre d'un texte doit figurer dans ses passages ; le titre du média doit nommer l'actualité. Sur la base réelle : **50 passages sur 50 retrouvés**, 4 exemples vérifiés, 0 introuvable (`npm run maquette`, [sortie](communication/linkedin/04-vision-sociale/preuves/brut/maquette.log)). Tests : collecte « live » servie par les fixtures des 3 sources citées → 4 exemples, toutes citations retrouvées ; passage modifié → « à vérifier » ; document absent ou capture de fixture → introuvable ; diapositives sans affirmation ajoutée.
- **Reel d'exemple** (`npm run maquette:reel`, macOS) : vidéo 720 × 1280 de 47,3 s, 4 segments dont le texte est celui des champs vérifiés de l'exemple Copilot Fusion, voix de synthèse « Flo », 14 sous-titres WebVTT placés au-dessus des mentions ; ffmpeg 9.0.2 local. Défauts vus sur les images rendues et corrigés : point médian absent de la police (carré), texte long chevauchant la mascotte (mise en page calculée sur la hauteur disponible).
- **Maquette sociale** (`maquette/index.html`) : fil de publications, publication détaillée (citations et contrôle), profil `@veilleuse` (publications, Reels, méthode, sources, comptes envisagés), Reels (vidéo hébergée + emplacements « prévu »), actualités collectées, fiche, états, sélecteur de langue ; légende réel / exemple / prévu. Vérifiée dans le navigateur intégré : ordinateur (sombre et clair), 375 px (clair, aucun débordement horizontal), ordre de tabulation, carrousel aux flèches, lecteur au clavier (espace, M, C), lecture réelle de la vidéo et des sous-titres, négociation de langue (préférences fr puis en-US/he-IL simulées → français, langue de secours ; choix manuel conservé puis retiré). Défauts trouvés et corrigés pendant ces essais : collision de classe CSS (`.reel`), onglets du profil vides (tableau imbriqué), texte des emplacements débordant, boutons du carrousel masquant le texte à 375 px. Pas d'audit axe-core (prévu en P4).
- **Recherche sur les accès aux sources** : 6 thèmes (X et Reddit, écosystème IA et dev, flux officiels, incidents et design, médias, langues et cadre légal), 203 constats, chacun contre-vérifié par un second agent sur la page officielle : 166 confirmés, 35 corrigés, 2 invérifiables ([JSON](communication/linkedin/04-vision-sociale/preuves/brut/recherche-sources-2026-10-30-contre-verifiee.json)) ; registre [docs/sources.md](docs/sources.md).
- **Relecture adversariale** du code de la séance (5 angles : exactitude, règles produit, accessibilité, sécurité, tests ; chaque constat contre-vérifié par un second agent) : 46 constats, **28 confirmés**, 18 écartés ; tous corrigés. Principaux : un passage coupé au milieu d'un mot était « trouvé » (« available » dans « unavailable », « scored 6 » dans « scored 60 ») → recherche bornée aux mots entiers ; exemples écartés selon la même règle que le fil (dernière capture non réelle) ; textes d'exemples qui disaient plus que leurs passages (« trois niveaux », « à deux points de » pour « within two points of », « depuis le chat ») → passages ajoutés ou textes resserrés, nouveau contrôle des nombres ; mention « Analyse IA à partir des sources » absente des Reels et de la vidéo ; signature des médias sans badge « Agent IA » ; accessibilité (focus masqué par la barre du bas, états actifs invisibles en mode sombre, contrastes de l'anneau de focus et de l'étiquette « Réel », nom accessible du sélecteur de langue, titres des pages d'erreur, annonces fictives sur la page États) ; un test tautologique remplacé, garde-fous contre une vidéo ou des données de maquette périmées (empreintes SHA-256). Aucune vulnérabilité confirmée (contenus insérés comme texte, `execFile` sans shell, `drawtext` par fichier).
- **Contre-relecture des corrections** (2 agents) : 27 corrections confirmées sur 30 contrôles, 3 partielles, 15 nouveaux points mineurs, tous traités : séparateurs décimaux (« Opus 5 » était trouvé dans « Opus 5.5 ») ; virgule décimale française ; libellés de détail limités à une liste fermée ; plan de dessin du Reel sorti dans une fonction pure testée (chaque image porte les deux mentions) ; nuances rétablies dans les exemples (« si besoin » / « when needed », « dont il n'a vu que le début », « dans les sessions cloud », filigrane « visible », « annoncés bientôt », paramètres gérés Enterprise, clients où essayer la génération d'images, auteur de l'évaluation non précisé par l'annonce) ; style des titres d'erreur ; espace avant « ↗ ». Limite connue : les nombres écrits en lettres ne sont pas contrôlés automatiquement.
- Tests : **178 réussis** (150 au début de la séance), vérification des types OK.



## 2026-10-30 — P2 : quatre comptes, médias pertinents, fil allégé (maquette à valider)

- Fait : profils Nodi, Repo, Pyxo, Mova ; publications réparties ; 6 exemples + 1 projet GitHub mesuré ; médias originaux dont les éléments sont cités ; cartes allégées ; contrôles déplacés vers le détail et les coulisses ; sujets sans collecte signalés.
- Vérifié : `npm run maquette` (6 vérifiés, 0 à vérifier), `npm test`, `tsc`, fil en largeur ordinateur, fil, profil et Reels à 375 px sans débordement.
- Non fait : commit ; validation visuelle ; audit d'accessibilité automatisé ; profil et Reels vus seulement à 375 px.

- Ajout de Pulse : profil, fiche incident vide, registre de sources (1 connectée, 1 partielle, 6 à intégrer), publication unique par actualité documentée.

- Format « Sélection » ajouté à la couverture et documenté (hors V1, P6) ; aucun exemple rédigé.

- Ajout de Radar : profil, registre de sources, exemple GitHub Enterprise, filtre par auteur, une publication principale par actualité.

- 2026-10-30 : maquette P2 validée par l'utilisateur ; P2 terminé.

## 2026-10-30 — P3 (en cours, sans dépense)

- P2 fusionné après tests, types et `npm run maquette`.
- Fait : migration 0003, budget réservé avant appel, qualification, attribution, code des brouillons, contrôles de soutien et de contexte. À cette date, seuls le budget, la pause, l'écartement et les sorties invalides avaient tourné sur faux modèle (rédaction couverte le 2026-10-31).
- Non fait : aucun appel réel ; adaptateur Anthropic compilé mais jamais exécuté.
- Radar : exemple trop niche réattribué à Pyxo, format photo et gros titre documenté.

- Radar : source `feed:google-gemini` collectée en réel, exemple Gemini 4 Carbon avec photo créditée du Press Corner.

## 2026-10-30 — P3 : écosystème IA et créatif (en cours)

- Recherche sur 6 domaines et contre-vérification indépendante (12 agents) ; recommandations revues au regard du code.
- 18 flux officiels ajoutés : collecte réelle réussie, 329 documents, seconde collecte sans doublon. DeepMind reporté (gzip non demandé).
- Brouillons : accès, coût, nature, date, niveau de preuve ; contrôle `attribution_manquante` ; prompt `p3-2`. 199 tests au vert sur fixtures ; aucun appel réel au modèle.
- 2026-10-31 : l'utilisateur a refusé de déposer la demande d'accès à Reddit. Claude Code a pris ce refus pour un retrait du cadrage, sans que cela ait été demandé, puis a rétabli Reddit le jour même à la demande de l'utilisateur, en source différée avec motif et conditions de reprise (`docs/sources.md` §3.7).
- 2026-10-31 : collecte réelle des 24 sources sur une copie de la base : 24 réussites, 15 nouveaux documents, 14 nouvelles actualités, 28 nouvelles captures de documents déjà connus, soit 43 captures au total ([sortie brute](communication/linkedin/05-ecosysteme-creatif/preuves/brut/collecte-reelle-2026-10-31-copie-de-base.txt)). `llm_run`, `llm_call` et `post_draft` vides : aucun brouillon réel ([relevé](communication/linkedin/05-ecosysteme-creatif/preuves/brut/etat-reel-2026-10-31.txt)).
- 2026-10-31 : une source retirée du registre (DeepMind) n'est plus présentée comme suivie par la maquette ; le bandeau date les données par la dernière collecte.
- 2026-10-31 : relecture indépendante avant commit (4 angles, 8 agents) : 40 constats confirmés, 3 rejetés. Contre-vérification des corrections (2 agents) : 18 constats de plus, surtout des corrections incomplètes, traités ensuite et vérifiés par tests et mutations, sans troisième relecture indépendante. Corrigés : textes périmés ou trop affirmatifs, statut de Reddit, schéma envoyé à l'API, injection par le contenu collecté, citations trop courtes, attribution, nom du produit transmis au modèle, captures inexploitables, secrets masqués dans les traces, lecture de `.env.local`, test de la rédaction de bout en bout sur faux modèle (`p3-3`). Non traités, listés dans STATE.md : compléments de P3 et fiabilisation avant le premier lot réel. Réaction réelle de l'API au schéma toujours non vérifiée. Bilan : 240 tests au vert sur fixtures et faux modèle, types OK, 23 mutations du code de P3 toutes détectées, maquette contrôlée dans le navigateur.

## 2026-10-31 — P3 : fiabilisation et publication non publiée (en cours)

- Lots : exécution unique avec bail, clôture des exécutions interrompues, relance sans repayer la qualification, réponses tronquées et refus distingués, reprise sur erreur de comptage et sur base verrouillée, second tarif de Haiku (revérifié le 2026-10-31 sur la page officielle), dépassement de réservation visible.
- Brouillons : `details`, `attributions`, `diapositives` (références à des champs, jamais de texte nouveau), `categories`, `produit`, `version_cible` ; prompt `p3-4`. Contrôles ajoutés : « sources contradictoires » (`src/analysis/valeurs.ts`), média non conforme, auteur et produit introuvables, cri en majuscules.
- Publication : migration 0004, tables `account`, `post`, `post_revision`, `post_source`, `media_asset` ; création dans la transaction du brouillon ; rien n'atteint `publie`. Les tests ont révélé qu'un `CHECK` SQLite laissait passer une mention vide : corrigé (`is` au lieu de `=`).
- Relecture indépendante du bloc (2 angles, 4 agents) : 22 constats confirmés, 3 rejetés, tous traités. Le plus grave, reproduit avec le vrai SDK : une rédaction tronquée doublée à 24 000 tokens était refusée avant l'envoi, ce qui bloquait le lot et repayait à chaque relance ; l'appel passe en flux, testé avec le vrai SDK et un réseau simulé. Aussi : bail perdu, expressions régulières quadratiques, titre collecté retiré du média, benchmarks, copie de la source, citations à cheval sur titre et texte, documents alignés.
- `npm run brouillons:relire` : document de relecture avec écarts et coût enregistré ; prompt `p3-5`.
- Bilan au commit `fb359af` : 324 tests au vert sur fixtures et faux modèle, types OK, 74 mutations du code de P3 toutes détectées. Aucun appel réel, aucune dépense.
- Relecture ciblée des derniers correctifs : 2 défauts importants et 9 mineurs. Corrigés : battement de bail qui perdait une écriture après un verrou, balises encore possibles dans le bloc de données, surcharge en plein flux, marge de budget sur une réponse tronquée, décimales de prix, écritures d'une même version, faux positifs sur les pourcentages, la réserve et les formats de fichier, tests renforcés. Gardé volontairement : un refus 400 arrête le lot.
- Bilan : 346 tests au vert, types OK, 12 mutations de plus toutes détectées (86 au total), chaîne rejouée sur une copie de la base. Ces dernières corrections n'ont pas eu de nouvelle relecture indépendante.
- Essai de la chaîne sur une copie de la base avec un faux modèle : 327 actualités traitées, 66 laissées de côté, 0 exécution restée en cours ([relevé](communication/linkedin/05-ecosysteme-creatif/preuves/brut/essai-chaine-faux-modele-2026-10-31.txt)). Texte artificiel : cela ne dit rien de la qualité. Aucun appel réel, aucune dépense.

## 2026-11-01 — Comparaison de Haiku et DeepSeek Flash : prête, non lancée

- Demande : comparer les deux modèles sur un même lot réel, 1 $ au plus. **Aucun appel réel fait** : ni clé Anthropic, ni clé DeepSeek, ni compte DeepSeek.
- Vérifié sur les pages officielles : `claude-haiku-5-5` (0,10 / 0,50 $, cache 0,01 $), `deepseek-flash` (0,15 / 0,60 $ en heures creuses, double en heures pleines, cache 0,003 $), API Responses de DeepSeek. Non établi : schéma imposé par DeepSeek, raisonnement compté dans `output_tokens`.
- Construit : `src/comparaison/`, `npm run comparaison`, adaptateur DeepSeek, table `comparaison_sortie` (migration 0008, appliquée après sauvegarde), cache des consignes pour Haiku, tarifs à heures pleines, masquage des clés `sk-`, `.env.example`. ADR 0009, règle de choix fixée avant tout résultat.
- Lot : 24 sujets du jeu de développement, 21 analysés, 42 appels par modèle. Coût estimé sans cache au tarif le plus haut : 0,02 $ pour Haiku, 0,05 $ pour Flash.
- Tests sur simulation seulement, marqués comme tels : 544 au vert, types OK, 13 mutations détectées sur 13 après correction de deux tests trop faibles. Ces tests ne valident aucun modèle.
- Saisie guidée `npm run cles` : 557 tests au vert ; masquage vérifié dans un vrai pseudo-terminal avec des clés factices, aucune affichée, fichier en 600. Accord de l'utilisateur pour l'envoi d'annonces publiques à DeepSeek. Crédits Max vérifiés : liaison sur claude.ai, sans carte, 7 jours sur le plan, requêtes arrêtées à épuisement.

## 2026-11-01 — Harmonisation avec l'expérience cible (P3 toujours en cours)

- Avancement vérifié : `post_draft`, `post`, `llm_run`, `llm_call` et `selection_avis` vides, collection `avis` vide, pas de `.env.local` ; P3 n'est pas terminé.
- Documents : SPEC (§2, §3.1, §3.5, §7.3 ter, §7.15, §7.16, §10, §11, six comptes, médias de la V1), ROADMAP (P3 à P6, P9, P12), docs/agents-editoriaux.md, docs/delais.md, docs/budget-modeles.md, docs/sources.md, COMPRENDRE_LE_PROJET.md §16. ADR 0008 proposée, complément de l'ADR 0005.
- Moteur, sans appel : `exemple_usage`, `prerequis`, deux catégories, contrôle `essai_non_realise`, prompt `p3-9` ; délai de bout en bout dans `npm run delais`. Essais réels de ces champs : aucun.
- Essai local de FTS5 avec `@libsql/client` (SQLite 3.45.1) : accents ignorés ; « sécuriser » ne trouve pas « sécurité » ; une saisie brute provoque une erreur. Documentation Turso lue le 2026-11-01 : contradictoire sur FTS5 pour une base hébergée, non établi.
- Repère GitHub sans jeton, 4 requêtes : dépôts « mcp » créés depuis 90 jours, 798 à 50 étoiles et plus, 230 à 200, 102 à 500, 55 à 1 000.
- Bilan : 519 tests au vert, types OK. Pas de relecture indépendante de ces changements.

## 2026-11-01 — P3 : sélection, délais, budget et montages (en cours)

- Recherche sur 4 sujets contre-vérifiée (8 agents) : tarifs et conditions DeepSeek, limites de détection, formats et droits des visuels. Aucun appel à l'API DeepSeek, aucun compte, aucune clé.
- Sélection (ADR 0005) : quatre critères, décision par le code, statut `a_approfondir`, consignes versionnées, corpus figé de 60 sujets, avis humains et évaluation appariée. Trois juges Claude Code : s1, 21/24 unanimes ; s2, 20/24 et 28/36. Les précisions de s2 n'ont pas amélioré l'accord.
- Délais (ADR 0006, proposée) : sonde réelle de 91 minutes, 1 920 requêtes, 0 erreur, 1 entrée nouvelle, aucun délai de détection mesurable ([rapport](communication/linkedin/06-selection-delais-visuels/preuves/brut/delais-2026-10-31.md)). Chaîne locale : 7 ms par actualité sur faux modèle.
- Budget : estimation par `npm run budget`, tailles mesurées sur nos textes ([rapport](communication/linkedin/06-selection-delais-visuels/preuves/brut/budget-2026-10-31.md)). Aucun coût réel.
- Montages (ADR 0007) : 7 gabarits rendus par Chrome local, champ `reperes` ajouté au brouillon (prompt `p3-8`), détourage essayé avec Apple Vision, 8 exemples rendus sans défaut.
- Relecture indépendante (3 angles, 9 agents) : 54 constats. Sur les 6 contre-vérifiés, 6 réels, dont 2 ramenés de bloquant à important. Corrigés, entre autres : date future comptée comme détection rapide, brouillons mélangés aux sujets écartés dans la préparation, crédit non contrôlé, débordement des fiches non vu, requalification qui laissait une décision périmée, doute du modèle ignoré, jeu d'évaluation mêlé aux corrections. Restent en limites documentées : date de mise à jour d'un flux Atom prise pour une date de sortie, attente fixe de 15 minutes après un refus de débit, corpus plus large que ce que traite le moteur.
- Contre-relecture des corrections (2 agents) : 15 constats de plus, dont une requalification qui écrasait une ligne déjà vue, une publication à tort hors des sujets appariés et quatre images non signalées comme exemples. Traités, sauf l'image tronquée lisible par le navigateur, gardée en limite. Ces dernières corrections n'ont pas eu de nouvelle relecture indépendante.
- Bilan : 509 tests au vert, types OK ; 252 décisions enregistrées inchangées sous les garde-fous corrigés. Page de revue publiée en privé, écriture et lecture de sa collection `avis` vérifiées par un essai retiré ensuite ; le clic réel sur la page n'a pas été essayé. Aucune dépense.



**Résultat réel du 2026-11-01** (21 sujets, heures creuses) : dépense réelle 0,083 $ (Haiku 0,061 $, Flash 0,022 $). Valides du premier coup : Haiku 42/42, Flash 40/42. Latence de rédaction p50 : 14,8 s contre 5,8 s. Relecture à l'aveugle par un seul agent, sur 19 sujets : fidélité 4,6/5 contre 3,9/5, clarté 3,2/5 contre 3,7/5, éléments inventés ou erronés 3 contre 13. Recommandation : Haiku par défaut, décision de l'utilisateur attendue. Aucun des deux n'est publiable sans contrôle. Défaut trouvé : schéma `Brouillon` refusé par la grammaire d'Anthropic, désormais donné en consigne et validé par Zod (`imposerSchema`, sans test dédié).


## 2026-11-02 — volume, priorités, clarté, mobile

Plafond de 20 publications par jour, sans quota ; ordre de priorité ; objectif de la minute rétabli ; consignes `s3`, prompt `p3-10`, fonction de priorité (558 tests au vert, types OK, aucun appel au modèle) ; ADR 0010 proposée, exigences Apple, Google, PWA et Expo relevées le 2026-11-02.

## 2026-11-02 — Chaîne des ressources, recherche et maquette façon X (P3 toujours en cours)

- Demande de l'utilisateur : publier les ressources de sa liste (20 du fil X de @Slonski_rt, puis ECC), retrouvables par une recherche, avant P6. [ADR 0011](docs/decisions/0011-chaine-des-ressources.md) ; migrations 0009 et 0010 ; commande `npm run ressources -- capturer|source|verifier|importer|chercher|planning`.
- Rédaction : 21 brouillons écrits par Claude Code pendant le développement, selon la règle de ton (prompt `p3-11`), sans appel au modèle. Origine enregistrée et affichée comme telle.
- Relevé de la base locale (lecture seule, 2026-11-02) : 21 publications `en_attente`, aucune publiée ; 21 brouillons `controle_automatique` ; 69 vérifications de bouton réussies par l'API GitHub entre 15:33 et 18:46 UTC, toutes « Voir le dépôt » ; 1 088 mots-clés (nom 54, catégorie 54, usages 310, technologies 284, termes proches 386) ; 21 publications dans l'index plein texte ; planning sous le plafond, 15 le 2026-11-02 et 6 le 2026-11-03, aucune sur la réserve des nouveautés prioritaires ; 6 imports tracés « aucun appel au modèle ». 21 visuels dans `maquette/medias/montages/ressources/`.
- Recherche, mode aperçu, essayée sur la base : « mémoire » 3 résultats, « code review » 1, « motion design » 1 seul (frontend-design), « sécuriser » 0 ; en mode public, 0 résultat, puisque rien n'est publié. « motion design » devait retrouver plusieurs ressources (SPEC §7.15) : écart constaté, non corrigé.
- Maquette : disposition façon X (logo et navigation à gauche, profil de l'utilisateur en aperçu, « Plus » pour Coulisses et États, recherche collante en haut, colonne « À suivre »), post réduit (« Voir plus », bouton vers le dépôt au-dessus de l'image, « Afficher les commentaires » avec état vide, partager, ligne de mention IA et lien « Sources »), mots-clés invisibles, `maquette/recherche.js` généré depuis le moteur partagé. Données régénérées par `npm run maquette` (fichiers du 2026-11-02, 20:47).
- Documents : décisions et retours d'interface du 2026-11-02 reportés dans SPEC (§2, §3.1, §3.3, §6 bis, §7.2, §7.3 ter, §7.4, §7.7, §7.8, §7.12, §7.15, §8) et CLAUDE.md (valeur absente masquée).
- Vérifié : `npm test`, 682 tests au vert, dont ceux de la chaîne et de la recherche (`tests/ressources-*.test.ts`, `tests/recherche.test.ts`),, et `npm run typecheck` OK.
- Non fait : revue dans le navigateur de la dernière version de la maquette pendant cette mise à jour des documents ; relecture indépendante de la chaîne ; publication réelle (P5) ; commit.


## 2026-11-02 — premier lot réel de brouillons

DeepSeek Flash, 30 actualités, 34 appels, 0,0125 $ (budget autorisé 4 $). 19 écartées, 7 à approfondir, 1 sortie invalide, 3 brouillons. Relus par l'utilisateur : les 3 sont validés ; condition de la publication automatique remplie (SPEC §7.4). `brouillons:relire` corrigé (découvertes exclues). 683 tests au vert.

## 2026-11-03 — P4 site social construit en local (en cours)

- Point de départ : `b698ffa` sur `p3-brouillons`. Base sauvegardée (`exports/curation-avant-p4.db`), puis migration 0011 (`post_traduction`). [ADR 0013](docs/decisions/0013-site-api-traductions.md).
- **Construit** :
  - espaces de travail npm : `apps/web` (Next.js 16.4.4, React 19.3.1), `packages/contrat` (schémas Zod de l'API v1), `packages/textes` (catalogues en, fr, he, choix de la langue repris de la session mobile) ;
  - API v1 (`src/api/v1`) : fil paginé par curseur, publication, comptes, recherche ; les lecteurs de la maquette acceptent une liste d'identifiants ;
  - pages : fil, publication, profils, comptes, Explorer et recherche ; manifeste et icônes ; routes à liste fermée pour les montages et les avatars ;
  - étape `npm run traduire` (option `--recontroler` sans appel) et contrôle des traductions par le code (`src/traduction/`) ;
  - `src/media/rendu.ts` calcule désormais son chemin sans `new URL(gabarit, import.meta.url)`, que Turbopack ne sait pas résoudre ; même résultat pour les commandes.
- **Défaut trouvé par les tests et corrigé** : le nom cliquable d'un site de sélection n'était pas recontrôlé à l'affichage. React bloquait le `javascript:`, mais émettait quand même le lien.
- **Lot réel de traduction** (DeepSeek Flash, 2026-11-03, 08:22–08:27 UTC, heures pleines, plafonds de 0,20 $ par exécution et de 3,99 $ au total) :
  - premier passage : 64 traductions (32 publications × fr, he), 58 valides, 6 écarts, 0 erreur, 0,0302 $ ;
  - deux reprises des écarts (0,0022 $ et 0,0016 $), avec entre les deux un recontrôle gratuit après correction d'un faux positif (« Rated » pris pour un nom propre) ;
  - résultat : **61 valides, 3 écarts fondés**, affichés en anglais ;
  - total : **74 appels, 40 091 tokens d'entrée, 21 000 de sortie, 0,0340 $**, soit environ 0,0011 $ par publication pour les deux langues (estimation de l'ADR 0012 : 0,0015 $) ;
  - DeepSeek en base : 0,2568 $, plus 0,0099 $ hors base, sur 4 $ autorisés.
- **Vérifié** :
  - `npx vitest run` : 751 tests au vert, dont 34 nouveaux (traduction, API v1, langues, rendu du site : hébreu de droite à gauche, langue de secours, choix mémorisé, « Voir l'original », `<img onerror>`, `javascript:`, chemins des médias) ;
  - `npm run typecheck`, `npm run web:typecheck` et `npm run web:build` réussis ;
  - navigateur intégré, en, fr et he, sur ordinateur et à 375 px : langue du navigateur, choix mémorisé par cookie après rechargement, page en miroir en hébreu, « Voir l'original » dans les deux sens, profil, recherche ;
  - axe-core 4.14.0 : 0 violation sur 36 vues (6 pages × 3 langues × 375 et 1 280 px, thème clair).
  - Preuves : `communication/linkedin/07-site-trilingue/preuves/brut/`.
- **Non fait** :
  - fiche d'approfondissement et historique des versions ; carrousels à plusieurs images ;
  - texte alternatif traduit ; thème sombre audité ;
  - police hébraïque (décision de l'utilisateur) ; relecture native de l'hébreu ;
  - installation réelle sur un téléphone (seul le manifeste est servi et vérifié) ;
  - mise en ligne (P5).

## 2026-11-03 — P4 terminé (site social, en local)

- Demande de l'utilisateur, transmise par la session principale : « finis les 4 éléments ; tu as compris que les écritures en hébreu en fonction du système ».
- **Construit** :
  - fiche d'approfondissement (`/p/:id/fiche`, `/api/v1/publications/:id/fiche`) avec historique des révisions et versions du produit suivi ;
  - carrousels de diapositives dessinés par le site pour les 10 actualités ;
  - traduction de la fiche et du texte alternatif, servies par partie (post, fiche, texte alternatif) ;
  - `npm run traduire` complète une traduction existante champ par champ ;
  - hébreu en police du système (`:lang(he)`, sans police embarquée) — interprétation à confirmer par l'utilisateur.
- **Contrôle affiné sur les écarts réels**, puis recontrôle gratuit :
  - deux-points compté comme début de phrase (« Étape 1 : In Claude Code… » faisait de « In » un nom propre) ;
  - un original déjà en français peut rester identique en français.
- **Lots réels** (DeepSeek Flash, 08:43–08:50 UTC, heures pleines, plafonds de 0,30 $ puis 0,10 $ par exécution et de 3,99 $ au total) :
  - complément : 64 appels, 0,0446 $ ; reprise des écarts : 17 appels, 0,0029 $ ;
  - traductions de P4 en tout : 155 appels, 0,0815 $ ;
  - couverture servie : en français, posts 32 sur 32, fiches 30 sur 31, textes alternatifs 22 sur 22 ; en hébreu, posts 31 sur 32, fiches 26 sur 31, textes alternatifs 22 sur 22 ;
  - DeepSeek en base : 0,3043 $, plus 0,0099 $ hors base, sur 4 $ autorisés.
- **Défauts trouvés et corrigés** :
  - fonctions passées d'un composant serveur au carrousel client ;
  - `<li role="group">` dans une liste et rôle `region` sur `<figure>` (relevés par axe-core) ;
  - bloc de commande défilant inatteignable au clavier ;
  - « Licence · Non renseigné » affiché à côté d'une licence propre connue.
- **Vérifié** :
  - 759 tests au vert ; `typecheck`, `web:typecheck` et `web:build` réussis ;
  - axe-core 4.14.0 : 0 violation sur 96 vues (8 pages dont 2 fiches × 3 langues × 375 et 1 280 px × thèmes clair et sombre) ;
  - parcours au clavier complet d'une publication ;
  - navigateur intégré, en, fr et he : fiche traduite avec « Voir l'original », carrousel (bouton et défilement), langue mémorisée.
  - Preuves : `communication/linkedin/07-site-trilingue/preuves/brut/`.
- **Critères de sortie de P4 remplis** : API v1, site installable (manifeste servi), fil, publication, profils, fiche, historique des versions, montages, images et carrousels rendus par le code, trois langues avec traduction et « Voir l'original », critères 7.4 (texte brut ou assaini testé avec `<img onerror>` et `javascript:`, axe-core, clavier, 375 px). **P4 clôturé.**
- **Non fait, hors critères** :
  - relecture native de l'hébreu ;
  - installation réelle sur un téléphone ;
  - liens entre publications et produits suivis (versions masquées pour les 32 publications prévues) ;
  - mots anglais laissés par la traduction, non détectés.
- Plan de P5 proposé dans ROADMAP.md, rien n'est déployé.

## 2026-11-03 — P5 préparé en local (rien n'est déployé)

- **Décision de l'utilisateur**, transmise par la session principale : « Actions, 5 minutes ». [ADR 0006](docs/decisions/0006-delai-de-publication.md) mise à jour :
  - l'objectif d'une minute n'est pas atteignable avec ce choix ;
  - GitHub ne garantit pas l'heure d'un cron (documentation consultée le 2026-11-03) ;
  - cron aux minutes 2, 7, …, 57.
- **Construit** :
  - `src/publication/publier.ts` et `npm run publier` : passage de « en attente » à « publiée » par une mise à jour conditionnelle, dans une transaction qui recompte le plafond du jour ; vérification mot pour mot refaite avant publication ; `doublon_possible` (même produit et même version, ou titres similaires à 0,8 ou plus sur 7 jours) ; `obsolete` (actualité prévue depuis plus de 2 jours) ;
  - `src/pilotage/pilotage.ts` et `npm run lancer`, `etat`, `couts` : sources dues seulement, approfondissement au plus une fois par heure, étapes payantes sautées sans clé ni plafonds, plafond par jour (`CURATION_PLAFOND_JOUR_USD`), pause vérifiée avant chaque étape, bilan dans `chaine.dernier_cycle` ;
  - `src/db/copie.ts` et `npm run turso:copier` ;
  - connexion Turso par `DATABASE_URL` et `DATABASE_AUTH_TOKEN` (commandes et site) ;
  - `.github/workflows/chaine.yml` et `verifications.yml` ;
  - `apps/web/vercel.json`, fichiers montages et avatars inclus au build, `racineDepot()` pour un site lancé depuis `apps/web`.
- **Défaut de conception relevé et traité** : la collecte ignorait l'intervalle propre à chaque source ; le cycle ne collecte plus que les sources dues.
- **Constat de test** : deux cycles dans un même processus Node se bloquent sur le verrou SQLite, dont l'attente est synchrone. La concurrence réelle se teste donc entre deux processus ; en production, GitHub n'en lance qu'un à la fois.
- **Vérifié** :
  - `npx vitest run` : 777 tests au vert, dont les nouveaux (publication 7, pilotage 6, copie 3, site 2) ; types et `next build` OK ;
  - copie réelle de `data/curation.db` vers un fichier vide : mêmes nombres de lignes (49 publications, 64 traductions, 595 captures, 555 appels, 32 lignes d'index) ;
  - `npm run publier` sur cette copie jetable : 20 publiées (le plafond), 0 au second passage ;
  - `data/curation.db` : toujours 0 publication ;
  - site local inchangé (montages, avatars, fiche, API ; chemin `..` refusé).
- **Non fait** : aucun compte, aucun secret, aucun appel à Turso, Vercel ou GitHub ; workflows jamais exécutés ; FTS5 sur Turso non essayé ; aucun délai mesuré de bout en bout.


## 2026-11-04 — Mise en ligne (P5)

- Site en ligne sur Vercel (https://web-phi-nine-38.vercel.app), base Turso `curation-ia` copiée et vérifiée (`npm run etat`), 34 publications publiées à la demande de l'utilisateur (plafond relevé à 50).
- Premier cycle GitHub Actions réussi (déclenché à la main) : 29 sources collectées, 10 sujets rédigés (4 écartés, 1 invalide, 5 à vérifier, 0 publié), 4 traductions ; durée 6 min 15 s, au-dessus de l'estimation de 2,5 min : à remesurer sur les cycles horaires.
- Audit axe-core en ligne (`node apps/web/scripts/audit-axe.ts https://web-phi-nine-38.vercel.app`) : 0 violation sur 144 vues (12 pages dont les 4 rubriques réservées aux membres, 3 langues, 375 et 1 280 px, thèmes clair et sombre).

## 2026-11-06 — Refonte, étape 2 : l'accueil sur le vrai site

- `/` devient l'accueil repris de la maquette (titre et logo animé, accroche, six personnages qui regardent, se présentent et se déplacent, fenêtre façon messagerie avec le dernier post publié de chaque agent lu par l'API v1, présentation des six agents, délai mesuré de l'annonce au fil) ; le fil passe à `/fil` (« Accueil » et « Retour » du cadre y mènent). Textes en anglais, français et hébreu (hébreu à faire relire). « Créer un compte » et « Suivre » annoncent « bientôt » : aucune création de compte n'existe.
- Accessibilité : contrastes calculés (4,69 à 15,69:1), onglets de la fenêtre au clavier (flèches), curseur normal rendu dès qu'on utilise le clavier, animations coupées si l'appareil demande moins de mouvement.
- **Vérifié** : types, 837 tests, `next build`, captures locales à 1 366 et 375 px, audit axe-core (`apps/web/scripts/audit-axe.ts`, accueil et `/fil` ajoutés) : 156 vues, 0 violation sur l'accueil et le fil ; 12 vues avec une alerte ancienne sur `/recherche` (`label-content-name-mismatch`), non traitée ici.

## 2026-11-06 — Accueil et fil refaits, dépôt public, déclencheur préparé

- **Accueil** : refait plusieurs fois avec l'utilisateur (trop « modèle IA » au départ). État final décrit dans STATE (étape 2). Données en direct par l'API v1 ; deux nouvelles fonctions de mesure (`relevesMesurables`, `plusRapideDuRepere`) testées.
- **Fil** (`/fil`) : sur le modèle de l'accueil (titre, rangée d'agents, fenêtre en grand, filtre par agent, posts en cartes de la fenêtre via `CartePost`). La première version en cartes façon X a été retirée à sa demande.
- **Délai** : décision A + B de l'ADR 0006 (objectif 20 min). Historique audité (aucun secret), adresse Gmail de l'auteur remplacée par l'adresse anonyme GitHub dans les 105 commits (contenu identique vérifié, historique réécrit envoyé avec son accord), dépôt passé en public par l'utilisateur (vérifié par l'API GitHub), cron GitHub toutes les 15 min en filet, Worker Cloudflare prêt (`infra/declencheur/`), non déployé.
- **Vérifié** : 840 tests, types, `next build`, audit axe-core (156 vues : 0 violation sur l'accueil et le fil), captures locales et en ligne à 1 366 et 375 px.
- **Non fait** : déclencheur Cloudflare (attend l'utilisateur), pages légales, inscription, page d'un post, réglages.

## 2026-11-11 — Panne de publication : cycles coupés à 20 min

- **Constat** (API GitHub et base en ligne) : cycles du 10/11 02:45, 10:29, 18:09, 23:27 et du 11/11 02:56 tous `cancelled` à 20 min ; dernière publication le 10/11 à 09:20 UTC ; 13 posts prévus non publiés, dont le n° 239 (annonce officielle de Fable 5.2 et Mythos 5.2).
- **Cause** : la publication venait en dernier, après la découverte (> 6 min) ; le bilan `chaine.dernier_cycle` n'était écrit qu'en fin de cycle, donc la cadence de 6 h de la découverte n'était jamais retenue.
- **Correction** (83f938a) : étape de publication ajoutée après la planification, bilan partiel enregistré après chaque étape (`statut: en_cours`), `timeout-minutes` 45. Test ajouté ; 8 tests du pilotage et types vérifiés.
- **Rattrapage** : `npm run publier -- --confirmer` le 11/11 : 13 publiés, 0 doublon, 0 à vérifier ; n° 239 vérifié en ligne. `npm run videos` : 0 vidéo sur 32 posts.
- **Non vérifié** : le prochain cycle planifié complet (dépend de l'heure du cron GitHub).


## 2026-11-11 — Premier cycle complet, Higgsfield, ordre de la file de collecte

- Cycle planifié de 10:40 UTC (commit b149166) : statut « termine » en 28 min, 11 étapes réussies ; 7 posts publiés par le cycle lui-même (n° 266-269, 273, 275, 276). Vérifié dans `chaine.dernier_cycle` et la table `post` de production.
- Source `feed:higgsfield-blog` ajoutée avec un filtre de titres (option `titres` des flux) : sur le flux réel, 15 annonces gardées, 281 articles refusés (`titre_hors_motif`). Enregistrée en base par le cycle, pas encore collectée : 179 jobs devant elle dans la file.
- File de collecte : 207 jobs en attente, ~50 traités par cycle avant l'échéance. Ordre changé de « premier arrivé » à « jamais collectée, puis moins récemment collectée » (test ajouté). 865 tests, typecheck OK.
- Rédaction des découvertes portée de 2 à 6 par cycle (demande de l'utilisateur).

## 2026-11-12 — Sources de cybersécurité, thèmes de dépôts pour le travail

- Demande de l'utilisateur : sources sur les cyberattaques ; dépôts pour le travail, les agents, la productivité, les MCP (TradingView) et l'écriture, exemples HyperFrames, Humanizer, watch, Apify, find-skills, Orca.
- 11 flux de sécurité ajoutés (Pulse, contenus externes attribués), chacun interrogé en réel le 2026-11-12 avec `safeGet` et notre analyseur : 200 sans redirection, robots.txt lu jokers compris (docs/sources.md §3.13). Collecte par la chaîne : à constater au prochain cycle.
- Découverte GitHub : 16 thèmes de plus (156 requêtes par passage). Essai réel `ressources decouvrir --controle`, sans capture ni écriture : 2 184 dépôts trouvés, 21 candidats (3 par agent), jeu de contrôle 10/19. Parmi les exemples de l'utilisateur : HyperFrames, Humanizer, find-skills (déjà publiés), Apify MCP (« mcp server », établis) et Orca (« agent orchestration », montants) ramenés ; claude-video (dernier push le 2026-09-25), tradesdontlie/tradingview-mcp (dernier push le 2026-10-21) et atilaahmettaner/tradingview-mcp (créé en 2025, 5 269 étoiles, sous le seuil de 10 000 des établis) écartés par les fenêtres de dates, pas par les thèmes.
- Tests : 875 au vert (commit 61b70fa).
- Consignes `s6` (décision de l'utilisateur du 2026-11-12, « Oui, toutes ») : cyberattaques majeures dans le périmètre même sans lien avec l'IA ; Pulse nommé pour la sécurité dans la répartition ; tri des titres `tri-2`. Versions s1 à s5 inchangées (empreintes vérifiées). 876 tests au vert. Aucun brouillon « qualifiee » en base : aucune qualification à repayer. Non essayé en réel : solde DeepSeek épuisé.

## 2026-11-13 — Chaîne préparée pour Claude Haiku 5.5 (ADR 0016)

- Décision de l'utilisateur (« Oui, prépare-le ») : passer la chaîne de DeepSeek, dont le solde est épuisé, à Claude, sur les crédits API de l'abonnement Max.
- Tarifs revérifiés le 2026-11-13 sur la documentation officielle : identiques à `tarifs.ts`.
- Changements :
  - étapes payantes : elles exigent la clé du fournisseur de `CURATION_MODELE` ;
  - traduction : elle passe par `fournisseur.ts` ;
  - solde épuisé : il est reconnu aussi pour Claude (libellé non relevé en réel) ;
  - `chaine.yml` : `CURATION_MODELE: claude-haiku-5-5` et le secret `ANTHROPIC_API_KEY`.
- Tests : 878 au vert, dont un nouveau sur la clé exigée selon le modèle ; types vérifiés.
- Aucun appel réel : la clé n'existe pas encore. La traduction, les découvertes et le tri n'ont jamais tourné avec Haiku.


## 2026-11-16 — Solde DeepSeek rechargé, cycle réussi, compteur de dépense corrigé

- Solde rechargé par l'utilisateur. Le cycle GitHub de 00:25 UTC recevait encore le refus 402 ; aucun cycle ensuite jusqu'à 06:12 UTC.
- Essai réel : cycle lancé depuis le poste sur la base en ligne, avec les plafonds du cycle en ligne (06:12 à 06:30 UTC). Toutes les étapes réussies, 80 appels au modèle réussis, 0,13 $.
  - 6 posts publiés automatiquement (n° 289, 291, 293 à 296), vus dans le fil en ligne.
  - Premier tri réel des titres (ADR 0015) : 479 titres triés, 17 retenus, 0,0057 $.
- Limite constatée : le site sert les montages des dépôts depuis le dépôt git, et le cycle GitHub ne les y enregistre pas. Les 4 montages des posts n° 293 à 296 ont été poussés depuis le poste ; image du n° 296 vérifiée en ligne. Reste à corriger pour les cycles GitHub.
- Compteur de dépense (décision de l'utilisateur, « Oui, corrige ») :
  - constat mesuré sur la base en ligne : 69 appels refusés par DeepSeek (402) gardaient leur réservation, soit 0,41 $ jamais facturés ;
  - code : `marquerErreur` enregistre 0 $ pour un refus pour solde épuisé (DeepSeek 402, Claude « credit balance is too low ») ; les autres erreurs gardent leur réservation ;
  - base en ligne : les 69 lignes sont passées à 0 $ (nombre et montant contrôlés avant l'écriture) ; total enregistré 2,14 $ au lieu de 2,55 $.
- Tests : 878 au vert, dont un nouveau sur le refus pour solde épuisé ; types vérifiés.

## 2026-11-16 — Sources de la liste de l'utilisateur : TLDR AI, deux classements, budget de temps de la découverte

- Demande de l'utilisateur : une liste de sources et d'outils, puis « Oui, branche-les » pour celles qui ont un flux officiel. Tri, motifs et vérifications : docs/sources.md §3.14.
- Essais réels depuis le poste (robots.txt lu, puis flux, avec `safeGet` et notre analyseur) :
  - TLDR AI : autorisé, 20 numéros dans le flux, 16 articles tirés du numéro du 2026-11-13 ;
  - Selan : autorisé (`ai-input=yes`), 15 dépôts ; awesome-claude-code par l'API GitHub : 239 dépôts ; 27 au-dessus du seuil ;
  - chaînes YouTube : flux interdit par robots.txt, donc différées ; mcpmorning : autorisé, non branché (dépôt non donné).
- Construit :
  - `src/collect/lettre.ts` : une lettre comme signal, en deux lectures (flux, puis page du numéro) ; lien et titre seulement ; l'article est capturé à sa source comme pour Hacker News ; source `feed:tldr-ai` ;
  - `src/ressources/classements.ts` : classements publics comme porte d'entrée de la découverte, mêmes seuil, tri et grille que le registre MCP ; robots.txt relu à chaque passage pour un site tiers ;
  - budget de temps de la découverte : le cycle GitHub de 07:10 UTC a arrêté l'étape à 10 min, avant toute capture (156 recherches par passage). Recherches bornées (plan 4 min, registre 5 min 30, classements 6 min 45), requêtes reportées comptées et affichées, départ tournant d'un passage à l'autre.
- Vérifié : 890 tests au vert (51 fichiers), types vérifiés ; collecte réelle de TLDR AI sur la base locale (16 nouvelles actualités) ; découverte réelle sans capture ni jeton : 6 min 12, 35 requêtes du plan envoyées sur 156, 10 candidats dont 4 venus des classements.
- Non vérifié : premier passage en ligne de la découverte et première collecte en ligne de TLDR AI ; durée avec le jeton d'Actions.
- Constat soumis à l'utilisateur : la source `feed:youtube-ai-search` (2026-11-04) lit la même adresse que le robots.txt de YouTube interdit.
- Autre constat : au cycle de 07:10 UTC, l'étape des brouillons a échoué sur « fetch failed » (panne de réseau passagère, non reproduite).

## 2026-11-16 — Chaîne YouTube AI Search différée

- Décision de l'utilisateur (« Oui, diffère-la ») : la source `feed:youtube-ai-search` est différée et gardée au registre. Motif : le robots.txt de youtube.com interdit `/feeds/videos.xml`.
- Relevé en base de production avant la modification : dernière collecte réussie le 2026-11-05, 9 échecs depuis (HTTP 404, le dernier le 2026-11-10) ; 15 vidéos collectées, aucun post publié (10 sans brouillon, 4 écartées, 1 à approfondir) ; aucune page YouTube demandée par l'approfondissement.
- Construit : champ `differee` sur la source (`src/sources.ts`) et un test (`tests/acces.test.ts`).
- Vérifié : 891 tests au vert (51 fichiers), types vérifiés.
- Non vérifié : passage de la ligne à « inactive » dans le registre en ligne, attendu au prochain cycle. **Attente fausse**, constatée le soir même : voir l'entrée du 2026-11-17.
- Biographie de Nodi (« Oui, retire-le ») : la mention « les vidéos d'AI Search » est retirée de `src/maquette/exemples.ts` (texte envoyé en base au prochain cycle) et de `maquette/donnees.js` (maquette statique, une ligne corrigée à la main, sans régénérer le fichier). Relevé en ligne avant la modification : le profil de Nodi et l'API (`/api/v1/comptes/nodi`, français, anglais, hébreu) affichaient déjà un texte sans cette mention, celui de `packages/textes` ; elle ne restait visible que dans `/maquette/donnees.js` et, non servie, dans la table `account`.

## 2026-11-17 — Registre des sources différées, lien TLDR mal décodé

- Point d'étape demandé par l'utilisateur (relevé en base de production le 2026-11-16 à 21:41 UTC) : cycle GitHub de 17:07 à 17:37 UTC réussi, seul cycle GitHub depuis 07:44 UTC ; TLDR AI collecté en ligne à 17:08 UTC (15 articles, aucun post encore) ; 11 posts publiés le 16, 13 à vérifier, 3 rejetés ; dépense 2,25 $ au total, dont 0,26 $ le 16 ; biographie de Nodi sans la mention en base.
- Deux défauts trouvés pendant ce relevé, corrigés sur décision de l'utilisateur (« Oui, corrige ») :
  - **Registre** : la chaîne AI Search restait « active, en erreur » au registre en ligne après le cycle. Cause : le cycle ne transmet à la collecte que les sources dues (`CURATION_ONLY_SOURCES`), et une source différée ne l'est jamais ; elle n'était donc jamais écrite au registre (10 sources différées du code n'y figuraient pas). Correction : `syncDifferees` (`src/sources.ts`), appelée par `npm run collect`, écrit les sources différées, seulement quand quelque chose a changé.
  - **Lien TLDR** : dans le numéro du 2026-11-16, 5 liens portent `&amp;amp;` ; décodé une seule fois, le paramètre de suivi devenait « amp;utm_source » et restait dans l'adresse (1 article enregistré ainsi). Correction : `lienDecode` (`src/collect/lettre.ts`) décode jusqu'à stabilité, trois passes au plus.
- Base de production, passage ponctuel depuis le poste : 14 lignes de sources différées écrites (second passage : 0), 15 sources inactives au lieu de 4, AI Search inactive avec son motif ; adresse de l'article corrigée sur 1 ligne de `source_document`. Les 12 flux SEC, différés sur le poste faute du contact exigé par la SEC, ont été laissés de côté : ils sont collectés en ligne.
- Vérifié : 893 tests au vert (51 fichiers), types vérifiés, site compris ; essai du passage ponctuel sur la base locale avant la base en ligne.
- Non vérifié : premier cycle GitHub avec ce code ; journal de l'étape de découverte du cycle de 17:07 UTC (non lu).
- Constaté ensuite : le cycle GitHub du 2026-11-17, de 00:50 à 01:18 UTC, a réussi avec ce code.

## 2026-11-17 — Seconde liste de sources : xAI branché, mesure du fil

- Demande de l'utilisateur : un fil d'abord fait des nouveautés de l'IA (modèles, fonctionnalités), des sources encore élargies, tout automatique. Liste de 22 adresses collée.
- Essais réels depuis le poste (robots.txt d'abord, détail docs/sources.md §3.15) : 11 sources déjà branchées ; xAI redevenu lisible (robots.txt « Allow: / », plan du site 200, deux pages capturées : 950 et 722 mots) ; Last Week in AI lisible mais hébergé par Substack ; Hugging Face Daily Papers lisible en JSON ; Artificial Analysis par clé d'API ; LMArena en redirection ; Meta AI en 400.
- Construit : source `feed:xai-plan` (`src/sources-elargies.ts`), un test (`tests/couverture.test.ts`).
- Mesure en base de production, posts publiés du 2026-11-10 au 2026-11-17 : 60, dont Nodi 9 (15 %) ; 40 posts « à vérifier ».
- Vérifié : 894 tests au vert (51 fichiers), types vérifiés, site compris.
- Non vérifié : première collecte en ligne de xAI.
- Soumis à l'utilisateur : faire passer les modèles et les fonctionnalités en premier dans la rédaction de chaque cycle.

## 2026-11-17 — Modèles et fonctionnalités d'abord

- Décision de l'utilisateur (« Oui, en premier »), SPEC §3.6 mis à jour.
- Construit : consigne du tri des titres en `tri-3` (`src/analysis/tri.ts`) : modèles et fonctionnalités des produits d'IA d'abord, le reste ensuite, une place sur six (`reserveTri`) gardée aux sujets majeurs repris par plusieurs titres, pour ne pas perdre les cyberattaques majeures décidées le 2026-11-12 ; `prioriteEditoriale` (`src/selection/consignes.ts`) : fonctionnalités au rang 2, skills et ressources au rang 3.
- Relevé en base de production : le tri tourne en ligne (3 lots réussis en `tri-2`, le dernier le 2026-11-17 à 01:01 UTC).
- Vérifié : 895 tests au vert (51 fichiers), types vérifiés, site compris. La consigne elle-même n'est testée que sur son texte : son effet sur le modèle n'est pas mesuré.
- Non vérifié : premier lot réel en `tri-3` ; part de Nodi après le changement (15 % avant). Non changé : les 6 rédactions de dépôts par cycle.

## 2026-11-17 — Hugging Face Papers branché

- Demande de l'utilisateur : « branche hugging face et [la liste] scrappe si besoin ».
- Essais réels depuis le poste : `api/daily_papers` répond 200 (50 papiers sur trois jours, 9 à 20 votes ou plus) ; `lmarena.ai` redirige vers `arena.ai`, dont la page du classement répond 403 malgré un robots.txt qui l'autorise ; `/terms` d'Artificial Analysis répond 404.
- Construit : `parsePapiersDuJour` (`src/collect/huggingface.ts`) et la source `huggingface:papiers-du-jour` : seuil de 20 votes, 10 papiers au plus, résumé des auteurs en capture (jamais le résumé automatique de Hugging Face, jamais les votes), attribution aux auteurs ; `attributionDe` (`src/sources.ts`) remplace trois tests de type dans `pipeline.ts` et `recontrole.ts`.
- Lire une page sans flux reste possible quand le site l'autorise (xAI, Anthropic). Les refus ne sont pas contournés : Meta AI, Reddit, Substack, Arena restent différés avec leur motif (docs/sources.md §3.15).
- Vérifié : 899 tests au vert (51 fichiers), types vérifiés, site compris ; collecte réelle sur la base locale : 9 papiers Hugging Face, 15 pages xAI.
- Non vérifié : première collecte en ligne des deux sources ; rédaction d'un post à partir d'un papier.

## 2026-11-17 — Page de découverte refaite sur le modèle « Vesper »

- Demande de l'utilisateur : adapter le modèle Vesper de getlayers.ai à la page de découverte (`/`), annoncer l'application iPhone, puis « quand on slide faut ajouter l'iphone format iphone avec scroll ». Ses choix : couleurs du site actuel, toute la page, mention « Bientôt sur iPhone » (l'application n'est pas sur l'App Store : rien ne dit « disponible »).
- Le modèle est payant et son code verrouillé : rien n'en est repris, le code est écrit ici (`apps/web/app/page.tsx`, `apps/web/app/decouverte.css`, `apps/web/components/Nuage.tsx`).
- Construit : nuage de points aux six couleurs des agents, qui forme l'anneau du logo, s'ouvre en spirale à six bras puis entoure le téléphone selon le défilement ; titre fin en grand ; six personnages et inscription sous un filet ; « Les six agents » en six colonnes (rôle, dernier post lu en direct) ; bloc sombre « De l'annonce au fil » (relevé du post le plus rapide mesuré, heures en grand) ; téléphone dont l'écran défile avec la page et montre les huit derniers posts du fil. La fenêtre façon messagerie et les tickets de Repo et Mova sont retirés de cette page.
- Mouvement réduit : image fixe, section non fixée, écran du téléphone à faire défiler soi-même.
- Vérifié en local : ordinateur (1 366 px) et mobile (375 px), console sans erreur, types vérifiés, tests des langues au vert. Hébreu vu en local (droite à gauche, sans débordement). En ligne après déploiement (commit a915efb) : le bloc « De l'annonce au fil » s'affiche (post n° 211, 28 min, le plus rapide des 79 posts mesurés) et le téléphone montre 8 posts ; le navigateur Chrome de l'utilisateur a le réglage du site « Animations : réduites », il affiche donc la version fixe (nuage immobile, écran du téléphone à faire défiler à la main).
- Non vérifié : la version animée en ligne (vue seulement en local), fluidité sur un vrai téléphone, audit d'accessibilité.

## 2026-11-17 — Adaptation « Vesper » abandonnée ; accueil d'avant, fond en petits points et iPhone

- Retour de l'utilisateur sur la page mise en ligne : « Très très mal fait, très mauvais, c'est pas beau. Rien à voir. » Sa décision : abandonner l'adaptation, remettre l'ancienne page d'accueil, et l'améliorer : « animation en fond en petits points comme sur le site antigravity », « enlever le mac et ajouter iphone avec videos de scroll du reseaux social ».
- Causes relevées par Claude : l'effet du modèle repose sur un fond noir et environ dix fois plus de points ; le fond clair choisi et 8 400 points ne pouvaient pas le rendre ; le navigateur de l'utilisateur, réglé sur « Animations : réduites », montrait en plus une version immobile.
- Fait : ancienne page remise en ligne (commit 05f3587), fichiers de l'adaptation retirés (`decouverte.css`, `Nuage.tsx`). Fond refait d'après le site Antigravity regardé le jour même (`champDePoints` dans `apps/web/components/Vitrine.tsx`) : grille serrée de points fins, large anneau de petits traits aux six couleurs des agents autour du pointeur ; le réseau (fond sombre) garde son ancien réglage ; en mouvement réduit, les points restent affichés, immobiles. Fenêtre façon Mac remplacée par un iPhone dessiné (`apps/web/app/telephone.css`) dont l'écran avance seul d'un post à l'autre toutes les 2,4 s, sur les 8 derniers posts du fil ; mention « Bientôt sur iPhone ». Ce n'est pas une vidéo enregistrée : ce sont les posts du moment.
- Vérifié en local : ordinateur (1 366 px) et mobile (375 px), console sans erreur, types vérifiés, tests des langues au vert ; l'écran du téléphone avance (relevé à 512 px après 5,6 s sur ordinateur).
- Non vérifié : fluidité sur un vrai téléphone, hébreu sur cette version, audit d'accessibilité.

## 2026-11-17 — Accueil : points plus fins et toujours en mouvement, animations au défilement

- Retour de l'utilisateur : « les points sont trop gros et sa doit etre en mouvement un peu parotur en continu le deiflement n'a aucune animation » ; il a demandé de regarder ses skills : le skill `animate` (installé en global) a servi de guide (apparition une seule fois, décalage entre éléments, courbes, propriétés `opacity` et `translate`).
- Constat : son Chrome est réglé sur « Animations : réduites » (réglage du site), il voyait donc une page immobile ; ce réglage n'a pas été changé à ce moment-là.
- Fait (`champDePoints`, `apps/web/components/Vitrine.tsx`) : points de 1,15 px au lieu de 1,5, traits de l'anneau plus courts et plus fins ; chaque point monte de 5 à 14 px par seconde en décrivant une petite boucle et revient par le bas ; des ondes naissent toutes les 0,9 à 2 s à un endroit au hasard et colorent les points qu'elles traversent à la couleur d'un agent. Au défilement : les blocs marqués `apparait` montent de 22 px en se révélant, une seule fois ; l'iPhone, couché en arrière et réduit, se redresse à mesure qu'il entre dans l'écran.
- Vérifié en local dans un navigateur de test où les animations tournent (Playwright, 1 200 × 883) : 58 images par seconde, le dessin des points change d'un relevé à l'autre, l'iPhone passe de « rotateX(12,78deg) scale(0,925) » à droit, son écran avance (725, 1 016, 1 299 px). Types vérifiés.
- Ensuite, avec l'accord de l'utilisateur : réglage « Animations » remis sur « Normales » dans son Chrome par la page Réglages ; version animée contrôlée en ligne (commit f939812) : 61 images par seconde, iPhone qui se redresse, écran qui avance (270, 566, 885 px).
- Non vérifié : vrai téléphone, hébreu, audit d'accessibilité.

## 2026-11-17 — Accueil : style du site d'Apple, texte du haut qui se réécrit

- Demande de l'utilisateur : « l'écriture en haut je veux qu'elle se réécrit comme dans ChatGPT », « je veux design site Apple mais avec mes couleurs épurées ». Skills `apple-design` et `animate` (installés en global) lus pour les repères.
- Fait : `apps/web/app/pomme.css` surcharge l'accueil seul (classe `pomme`) : police du système, titre centré aux lettres resserrées, barre fine translucide, fond blanc, blocs en tuiles arrondies sur un gris-lilas très clair, violet en seul accent, boutons qui s'enfoncent au toucher, relevés sans perforations ni inclinaison ; les personnages passent sous les boutons, en grand. `apps/web/components/AccrocheEcrite.tsx` : le texte du haut s'écrit par petits paquets de lettres avec un point rond qui bat, s'efface et se réécrit ; il enchaîne l'accroche puis chaque agent et sa spécialité (textes déjà affichés par le site), et l'agent concerné s'avance (évènement `accroche-agent`, `Vitrine.tsx`). La phrase entière reste dans la page pour les lecteurs d'écran, et la hauteur de la plus longue est réservée.
- Vérifié en local dans Playwright, 1 366 px et 390 px : le texte s'écrit et change (Repo, Pyxo, Mova, Pulse relevés à la suite), l'agent concerné devient la vedette, la hauteur du bloc ne varie pas (134 px), aucun débordement horizontal ; types vérifiés, tests des langues au vert.
- Non vérifié : hébreu, vrai téléphone, audit d'accessibilité.

## 2026-11-18 — Accueil : iPhone imposant avec une séquence d'utilisation, fond plus animé, curseur retiré

- Demande de l'utilisateur : « le widget iphone n'est pas assez Imposant j'aimerais une vrai animation d'utilisation avecla barre noir au dessus de l'iphone il manque d'animation de fond enleve le curseur ».
- Fait : iPhone agrandi (jusqu'à 900 px de haut, 92 % de la hauteur de la fenêtre), boîtier à double filet, boutons latéraux, barre du haut (heure réelle, îlot noir, réseau et batterie en décor), barre d'accueil en bas ; tout l'intérieur garde ses proportions à toutes les tailles (`apps/web/app/telephone.css`). `apps/web/components/TelephoneAnime.tsx` joue en boucle une séquence d'utilisation : un doigt (pastille translucide) fait défiler le fil d'un geste, la liste continue sur son élan ; il touche un post, la fiche glisse depuis le bord, l'îlot noir s'élargit avec l'avatar et le nom de l'agent ; il fait défiler la fiche, touche le cœur, revient en arrière, passe au post suivant. Le contenu des fiches est celui des vrais posts (accroche, couverture, premiers paragraphes, source, mention « Analyse IA à partir des sources »). La séquence attend quand le téléphone sort de l'écran ou que la souris est dessus.
- Fond (`champDePoints`) : points un peu plus visibles (1,25 px), dérive plus rapide, ondes plus fréquentes et plus larges ; une onde sur deux part de derrière l'iPhone quand il est à l'écran ; tuiles translucides pour que le fond se voie à travers.
- Curseur en flèche retiré de l'accueil et du réseau (`page.tsx`, `Cadre.tsx`).
- Vérifié en local dans Chrome, animations actives (fenêtre de 2 067 × 1 235) : la séquence complète relevée deux fois de suite (défilement, fiche ouverte, îlot à 209 px, « j'aime », retour) ; la page ne bouge pas pendant la séquence (60 relevés sur 24 s) ; plus d'élément curseur. Sur mobile (375 px, navigateur intégré) : iPhone de 304 × 630, aucun débordement, console sans erreur. Types vérifiés.
- Non vérifié : vrai téléphone, hébreu, audit d'accessibilité.

## 2026-11-18 — Accueil : widgets façon iPhone ; réseau au style de l'application mobile

- Demande : « mettre quelques widgets style Apple » sur la page de découverte ; dans le fil, changer la police et le style d'écriture (« trop moche ») ; s'inspirer de l'application mobile pour le design du fil.
- Accueil (`app/page.tsx`, `app/pomme.css`) : rangée de widgets façon écran d'accueil d'iPhone sous les personnages : dernier post du fil (teinté par son agent), sujets des derniers posts avec leur nombre, les six agents, délai le plus rapide mesuré (seulement si un relevé existe, donc en ligne). Données réelles uniquement. Nouveau texte `vitrine.dernierPost` (fr, en, he).
- Réseau (`app/vitrine.css`, `components/Cadre.tsx`, `components/CartePost.tsx`) : thème clair repris de `apps/mobile/src/ui/theme.ts` (fond #f4f1fc, surfaces blanches, accent #5243c2), cartes teintées et filetées à la couleur de l'agent, en-tête « Nom IA @id · date » avec avatar à anneau, pastille « Publié » pleine. Police Google Sans Flex (paquet `@fontsource-variable/google-sans-flex` 5.3.2, licence OFL-1.1 lue sur npm le 2026-11-18) ; Recursive seulement sur le nom du site. Particules du réseau retirées. Menu réduit aux icônes entre 860 et 1 080 px.
- Vérifié en local : Chrome (2 067 px) fil et accueil, police chargée, widgets centrés, aucune erreur de console ; navigateur intégré à 375 px, fil et widgets sans débordement. `npm run web:typecheck` au vert ; tests textes et site : 16 réussis.
- Non vérifié : vrai téléphone, hébreu, réglages, notifications et recherche une par une (page d’un post et profil vus en clair dans Chrome), audit d'accessibilité.

## 2026-11-18 — Modèles : rédaction dédiée, comparatifs rapportés, trois sources (ADR 0018)

- Demande : « parler beaucoup plus des nouveaux modèles », « amélioration dans la rédaction » (Seedance, nouveaux Gemini), « faire même des posts modèles vs autres modèles ».
- Rédaction (`src/analysis/prompts.ts`, `p3-23`) : `systemeRedaction` ajoute, après la consigne commune inchangée, un complément pour une sortie de modèle (version, capacités chiffrées de la source, accès, prix, limite ; comparaisons de l'éditeur en attributions) et un autre pour un comparatif (qui a comparé quoi, comment ; aucun vainqueur désigné à la place de l'auteur). Rédaction, révision et relance l'utilisent.
- Sélection : consignes `s7` (nouvelle version de modèle à 2 en nouveauté ; comparatif de modèles admis s'il rapporte des résultats mesurés avec auteur et conditions, sinon 0), tri `tri-4`, nature `comparatif_de_modeles` (rang 2 des priorités, compte Nodi).
- Contrôles (`controlerBrouillon`, contexte `comparatif`) : description attribuée, `verdict_sans_auteur`, `comparatif_sans_resultat` ; tout écart laisse le post « à vérifier ».
- Sources par plan de site : ByteDance Seed, Black Forest Labs, Runway ; option `plan.langue` (version anglaise déclarée par le plan, aucune redirection suivie). Kling différé (docs/sources.md §3.16). 284 sources définies, 26 différées.
- Vérifié : types OK ; 905 tests au vert (51 fichiers) ; collecte et capture réelles sur la base locale : 30 pages collectées, 29 capturées (Seedance 2.5 : 2 723 mots ; FLUX 3 : 1 304 ; Runway : 4 annonces et 6 pages de rubrique).
- Non vérifié : aucun texte rédigé avec la nouvelle consigne (appel payant, laissé aux cycles en ligne) ; première collecte en ligne des trois sources ; nombre réel de comparatifs retenus.
- Non construit : fiche « face à face » à partir de deux posts du site (nouveau format, décision de l'utilisateur).

## 2026-11-19 — Base en ligne bloquée ; miniature « annonce » pour les modèles

- Constat : Turso refuse toutes les lectures de la base en ligne (`BLOCKED: SQL read operations are forbidden`). `/fil` affiche « Le fil n'a pas pu être chargé », `/api/v1/fil` répond 500 ; la chaîne et l'application mobile lisent la même base. Offre gratuite : 500 millions de lignes lues par mois calendaire (turso.tech/pricing et docs.turso.tech/help/usage-and-billing, lus le 2026-11-19). Décision de l'utilisateur : « Non, on attend » (pas de passage à l'offre Developer à 4,99 $ par mois). Cause de la consommation non mesurée.
- Question de l'utilisateur : pourquoi aucun post sur Gemini 4 Neon. Relevé : annoncé le 2026-11-18 à 21:35 UTC, présent dans le flux `feed:deepmind-blog` ; aucun post possible tant que la base est bloquée. La page citée (`aistudio.google.com/docs/whats-new-gemini-4-neon`, 2 440 mots, `/docs` non interdit par le robots.txt) n'est pas une de nos sources.
- Demande : une miniature comme l'en-tête de cette page. Fait : miniature « annonce » dessinée par le site (`Couverture.tsx`, `titreAnnonce` dans `lib/sujet.ts`, `.couv-annonce` dans `globals.css`) pour les actualités des éditeurs de modèles : fond sombre, arc de lumière aux couleurs du sujet et de l'agent, éditeur en haut, nom du produit et version en très gros, signature de l'agent en bas. Aucune image reprise ; le titre est une donnée du post. Google DeepMind, xAI, ByteDance Seed, Black Forest Labs et Runway reconnus comme éditeurs de modèles.
- Vérifié en local (base locale, navigateur intégré) : fil et page d'un post à 1 024 px, fil à 375 px sans débordement, iPhone de l'accueil ; aucune erreur de console ; types du site OK.
- Non vérifié : en ligne (base bloquée), hébreu, vrai téléphone.
- Non fait : fiche « face à face » (conception faite, code non écrit).

## 2026-11-19 — Lectures de la base : mesure, puis trois requêtes de la chaîne réécrites

- Mesure (base locale, lecture seule, `docs/lectures-turso.md`) : la chaîne consomme bien plus que le site. Quatre requêtes dominent : pages à capturer, regroupement à la collecte, relances, file de la rédaction.
- Accord de l'utilisateur (« Oui, corrige ») pour les trois réécritures sans migration ; décision et compromis dans l'ADR 0019.
- Fait : `approfondir` lit une fois les pages refusées et les écarte en mémoire ; le regroupement lit les annonces récentes une fois par passage de collecte (mémoire complétée après validation de chaque transaction, relue après 5 minutes) ; la file de la rédaction ne lit plus les captures, le texte n'est lu que pour le lot examiné.
- Mesuré en local, même méthode : pages à capturer 313 469 → 2 660 lignes par passage ; regroupement 2 002 lignes par nouveau document → 1 181 par passage ; file 10 623 lignes et 2 Mo de texte → 2 569 lignes sans texte, plus 330 par lot de 30.
- Essai réel sur une copie de la base locale : collecte de trois sources jamais vues (Cloudflare, Google Research, Vercel), 60 nouveaux documents, 59 actualités, 1 regroupement, une seule lecture de regroupement au lieu de 60.
- Vérifié : types OK (chaîne et site) ; 910 tests au vert (51 fichiers), dont 5 nouveaux.
- Non vérifié : en ligne (base bloquée) ; `approfondir` et la rédaction n'ont pas été lancés pour de vrai, leurs requêtes ont été rejouées ; les montants en ligne restent des estimations.
- Non fait : index (migration, accord requis), cache du site, boucle de recapture des pages lues par plan de site, fiche « face à face ».

## 2026-11-20 — Boucle de recapture corrigée

- Accord de l'utilisateur (« Oui, corrige »). Cause : la collecte comparait le contenu reçu à la dernière capture, quelle qu'elle soit ; après une page lue par `approfondir`, le flux repassait pour « modifié », son accroche était réenregistrée, puis la page relue, à chaque passage. Pas seulement les plans de site : au moins 7 sources touchées dans la base locale.
- Fait : `storeDocuments` compare à la dernière capture venue de la source elle-même (`src/collect/store.ts`). Un flux réellement modifié donne toujours une nouvelle capture.
- Vérifié : test écrit d'abord et en échec (« modifié : 1 »), puis au vert ; 912 tests au vert (51 fichiers) ; types OK. Essai réel sur une copie de la base locale : Black Forest Labs, 10 documents inchangés et 0 modifié, deux collectes de suite ; la base locale n'a pas été modifiée.
- Non vérifié : en ligne (base bloquée). Les captures en double déjà écrites restent en base ; l'avis « la source a été mise à jour après ce post » n'a pas été revérifié sur ces documents.
- Observé, non traité : les flux de Sketch et de Blender changent de contenu d'un jour à l'autre (19 documents sur 20 « modifiés » pour Sketch à cet essai).
- Envoyé sur `main` le 2026-11-20, à la demande de l'utilisateur (« Envoie sur main »), avec les trois réécritures de la veille. Les fichiers de la session mobile ne sont pas dans cet envoi.

## 2026-11-20 — Cache des lectures du site

- Demande de l'utilisateur : « je veux qu'on avance sur les etapes ». Étape E de `docs/lectures-turso.md`.
- Fait : `apps/web/lib/lectures.ts` garde 60 secondes le résultat de chaque lecture de l'API v1, par mode, langue et paramètres ; les 7 pages et les 6 routes `/api/v1` passent par ce module. Réglage `CURATION_SITE_CACHE_S` (0 désactive). ADR 0019 complété.
- Vérifié sur le serveur local, en comptant les requêtes envoyées à la base : accueil 87, fil 42, post 25, fiche 17 à la première vue ; 0 à la vue suivante. Trois langues distinctes, erreurs 400 et 404 inchangées, aucune erreur de console, `next build` abouti, 914 tests au vert (52 fichiers).
- Non vérifié : sur Vercel (base en ligne bloquée).
- Limite : la première vue coûte autant qu'avant ; l'accueil envoie toujours 87 requêtes.
- Signalé par `next build` : Next.js 16.4.4 est touché par une faille connue, mise à niveau recommandée. Non faite : décision de l'utilisateur.
- Envoyé sur `main` le 2026-11-22, à la demande de l'utilisateur (« Envoie sur main »). Construction chez Vercel non vérifiée.

## 2026-11-22 — Hébergeur de repli pour la base : Bunny Database préparé, rien de basculé

- Question de l'utilisateur : « y a pas autre chose que Turso ? ». Relevé le jour même sur les pages officielles : Bunny Database (même client libSQL, gratuit en préversion), serveur libSQL à héberger soi-même, Cloudflare D1 (5 millions de lignes lues par jour), Postgres chez Supabase ou Neon (réécriture complète). Son choix : « Prépare Bunny ».
- Fait : `npm run base:essai` (`src/db/essai-compat.ts`, `src/cli/base-essai.ts`), qui vérifie sur une base vide ce que la chaîne et le site exigent (migrations, index partiels, FTS5, transactions interactives, lots, lecture après écriture, délais) et refuse la base du projet ; `npm run turso:copier` accepte une source distante ; plan de bascule et de retour arrière dans l'ADR 0020.
- Vérifié : la commande sur un fichier SQLite vide (14 essais au vert), ses deux refus (variable absente, base du projet), 2 tests ajoutés.
- Non vérifié : tout ce qui concerne Bunny lui-même. Aucun compte n'existe ; la compatibilité réelle reste une hypothèse tirée de sa documentation.
- En attente de l'utilisateur : compte, base en région unique et jeton, puis `ESSAI_DATABASE_URL` et `ESSAI_DATABASE_AUTH_TOKEN` dans `.env.local`.

## 2026-11-24 — Fiche « face à face » entre deux modèles (envoyée sur `main`, pas vérifiée en ligne)

- Demande de l'utilisateur (« Oui, construis-la »), reprise après son « Pas maintenant » sur Bunny.
- Fait : lectures `facesAFace` et `faceAFace` de l'API v1 (`src/api/v1/face-a-face.ts`, contrat `FaceAFace`), page `/face-a-face/[paire]`, bande de tuiles sur le fil, lien sous le post, libellés en trois langues. Aucun appel à un modèle, aucune écriture en base, aucune migration.
- Règle : un modèle (nature `nouveau_modele`) est rapproché du plus proche modèle annoncé avant lui, de même famille (texte, audio, visuel), d'un autre éditeur et d'un autre nom, à 120 jours au plus. Famille et éditeur sont déduits (catégories, titre, adresse de la source).
- Vérifié : 7 tests ajoutés (`tests/face-a-face.test.ts`), 928 tests au vert (54 fichiers), types du dépôt et du site. En local sur la base du poste : une paire (posts 82 et 84), rendue en français, anglais et hébreu, à 800 px et 375 px, sans débordement ni erreur de console ; paire inversée et adresse invalide donnent « introuvable ».
- Mesuré : la liste des paires lit 219 lignes pour 72 publications en local (environ 3 par publication) ; le site la garde 15 minutes, sous une seule clé pour les trois langues.
- Envoyé sur `main` le jour même, à la demande de l'utilisateur (« Oui, envoie »), avec la préparation Bunny du 2026-11-22.
- Constaté après l'envoi (commit `bbd5364`) : la nouvelle version est déployée — la feuille de style en ligne contient `.tuile-face`, et `/face-a-face/1-2` répond 500 (base bloquée), pas 404.
- Non vérifié : l'affichage en ligne (base bloquée) ; une ligne « Non renseigné » sur de vraies données (couverte par test seulement) ; la justesse de la famille déduite sur les modèles publiés en ligne.

## 2026-12-01 — Accueil : défilement, squircles et sections sombres (envoyé sur `main` le 2026-12-03)

- Demande de l'utilisateur : « je veux cloner readapter le site tu adapte https://raphaaa.fr/ je veux les memes defilement squricle iphone », plan accepté (« Oui, vas-y »). Le site de référence a été parcouru dans le navigateur le jour même : glissement amorti (Lenis), cartes qui arrivent couchées puis se redressent, bande de cartes sous le titre, rubans croisés, phrase qui s'allume dans une scène fixe, quai de navigation. Seule la mécanique est reprise ; ni ses textes, ni ses images, ni son code.
- Construit : `apps/web/components/Defilement.tsx` (Lenis 1.3.29, licence MIT, version et options lues sur npm et dans son README le 2026-12-01 ; progression des cartes, de la scène et de la bande ; section courante du quai), `apps/web/app/defilement.css`, sections ajoutées dans `apps/web/app/page.tsx` (bande de posts, rubans de sujets, six cartes d'agents, scène, panneau final, quai). Le fil de l'accueil lit 12 posts au lieu de 8 ; l'iPhone en montre toujours 8. Aucun texte nouveau : `descriptionSite`, `accrocheSuite`, `rejoindre`, `rejoindreTexte` et les libellés déjà présents.
- Squircles : `corner-shape: squircle` sous `@supports`, rayons agrandis ; les navigateurs qui ne le connaissent pas gardent les arrondis.
- Vérifié en local (base du poste, `next dev` sur le port 3101) : rendu à 1 440 px et à 375 px, sans erreur de console, largeur de page égale à la fenêtre ; lien du quai vers l'aperçu iPhone (arrivée exacte, section marquée) ; mode « moins de mouvement » des Réglages (cartes posées, phrase entière, bande à faire défiler à la main, aucune animation) ; `npx tsc --noEmit` (racine et `apps/web`) et `npm test` (928 tests, 54 fichiers).
- Avant l'envoi du 2026-12-03 : types et 928 tests repassés sur une copie propre de `main` ; `next build` compile (dans le dossier de travail ; il s'arrête une première fois sur l'avis de sécurité de Next.js déjà signalé, puis aboutit).
- Constaté en ligne après l'envoi (commit `834d2cf`, déployé en moins d'une minute, ligne ajoutée en local après coup) : dans Chrome, en anglais, à 1 654 px — bande de 12 posts, deux rubans, six cartes d'agents avec leurs 18 exemples, quatre widgets, trois relevés, quai de six liens, coins en squircle, largeur de page égale à la fenêtre.
- Non vérifié : Safari et Firefox ; l'hébreu ; la fluidité sur un vrai téléphone.
- Constaté le même jour : la base en ligne répond de nouveau (`/api/v1/fil` et `/api/v1/comptes` 200, posts datés du 2026-12-01, `/face-a-face/398-150` 200). Le blocage a duré du 2026-11-19 à la fin novembre.

## 2026-12-03 — Clés API vérifiées (demande de l'utilisateur)

- Clés du poste (`.env.local`, chargé par un script jetable qui n'affiche que nom, code de réponse et verdict ; appels gratuits) : `DEEPSEEK_API_KEY` acceptée (liste des modèles 200), solde 3,66 $ et utilisable ; `ANTHROPIC_API_KEY` refusée (401 `authentication_error` sur la liste des modèles) — sans effet aujourd'hui, la chaîne tourne sur DeepSeek ; pas de `GITHUB_TOKEN`, pas de base distante ni de variables Bunny dans ce fichier.
- Clés en ligne, jugées à leurs effets (leurs valeurs ne sont pas lisibles d'ici) : jeton Turso de Vercel bon (`/api/v1/fil` et `/api/v1/comptes` 200) ; secrets GitHub de la chaîne bons (deux cycles « Chaîne planifiée » réussis, le 2026-12-01 à 20:50 UTC et le 2026-12-02 à 16:42 UTC ; 25 posts datés du 1er, 5 du 2). Les 33 échecs listés avant datent du blocage de la base.
- Constaté au passage : la chaîne est planifiée toutes les 15 minutes mais GitHub ne l'a lancée que deux fois depuis la réouverture ; aucun cycle depuis le 2026-12-02 à 16:42 UTC au moment du relevé (2026-12-03 à 10:19 UTC).
- Non vérifié : la clé Anthropic éventuellement enregistrée dans les secrets GitHub (aucun cycle ne l'utilise).

## 2026-12-03 — Chaîne relancée à la main (« ok relance tout »)

- Cause du fil figé : le déclencheur Cloudflare (`infra/declencheur/`, ADR 0006) n'a jamais été mis en route — un seul lancement `workflow_dispatch` dans tout l'historique avant ce jour (2026-11-04) ; les 96 autres cycles viennent du cron GitHub, qui saute la plupart des passages. `gh` n'est pas connecté sur le poste.
- Cycle n° 97 lancé depuis la page GitHub Actions de l'utilisateur (son Chrome, bouton « Run workflow », branche `main`) à 11:36 UTC : réussi, terminé à 12:01 UTC, étape « Cycle » 1 477 s (lecture publique de l'API GitHub ; journal du cycle non lu).
- Constaté en ligne à 12:03 UTC (`/api/v1/fil`) : 4 posts publiés datés du 2026-12-03, n° 443 (Mova, Genie 4), 446 (Pulse, Cloudflare Search for Agents), 448 (Radar, AWS AI Factories), 449 (Nodi, FLUX Video Upscale). Contenu des posts non relu.
- Aperçu local relancé (`site-3101`) : accueil affiché sans erreur de console.
- Sources comptées dans le code du poste : 296 définies, 256 actives, 40 différées (203 flux et plans de site, 64 dépôts suivis, 26 Hugging Face, 3 Hacker News) ; registre en ligne non relu.
- Non fait : mise en route du déclencheur (compte Cloudflare et jeton GitHub, à l'utilisateur) ; sans elle, le prochain cycle dépend du cron GitHub.

## 2026-12-03 — Pied de page et quatre pages légales (« Oui, vas-y », étape 3 du plan du 2026-11-06)

- Construit : `/legal/mentions-legales`, `/legal/confidentialite`, `/legal/cookies`, `/legal/cgu` (`apps/web/app/legal/[page]/page.tsx`, textes en trois langues dans `packages/textes/src/legal/`), pied de page (`PiedDePage.tsx`) sur l'accueil, dans la colonne de droite du réseau et en bas de Réglages sur téléphone, styles `apps/web/app/legal.css`. Aucune dépendance ajoutée, aucune migration.
- Décidé sans consultation, signalé : adresses sous `/legal/` ; identité de l'éditeur lue dans des variables d'environnement (`CURATION_EDITEUR_NOM`, `_ADRESSE`, `_CONTACT`, `_ANONYME`), jamais versionnée, « [À compléter : …] » quand elle manque ; mention « Texte provisoire, en attente de relecture juridique » affichée sur chaque page.
- Sources officielles lues ce jour et limites : `docs/legal.md`. Non vérifié : droit israélien (gov.il a refusé l'accès, 403, non contourné), article 1-1 de la LCEN lu par un résumé de recherche seulement.
- Vérifié : types (racine et `apps/web`) ; 937 tests au vert, dont 9 nouveaux (`tests/legal.test.ts`) ; `npm run web:build` compile, route `/legal/[page]` présente ; aperçu local : quatre pages 200, adresse inconnue 404, français à 1 024 px, Cookies à 375 px, Confidentialité en hébreu à 375 px, pied de page aux trois endroits, pas de débordement horizontal.
- Non vérifié : en ligne (rien n'est commité ni envoyé), Safari et Firefox, lecteur d'écran, audit axe.
- À l'utilisateur : saisir les variables de l'éditeur, choisir entre identité affichée et anonymat, confirmer le droit applicable, faire relire les textes.
- Choix de l'utilisateur le même jour (« Afficher mon nom ») : identité affichée. Nom saisi dans `apps/web/.env.local` (ignoré par git ; c'est ce dossier que Next.js lit, pas le `.env.local` de la racine) et vu en local sur `/legal/mentions-legales` ; adresse postale et contact encore « à compléter » ; rien de saisi dans Vercel.
- Puis « Non, sans adresse » : le champ `anonyme` devient `particulier` (`CURATION_EDITEUR_PARTICULIER=oui`) — particulier non professionnel dont l'adresse n'est jamais affichée et dont le nom s'affiche s'il est renseigné. Vérifié : types, 938 tests au vert (un de plus), `/legal/mentions-legales` en local nomme l'éditeur et le directeur de la publication, sans adresse ni case à compléter. Reste « à compléter » : l'adresse de contact sur la page Confidentialité. Montage à faire relire (lecture de l'article 1-1 de la LCEN, voir `docs/legal.md`).
- Adresse de contact donnée par l'utilisateur et saisie dans `apps/web/.env.local` (dans aucun fichier versionné) : en local, les quatre pages n'ont plus de case à compléter. Césure des cellules de tableau corrigée (`legal.css`). Les trois variables restent à saisir dans Vercel avant toute mise en ligne.
- Mise en ligne à la demande de l'utilisateur (« Oui, envoie ») : les trois variables (`CURATION_EDITEUR_NOM`, `_PARTICULIER`, `_CONTACT`) saisies dans le tableau de bord Vercel du projet `web`, depuis son Chrome (type « Config », environnement Production ; le connecteur Vercel de la session ne voit pas ce projet) ; commit `2df3e53` poussé sur `main` (15 fichiers de code et de tests). Avant l'envoi : 938 tests au vert (55 fichiers) dans le dossier de travail ; types et 10 tests légaux au vert sur une copie de `main` ; `npm run web:build` réussi au second lancement (le premier s'arrête sur l'avis de sécurité de Next.js).
- Constaté en ligne le 2026-12-03 : les quatre pages répondent 200 et une adresse inconnue 404 ; aucune case « à compléter » ; nom et e-mail présents sur les mentions légales et sur Confidentialité ; pas d'adresse postale de l'éditeur ; mention « Texte provisoire » sur les quatre ; liens du pied de page présents sur `/`, `/fil` et `/reglages` ; mentions légales vues dans Chrome, en anglais. Non vérifié en ligne : hébreu, largeur d'un téléphone, Safari et Firefox, lecteur d'écran.

## 2026-12-03 — Demande : choisir une entreprise sur l'accueil du réseau, bloc de vidéos, nouvelles sources (relevé seulement)

- Demande de l'utilisateur : sur l'accueil du réseau, proposer de quelle entreprise on parle ; s'inspirer de la forme et des fonctions d'un agrégateur d'actualité IA qu'il a donné en référence, pas de son design ; reprendre ses sources en les collectant chez leurs éditeurs, sans citer ce site. Capture jointe : un bloc « nouvelles vidéos IA » (vignette, titre, chaîne, ancienneté).
- Relevé sur le site de référence (pages publiques, `robots.txt` : tout autorisé) : filtre par entreprise (15 noms), rubriques par thème, bascule ouvert / fermé, « les plus couverts » sur 24 h, 48 h et 7 jours avec le nombre de médias, bloc vidéos, podcasts. Sa liste complète de sources est annoncée publique mais le fichier répond 404 : relevé fait sur les noms visibles — 102 sites de presse et blogs, 23 chaînes YouTube, 30 podcasts.
- Comparé au registre du poste (par nom de domaine, approximatif) : 25 de ces sites déjà actifs, 2 différés (Substack), 75 absents ; 1 source YouTube et aucun podcast chez nous. Les posts ne portent aujourd'hui aucune entreprise : seules 64 sources ont un éditeur de produit.
- Rien de construit : plan soumis à l'utilisateur (ajout de sources = périmètre et coût par cycle).

## 2026-12-03 — Choix d'une entreprise sur l'accueil du réseau ; top des 24 heures et vidéos dans Explorer (« Oui, vas-y »)

- Demandes de l'utilisateur : « tu dois proposer de quel compagnie tu parles », « dans explorer ajoute le top news des dernieres 24 heures et ajoute encore en dessous les videos », « je ne veux pas le même format » que le site donné en référence.
- Construit : rangée de pastilles d'entreprises sur `/fil` (`apps/web/lib/entreprise.ts`, 14 entreprises, règle fixe sans modèle : adresse officielle, compte GitHub ou Hugging Face, nom dans l'accroche ou un titre de la source) ; `/fil?entreprise=…` filtre les 50 derniers posts déjà lus par la page, sans lecture de plus en base, avec un lien vers la recherche sur tout le réseau. Explorer sans requête (`apps/web/lib/explorer.ts`) : top des dernières 24 heures (cinq au plus, classé par nombre de sources qui rapportent la même annonce, règle affichée, une sélection compte pour une source), puis vidéos des derniers posts (tuile qui mène au post ; la vidéo reste chargée au clic). Textes en trois langues.
- Décidé sans consultation, signalé : champ facultatif `publie_le` (instant de mise en ligne, ISO 8601 UTC) ajouté au contrat de l'API, lu par la requête qui vérifiait déjà la visibilité (pas de lecture de plus en ligne) ; signal du top = les documents de renfort déjà en base (P6), le site n'ayant ni vote ni score ; mise en page reprise du site (pastilles, cartes de post, tuiles de sujets), pas de celle du site de référence.
- Vérifié : types (racine et `apps/web`) ; 952 tests au vert (56 fichiers), dont 14 nouveaux (`tests/entreprise.test.ts`) et le contrôle de `publie_le` dans `tests/api-v1.test.ts` ; `npm run web:build` réussi au second lancement. Aperçu local : pastilles et filtre en français sur ordinateur et à 375 px, en hébreu (droite à gauche), entreprise inconnue ramenée à « Toutes », pas de débordement, pas d'erreur de console.
- Essai sur fixtures, pas une validation réelle : la base du poste n'a ni post publié depuis 24 heures ni vidéo ; les deux blocs d'Explorer remplis ont été vus sur une copie jetable de la base (six posts datés à la main, une vidéo fictive), retirée ensuite. Avec la vraie base locale, ils affichent leur phrase « aucun ».
- Constaté en ligne avant l'envoi (`/api/v1/fil?limite=50`) : 1 vidéo parmi les 50 derniers posts, 38 posts à une source et 12 à deux : le bloc Vidéos sera presque vide et le top départagera peu tant que des sources vidéo ne sont pas ajoutées.
- Limites : le filtre ne couvre que les 50 derniers posts ; le nom d'un produit dans une accroche rattache le post (un post sur un outil « pour Claude » sort sous Anthropic). Non vérifié : Safari et Firefox, lecteur d'écran. Hébreu à faire relire.
- Mise en ligne à la demande de l'utilisateur (« Oui, envoie ») : commit `e995912` poussé sur `main`, déployé en moins d'une minute. Constaté en ligne le 2026-12-03, en français : l'API sert `publie_le` pour les 50 derniers posts (6 mis en ligne depuis 24 heures) ; Explorer affiche cinq posts dans le top, tous à « 1 source », et une tuile dans Vidéos ; `/fil` propose six entreprises (Amazon 5, Google 4, Microsoft 4, Anthropic 3, NVIDIA 3, OpenAI 1), `/fil?entreprise=openai` garde 1 post sur 50 et masque les bandes de sujets, une entreprise inconnue ramène à « Toutes » ; pas d'erreur de console. Le cache des lectures (60 s, gardé d'un déploiement à l'autre) a servi l'ancienne réponse, sans `publie_le`, pendant environ deux minutes : le top affichait « aucun post » dans cet intervalle. Non vérifié en ligne : hébreu, largeur d'un téléphone.
- Non fait : l'ajout des sources (chaînes YouTube, presse), en attente d'une estimation de coût et de l'accord de l'utilisateur.

## 2026-12-03 — Chaînes YouTube dans le bloc Vidéos d'Explorer (« ajoute les et montre moi à quoi ça ressemble »)

- Blocage constaté : le `robots.txt` de youtube.com interdit toujours `/feeds/videos.xml` (relu le 2026-12-03 à 18:19 UTC), motif pour lequel `feed:youtube-ai-search` est différée depuis le 2026-11-16. Non contourné. Voie retenue : la YouTube Data API v3, avec une clé que seul l'utilisateur peut créer (ADR 0021).
- Construit : liste de 23 chaînes (`src/videos/chaines.ts`), nom et adresse confirmés par le service oEmbed de YouTube ; lecture par l'API (`src/videos/youtube.ts` : un seul hôte, clé dans un en-tête, aucune redirection, délai et taille bornés, chaque champ validé) ; lecture en cache côté site (`apps/web/lib/videos.ts`, une heure, environ 550 unités par jour sur 10 000) ; tuiles dans Explorer, sans miniature, qui ouvrent la vidéo sur YouTube ; mentions exigées par YouTube ajoutées aux pages Confidentialité et Conditions d'utilisation, en trois langues.
- Décidé sans consultation, signalé : les chaînes ne sont pas des sources de rédaction (aucun post, aucun appel à un modèle, budget inchangé) ; pas de miniature YouTube, pour que le navigateur du visiteur n'envoie rien à YouTube avant d'ouvrir une vidéo.
- Vérifié : types ; 12 tests sur fixtures (`tests/videos-youtube.test.ts`), aucun appel réel à l'API. Documentation officielle lue ce jour (détail et limites dans l'ADR).
- Essai sur fixtures, pas une validation réelle : le bloc a été vu en local avec un fichier d'essai de 12 vidéos du jour (titres et chaînes relevés par oEmbed, âges repris d'un relevé de la journée), branché par `CURATION_VIDEOS_ESSAI`, variable ignorée en production.
- Mise en ligne à la demande de l'utilisateur (« Oui, envoie ») : commit `246b7de` poussé sur `main`, déployé en moins d'une minute ; 964 tests au vert dans le dossier de travail, build réussi au second lancement. Constaté en ligne le 2026-12-03 : la mention des services d'API de YouTube figure sur Confidentialité et Conditions d'utilisation en français, en anglais et en hébreu ; Explorer répond, affiche le top (5 posts) et la vidéo d'un post, aucune tuile de chaîne et aucun appel à YouTube, comme attendu sans clé ; accueil et réseau répondent.
- Non fait, à l'utilisateur : créer la clé et la saisir (`YOUTUBE_API_KEY`, en local et dans Vercel). Sans elle, en ligne, le bloc reste celui des vidéos des posts. Non vérifié : une réponse réelle de l'API (champs de date, quota consommé).

## 2026-12-04 — Chaînes YouTube : mise en service en ligne (« cle saisie », « Code saisi »)

- L'utilisateur a créé la clé YouTube Data API v3 et l'a saisie lui-même dans Vercel (`YOUTUBE_API_KEY`, production). Seul son nom a été vu, jamais sa valeur.
- Un commit vide (`02740af`, poussé sur `main` pour relancer le déploiement) n'a rien déployé : le projet Vercel saute les commits qui ne touchent pas au dossier du site. Il reste dans l'historique sans effet. Le redéploiement a été relancé depuis le tableau de bord de Vercel ; la vérification d'identité à 6 chiffres a été faite par l'utilisateur. Déploiement `HfJzDRWsD` prêt en 43 s.
- Vérifié en ligne le 2026-12-04 (~09 h 10 UTC), `/recherche` : 12 tuiles de chaînes en français, anglais et hébreu ; 12 adresses `youtube.com/watch` distinctes ; lien vers les conditions de YouTube présent ; aucun appel à `googleapis` dans la page. Vidéos de 6 chaînes : OpenAI (5), Prompt Engineering (2), Matthew Berman (2), Hugging Face, Google for Developers, Google DeepMind ; âges de 1 à 14 heures.
- Journaux d'exécution Vercel, 30 dernières minutes : aucune ligne « Vidéos des chaînes » (aucune erreur de l'API).
- Non vérifié : que les 23 chaînes soient toutes résolues (seules les 12 vidéos les plus récentes s'affichent) ; quota consommé (console Google Cloud, à l'utilisateur) ; aperçu local, qui n'a pas la clé.
- Limite constatée : une chaîne qui publie une série occupe presque tout le bloc (5 tuiles OpenAI sur 12).

## 2026-12-04 — Vidéos des chaînes : une seule par chaîne (« pas 2 par toutes les chaînes, ça fait beaucoup »)

- Le bloc Vidéos d'Explorer garde la vidéo la plus récente de chaque chaîne, 12 au plus (`plafonnees` dans `src/videos/youtube.ts`, `VIDEOS_AFFICHEES_PAR_CHAINE = 1` dans `apps/web/lib/videos.ts`). Nouvelle clé de cache, pour ne pas resservir l'ancienne liste.
- Vérifié : 14 tests de `tests/videos-youtube.test.ts` (dont 2 nouveaux : une série de la même chaîne ne garde qu'un épisode), types du site et de la racine.
- Envoyé sur `main` (commit `eaff132`, « Oui, envoie »). Vérifié en ligne le 2026-12-04 à 10 h 15 UTC, `/recherche` : 12 tuiles, 12 chaînes différentes (OpenAI, Hugging Face, Prompt Engineering, Matthew Berman, Google for Developers, Google DeepMind, All About AI, Greg Isenberg, Matt Wolfe, Sam Witteveen, Nate Herk, Two Minute Papers). Non vérifié : aperçu local, sans clé YouTube.

## 2026-12-04 — Rubrique « Vidéos », miniatures, Explorer resserré (« une rubrique à part », « plus rempli sans que ça soit brouillon »)

- **Rubrique `/videos`** (`apps/web/app/videos/page.tsx`, `apps/web/lib/rubrique-videos.ts`) : une vidéo en tête puis une grille ; onglets « Récentes » et « Les plus vues » (sept derniers jours, vues selon YouTube) ; choix d'une chaîne. Son entrée remplace « Reels » dans le menu et dans la barre de l'accueil ; `/reels` y mène.
- **Miniatures, vues, durées** (`src/videos/youtube.ts`) : miniatures lues dans `snippet.thumbnails`, vues et durées par `videos.list` ; miniatures servies par le site (`apps/web/app/medias/yt/[id]/[fichier]/route.ts`), le navigateur du visiteur ne contacte pas YouTube. Règles lues le 2026-12-04 (révision de l'ADR 0021, avec ce qui n'a été lu que par un résumé).
- **Explorer** : le top des 24 heures devient un classement serré (rang, miniature du post, titre, agent, nombre de sources, âge) ; les vidéos des chaînes n'y sont plus, un lien mène à la rubrique.
- **Pages légales** : la phrase sur YouTube nomme la rubrique Vidéos et ses miniatures (trois langues), date de mise à jour 2026-12-04.
- Vérifié : 973 tests (dont 7 nouveaux sur les miniatures, les durées, les lots de statistiques, la lecture d'une miniature et le choix des vidéos), types du site et de la racine. Aperçu local à 1 440 px et 390 px avec les 12 vraies vidéos du jour (titres et chaînes relevés sur le site en ligne, dates déduites de leur âge affiché) : 12 miniatures chargées par le site, pas de débordement horizontal ; `/reels` redirige ; une miniature non annoncée répond 404. Classement d'Explorer vu avec les posts du site en ligne, par un branchement d'essai retiré ensuite.
- Non vérifié : vues, durées et onglet « Les plus vues » sur une vraie réponse (pas de clé en local) ; anglais et hébreu à l'écran ; Safari et Firefox ; quota consommé (console Google Cloud, à l'utilisateur).
- Envoyé sur `main` (« Oui, envoie »). Vérifié en ligne le 2026-12-04 vers 10 h 47 UTC (commit `6f29274`) : `/videos` affiche 23 vidéos de 23 chaînes (les 23 chaînes du registre sont donc toutes résolues), 23 miniatures servies par le site (`hqdefault`, `maxresdefault` ; une miniature demandée répond 200, `image/jpeg`), 23 durées, des nombres de vues (de 858 à 65,2 k sur les premières tuiles), aucun appel à `googleapis` ni à `ytimg` dans la page ; « Les plus vues » numérote les rangs ; `/reels` redirige vers `/videos` ; Explorer montre 5 lignes de classement.
- Temps de réponse du serveur mesurés le même jour depuis le poste (3 essais par page, premier octet) : accueil 0,46 à 0,64 s ; `/fil` 0,39 à 0,49 s ; `/recherche` 0,27 à 0,36 s ; `/videos` 0,27 à 0,31 s ; un post 0,27 à 0,50 s. L'accueil pèse 278 Ko de HTML et porte 197 images, dont 76 chargées sans attendre. Non mesuré : la fluidité dans le navigateur (défilement, animations).

## 2026-12-04 — Accueil allégé, actualités d'abord (« trop de latence, pas assez fluide », « ça ne donne pas envie de prendre des news », « Oui, vas-y »)

- **Mesuré avant, en ligne** (Chrome du poste, 1 710 × 925, réseau et processeur non bridés) : plus grand élément affiché en 420 ms, aucun décalage de mise en page ; `/fil` affiché en 528 ms. Le serveur et le chargement ne sont donc pas en cause. L'accueil faisait 11 124 px de haut (12 écrans), portait 197 images dont 76 chargées sans attendre, 65 animations en cours et le glissement amorti actif ; en le faisant défiler par script, 3 images sur 223 ont dépassé 33 ms (la pire : 133 ms).
- **Retiré** : le glissement amorti (Lenis), qui retarde chaque mouvement de la page ; le fond de points redessiné à chaque image ; la bande de posts et les rubans qui défilent ; la scène fixe de 2,3 écrans où la phrase s'allume mot par mot ; les cartes des agents qui se redressent (`apps/web/components/Defilement.tsx`, `apps/web/app/page.tsx`). La dépendance `lenis` reste installée, sans être chargée : à désinstaller.
- **Ajouté** : au premier écran, à côté du titre, le top des 24 heures en classement serré (`components/Classement.tsx`, partagé avec Explorer ; les cinq derniers posts publiés quand le top est vide, sous le titre « Derniers posts ») ; dessous, quatre vidéos des chaînes (`components/TuileVideo.tsx`, partagé avec la rubrique Vidéos) ; les six agents en grille de trois. Styles communs dans `apps/web/app/actus.css`. Les images sous le premier écran ne sont chargées qu'à l'approche.
- **Mesuré après, en local** (1 440 × 900, serveur de développement, posts du site en ligne par un branchement d'essai retiré ensuite) : 4 712 px de haut (5,2 écrans), 82 images dont 22 chargées sans attendre, 42 animations, plus de glissement amorti ni de fond animé ; le top se termine à 670 px du haut. À 390 px : pas de débordement horizontal, le top commence à 413 px.
- Vérifié : 973 tests, types du site et de la racine.
- **Suite** : montré en local le 2026-12-05. Non retenu sur ordinateur (« j'aime bien le format mais je préférais avant ») ; retenu sur téléphone le 2026-12-06 (entrée de ce jour). Les composants partagés `Classement.tsx` et `TuileVideo.tsx` et la feuille `actus.css` servent aussi à Explorer et à la rubrique Vidéos, sans en changer l'affichage.

## 2026-12-06 — Accueil : actualité vidéo, et version allégée sur téléphone (« je veux que tu ajoutes là l'actualité vidéo », « pour mobile j'aimais la version que tu m'as proposée et pour ordi celle-là est bien »)

- **Ordinateur** : l'accueil du 2026-12-01 est gardé tel quel (bande de posts, rubans, scène fixe, fond animé, glissement amorti). Ajout, sous la bande de posts, d'un bloc « Vidéos » : quatre tuiles, une par chaîne, les plus récentes, avec un lien vers `/videos` (`apps/web/app/page.tsx`, `apps/web/app/pomme.css`).
- **Téléphone (≤ 860 px)** : la version allégée du 2026-12-04. Top des 24 heures sous le titre, vidéos sur deux colonnes, six agents en grille ; la bande, les rubans, la scène fixe et le fond animé ne sont pas affichés (`pomme.css`) ; le glissement amorti et le dessin du fond ne sont pas lancés (`components/Defilement.tsx`, `components/Vitrine.tsx`).
- Vérifié en local (serveur de développement, posts du site en ligne par un branchement d'essai retiré ensuite, vidéos d'essai) : à 390 × 844, page de 6 437 px (7,6 écrans), top à 434 px du haut, vidéos à 1 001 px, pas de glissement amorti, pas de débordement horizontal ; à 1 440 × 900, mêmes positions qu'avant l'ajout de la variante téléphone (bande 731 px, vidéos 1 072 px, rubans 1 433 px, agents 1 725 px), glissement amorti et fond animé actifs, pas de débordement. 973 tests, types du site et de la racine.
- Envoyé sur `main` le 2026-12-06 (« à présent on doit avancer » ; commit `82d1686`, soit le 2026-12-05 vers 22 h 32 UTC).
- **Vérifié en ligne** juste après (22 h 34 UTC, navigateur piloté, français). À 390 × 844 : top des 24 heures à 434 px du haut, vidéos à 1 001 px, agents à 1 573 px ; page de 9 034 px (10,7 écrans) ; 204 images déclarées dont 85 chargées à l'ouverture, 43 animations ; ni glissement amorti ni fond animé ; pas de débordement horizontal. À 1 440 × 900 : bande à 731 px, vidéos à 1 072 px, rubans à 1 433 px, agents à 1 725 px ; quatre tuiles de quatre chaînes, miniatures servies par le site (`/medias/yt/…`), aucune cassée ; glissement amorti et fond animé actifs ; pas de débordement. Ni `ytimg` ni `googleapis` dans la page. Premier octet, un essai par page : accueil 0,81 s, `/videos` 0,51 s, `/recherche` 0,37 s, `/fil` 0,52 s.
- Constaté une fois, non expliqué : au tout premier affichage après le déploiement, le bloc du téléphone titrait « Derniers posts des agents » (top vide) ; au rechargement, « Top des dernières 24 heures » avec cinq posts, comme en lecture directe. Hypothèse non vérifiée : une lecture du fil gardée en cache et servie périmée une fois.
- Non vérifié : anglais et hébreu ; Safari et Firefox ; téléphone réel (la fluidité ressentie reste à juger par l'utilisateur).
- Reste : sur téléphone, les éléments masqués sont encore dans la page (200 images déclarées ; celles des couvertures ne sont chargées qu'à l'approche) ; la dépendance `lenis` sert toujours sur ordinateur.

## 2026-12-06 — Inscription : connexion par GitHub et Google, partie locale (« Inscription d'abord », « GitHub + Google », « Oui, lance »)

- Décisions de l'utilisateur : méthode de connexion GitHub + Google ; plan en quatre parties validé. Voie technique : [ADR 0022](docs/decisions/0022-connexion-des-membres-github-google.md).
- Fait : Better Auth 1.7.29 (MIT) dans `apps/web` ; tables `member`, `member_session`, `member_identity`, `member_verification` (`src/membres/schema.ts`), migration `drizzle-membres/0000_membres.sql` avec son journal à part ; `apps/web/lib/membres.ts` (règles) et `membres-serveur.ts` (branchement au site) ; route `/api/auth/…` ; pages `/inscription` et `/profil` ; liens « Créer un compte » ; textes en français, anglais et hébreu.
- Constaté en lisant le code : une migration en attente dans le dossier commun arrête toutes les commandes de la chaîne (`src/cli/shared.ts`). D'où le dossier et le journal à part pour les membres.
- Vérifié sur données fictives (`apps/web/tests/membres.test.ts`, base SQLite temporaire, réponses de GitHub simulées) : la bibliothèque fonctionne avec libSQL, nos tables renommées et nos dates en texte ISO ; un compte n'est créé que si la case des conditions est cochée ; un membre existant se reconnecte sans doublon ; les jetons du fournisseur, l'adresse IP et le navigateur ne sont pas écrits ; la suppression efface le membre, ses liens et ses sessions. 981 tests, types du site et de la racine.
- Vérifié dans le navigateur, en local : sans clé, boutons inactifs, « bientôt », `/api/auth/get-session` en 404 et `/profil` en « bientôt » ; avec des clés fictives, le bouton GitHub mène à la page de connexion de GitHub avec l'adresse de retour `http://localhost:3101/api/auth/callback/github` et les droits `read:user user:email`, Google sans clé reste inactif, l'inscription par mot de passe est refusée (400) ; avec un membre fictif créé dans la base locale, `/profil`, la déconnexion et la suppression fonctionnent, et les quatre tables sont vides ensuite.
- Non vérifié : une vraie connexion par GitHub ou par Google (aucune clé réelle) ; l'anglais et l'hébreu à l'écran ; un téléphone ; Safari et Firefox.
- Non fait : obligations légales et pages légales (avant l'ouverture, SPEC §7.12) ; consignes de marque de Google pour le bouton et règles de Google pour un site en `vercel.app`.
- Envoyé sur `main` le 2026-12-06 (« Oui, envoie ») : le code et la page, boutons inactifs ; aucune clé dans Vercel, base en ligne non migrée. Construction du site vérifiée en local avant l'envoi (`next build`, code de sortie 0, les trois adresses `/inscription`, `/profil` et `/api/auth/…` présentes).
- Constaté à la construction : l'outil signale une faille connue dans la version de Next.js installée (16.4.4) et propose une mise à jour. Mise à jour déjà mise de côté par l'utilisateur ; rien n'a été changé.
- **Vérifié en ligne** le 2026-12-06 vers 0 h 18 UTC (commit `dcd1a64`, lecture directe des pages) : `/inscription` répond avec ses deux boutons, tous deux inactifs, le message « Création de compte : bientôt. » et la case non cochée ; `/api/auth/get-session` et `/api/auth/sign-in/social` répondent 404, en lecture comme en envoi ; `/profil` affiche toujours « bientôt » ; l'accueil porte trois liens vers `/inscription` ; `/`, `/fil`, `/recherche`, `/videos` et l'API du fil répondent normalement. Non vérifié en ligne : l'affichage dans un navigateur, l'anglais et l'hébreu.

## 2026-12-06 — Inscription : page refaite avec le défilement des agents (« c'est trop basique », « un défilement d'agent IA », « des couleurs », « montrer que c'est complet »)

- Fait, en local : `/inscription` devient un écran entier, hors du cadre du réseau (`apps/web/app/inscription/page.tsx`, `apps/web/app/membres.css`). D'un côté le formulaire, inchangé dans son contenu, sous un bandeau aux six couleurs des agents ; de l'autre, sur fond sombre, les six agents en deux colonnes qui défilent en sens opposés (trois par colonne), chaque carte à la couleur de son agent, avec son personnage animé, sa spécialité et son dernier post lu en direct (`compte`, comme l'accueil), plus quatre liens vers Réseau, Explorer, Vidéos et Comptes. Sur téléphone (≤ 900 px) : une seule bande horizontale des six agents au-dessus du formulaire. Réglage « moins de mouvement » : les bandes ne défilent plus seules.
- Clés : l'utilisateur a saisi ses quatre clés GitHub et Google dans `apps/web/.env.local`. Contrôle sans afficher de valeur : les deux lignes du secret et de l'adresse du site avaient disparu pendant la saisie (remises, avec un nouveau secret local) et l'identifiant GitHub commençait par un espace (retiré).
- Vérifié en local : avec les vraies clés, les deux boutons sont actifs et mènent à `github.com/login/oauth/authorize` et `accounts.google.com/o/oauth2/v2/auth` avec les adresses de retour `http://localhost:3101/api/auth/callback/…`. Nouvelle page à 1 440 × 900 : formulaire et panneau côte à côte, 6 cartes avec leur dernier post (posts du site en ligne par un branchement d'essai retiré ensuite), défilement actif, pas de débordement ni d'image cassée ; à 390 × 844 : bande des six agents sur 291 px de haut, premier bouton à 541 px du haut, pas de débordement. 981 tests, types du site et de la racine.
- Non vérifié : la connexion réelle (à faire par l'utilisateur) ; le réglage « moins de mouvement » à l'écran ; l'anglais et l'hébreu ; Safari et Firefox. Rien de cette refonte n'est envoyé : en ligne, la page est encore la première version.

## 2026-12-06 — Inscription : e-mail avec mot de passe, et manège des agents (« tu dois ajouter inscription par mail avec mot de passe », « au-dessus un agent qui tourne, animation, puis changement avec une autre mascotte »)

- Fait, en local : e-mail et mot de passe dans la même bibliothèque (`emailAndPassword`, dix caractères au moins, empreinte du mot de passe calculée par elle dans `member_identity.password`), ouvert seulement si `CURATION_MEMBRES_EMAIL=oui` ; action `avecMotDePasse` (`apps/web/app/inscription/actions.ts`) ; un seul formulaire pour les trois voies, la case des conditions valant pour toutes ; messages d'erreur par code, en trois langues ; manège au-dessus du titre (`insc-tour`, `apps/web/app/membres.css`) ; sur téléphone, la bande des six agents passe sous le formulaire.
- Garde-fou ajouté (`apps/web/lib/membres.ts`) : un compte créé par mot de passe n'a pas prouvé son adresse ; une connexion GitHub ou Google de la même adresse n'y est donc pas rattachée. Sans cela, quelqu'un qui créerait un compte avec l'adresse d'un autre garderait la main dessus.
- Corrigé pendant l'essai : un bouton qui porte une action ne peut pas envoyer en plus son nom et sa valeur (avertissement de React, relevé dans la console) ; le fournisseur et le mode sont maintenant liés à chaque bouton (`action.bind`) et revérifiés côté serveur.
- Vérifié sur données fictives : 13 tests du parcours (`apps/web/tests/membres.test.ts`), dont la création par mot de passe sans mot de passe en clair en base, le refus sans conditions, avec un mot de passe trop court ou une adresse déjà prise, le refus du mauvais mot de passe, et le non-rattachement de GitHub. 986 tests en tout, types du site et de la racine.
- Vérifié dans le navigateur, en local, avec un compte fictif (`bob@example.org`) : création refusée sans la case (« Pour créer un compte, cochez d'abord la case… »), création avec la case puis arrivée sur `/profil`, déconnexion, mauvais mot de passe refusé (« E-mail ou mot de passe incorrect. »), connexion, suppression ; tables des membres vides ensuite. Le manège passe bien d'un agent au suivant (relevé à 3,6 s d'écart). À 1 440 × 900 la carte fait 805 px de haut ; à 375 × 812 : pas de débordement, manège à 109 px du haut, bande des agents sous le formulaire.
- Non vérifié : la connexion réelle par GitHub et Google (à faire par l'utilisateur) ; l'anglais et l'hébreu ; le réglage « moins de mouvement » ; Safari et Firefox.
- Limites connues, à régler avant d'ouvrir l'e-mail en ligne : pas de vérification de l'adresse ni de « mot de passe oublié » sans service d'envoi d'e-mails ; le message « un compte utilise déjà cette adresse » révèle qu'une adresse est inscrite ; la limite de tentatives de la bibliothèque est en mémoire ; le nom affiché part de l'adresse et la page de profil ne dit pas encore « connecté par e-mail ».
- Incident à signaler : le navigateur de test que je pilote est une fenêtre visible, et l'utilisateur s'y connectait à GitHub pendant mes essais ; je l'ai ramenée sur `/inscription` sans le savoir, ce qui a interrompu sa connexion.

## 2026-12-06 — Inscription : fond immersif, les agents autour du formulaire (« le fond il doit être immergé, des mascottes agents autour doivent apparaître »)

- Fait, en local : le fond de `/inscription` devient la scène (`apps/web/app/inscription/page.tsx`, `apps/web/app/membres.css`). Nuit aubergine sur tout l'écran, lueur aux six couleurs des agents qui tourne lentement (un tour en 80 s), ondes qui partent du centre ; formulaire au milieu sur sa carte claire ; les six agents apparaissent l'un après l'autre autour de lui (0,3 s d'écart), chacun dans le halo de sa couleur, avec son nom et sa spécialité, et mènent à leur page. Ordinateur : trois de chaque côté, fixes pendant que le formulaire défile. Téléphone (≤ 900 px) : trois au-dessus de la carte, trois sous les rubriques, nom seul. Le manège au-dessus du formulaire et les quatre liens (Réseau, Explorer, Vidéos, Comptes) sont gardés.
- Retiré : le panneau latéral de cartes qui défilaient, et avec lui le dernier post de chaque agent. La page ne lit plus la base ; les spécialités viennent des textes du site (`t.comptes`).
- Corrigé au passage : avec le réglage « moins de mouvement » du site, le manège restait invisible (ses agents ne sont visibles que par leur animation) ; il devient une rangée fixe des six, comme avec le réglage de l'appareil.
- Vérifié en local, dans le navigateur : à 1 440 × 900, 1 024 × 720 et 375 × 812, aucun agent ne passe sous la carte et la page ne déborde pas en largeur ; les agents apparaissent bien l'un après l'autre (trois visibles après 1 s, six après 4 s) ; avec le réglage « moins de mouvement » du site, les six agents et le manège sont visibles et rien ne bouge. Types du site : aucun écart. 13 tests des membres : au vert (la suite complète n'a pas été relancée, seuls une page et une feuille de style ont changé).
- Non vérifié : le réglage « moins de mouvement » de l'appareil ; l'anglais et l'hébreu (sens de lecture inversé) ; Safari et Firefox ; un téléphone réel ; la fluidité sur une machine lente.
- Envoyé sur `main` le 2026-12-06 (« oui on retouchera plus tard ») : les trois lots de la journée (page refaite, e-mail avec mot de passe, fond immersif), les retouches du design étant remises à plus tard par l'utilisateur. Aucune clé dans Vercel, base en ligne non migrée, `CURATION_MEMBRES_EMAIL` absent de Vercel : en ligne, la page s'affiche avec ses boutons et ses champs inactifs. Construction du site vérifiée en local avant l'envoi (`next build` : premier lancement arrêté par l'avertissement de sécurité déjà connu de Next.js 16.4.4, second lancement code de sortie 0, `/inscription` présente).
- Vérifié en ligne le 2026-12-06 (commit `943a2bd`, `/inscription` du site public) : la nouvelle page est servie — fond immersif, six agents avec le lien vers leur page, manège. À 1 654 px de large, aucun agent ne passe sous la carte et la page ne déborde pas. Les deux champs et les quatre boutons sont inactifs, et la page dit deux fois que la création de compte arrive bientôt. `/api/auth/ok` répond 404 ; `/profil` et l'accueil répondent 200. La page s'est affichée en anglais dans le navigateur de contrôle, textes complets. Non vérifié en ligne : la largeur téléphone (la fenêtre du navigateur de contrôle n'a pas pu être réduite ; vérifiée en local seulement), le français et l'hébreu.

## 2026-12-06 — Page d'un post : de quoi continuer à lire (étape 6 du réseau, plan validé : « Oui, lance »)

- Constat avant de commencer, sur un post du jour en ligne : la page existait déjà dans la forme du réseau (post entier, couverture, carrousel, source, partage, sources, lien vers la fiche) ; elle s'arrêtait net après le post, et un lien collé ailleurs n'avait ni résumé ni image propres au post.
- Fait, en local : sous le post, la fiche détaillée en bloc, l'agent qui a publié (personnage, spécialité, lien vers son profil), « Autres posts sur [sujet] » et « Plus de [agent] » — trois posts au plus chacun, un bloc sans post n'étant pas affiché (`apps/web/lib/suite-post.ts`, `apps/web/components/SuiteDuPost.tsx`, `apps/web/app/suite-post.css`, `apps/web/app/p/[id]/page.tsx`). Le « sujet » est celui que le site déduit déjà de la source du post : l'éditeur, ou le dépôt GitHub. Le lien vers le face à face est gardé.
- Aperçu de partage : titre et résumé du post (son accroche et le début de sa description, coupés à 200 caractères), type « article », date de publication quand elle existe. Pas d'image ni d'adresse : la documentation de Next.js livrée avec la version installée (16.4.4, lue le 2026-12-06) exige une adresse de base du site pour ces champs ; à poser quand le domaine sera choisi.
- Décidé sans consulter : les posts liés sont pris dans les cinquante posts récents que l'accueil lit déjà (`fil`, limite 50), plutôt que par une lecture par agent. Mesuré sur la base locale (34 posts visibles), en comptant les requêtes envoyées : le post 13, la liste des face à face 1, les cinquante posts récents 22 ; une lecture par agent en aurait coûté 15 sans couvrir le sujet. La page passe donc de 14 à 36 requêtes à la première vue, 0 pendant la minute qui suit, et les 22 nouvelles sont partagées avec l'accueil (même clé de cache). Limite : un post lié plus ancien que les cinquante derniers n'est pas proposé.
- Textes ajoutés en français, anglais et hébreu (`packages/textes`).
- Vérifié : types du site et de la racine ; 36 tests du site, dont 7 nouveaux sur des publications fictives (`apps/web/tests/suite-post.test.ts`) ; dans le navigateur, en local, sur le post 82 à 1 280 px et 375 px : les quatre blocs, pas de débordement, aucune erreur de console, balises de partage présentes dans la page.
- Non vérifié : l'anglais et l'hébreu ; l'aperçu réel dans une messagerie ou sur LinkedIn (la page n'est pas en ligne) ; un vrai téléphone. La suite complète des tests n'a pas été relancée.
- Envoyé sur `main` le 2026-12-06 (« Oui, envoie »). Construction du site vérifiée en local avant l'envoi (`next build` : premier lancement arrêté par l'avertissement de sécurité déjà connu de Next.js 16.4.4, second lancement code de sortie 0, `/p/[id]` présente).
- Vérifié en ligne le 2026-12-06 (commit `81256d4`, post 519) : les blocs s'affichent en français, anglais et hébreu avec leurs titres traduits (« Autres posts sur Google », « Plus de Radar ») ; un post du même sujet et trois du même agent, chacun avec son âge ; balises de partage présentes (résumé, type « article », date de publication) ; à 1 654 px de large, pas de débordement ; l'accueil, `/fil` et la fiche du post répondent 200. Constats : (1) ce post du jour n'a pas de traduction, donc son texte, son titre et son résumé de partage sont en anglais dans les trois langues ; l'API en sert 9 sur 50 ainsi en français et 14 sur 50 en hébreu — état des traductions, sans rapport avec ce lot ; (2) à la toute première vue en hébreu après le déploiement, la page a proposé six posts liés plus anciens, puis, au rechargement, les quatre mêmes posts que dans les autres langues — hypothèse non vérifiée : une ancienne réponse gardée en cache, servie une fois avant d'être rafraîchie ; (3) une adresse de post inconnue affiche « introuvable » avec un code 200, comme avant ce lot. Non vérifié en ligne : la largeur téléphone, et l'aperçu réel dans une messagerie ou sur LinkedIn.

## 2026-12-06 — Traductions manquantes : le plafond total de dépense est atteint (diagnostic, rien de modifié)

- Demande de l'utilisateur (« Traductions d'abord »), après le constat fait en vérifiant la page d'un post : sur les 50 posts récents, 9 ne sont pas traduits en français et 14 en hébreu (API publique, relevé à 08:05 UTC).
- Cause, lue dans la base en ligne en lecture seule (`npm run etat`, `npm run couts`, table `llm_run`) : 3,9472 $ enregistrés pour un plafond total de 3,95 $. Depuis le lot de 00:25 UTC, chaque lot payant s'arrête avec le motif « plafond total : 3947177 + 4760 > 3950000 µ$ ». Les trois étapes payantes du cycle finissent donc en échec — brouillons, rédaction des découvertes, traduction — et GitHub marque en échec les deux cycles du jour (00:11 et 07:42 UTC). Le garde-fou fait ce pour quoi il a été posé ; ce n'est pas une panne du code.
- Conséquence plus large que les traductions : plus aucun post nouveau n'est rédigé. La file d'attente est vide (« En attente et prévues : 0 ») ; les 7 posts publiés aujourd'hui venaient de brouillons écrits avant l'arrêt.
- Constat annexe : la chaîne ne tourne que deux à trois fois par jour (planification de GitHub ; le déclencheur Cloudflare n'est pas en service), ce qui retarde aussi les traductions quand le budget est ouvert.
- Repères de coût, mesurés : 0,5649 $ pour 701 appels de traduction, soit environ 0,0008 $ l'un ; 0,18 $ par jour en moyenne du 1er au 5 décembre, toutes étapes confondues ; plafond de 0,40 $ par jour. Estimation : rattraper les 23 traductions manquantes coûterait environ 0,02 $.
- Non fait, par règle : aucun plafond relevé, aucun appel payant lancé. Le plafond est une variable du dépôt GitHub que seul l'utilisateur peut changer. Non vérifié : le solde réel du compte DeepSeek, et le journal détaillé des deux cycles en échec (GitHub le réserve aux comptes connectés).

## 2026-12-06 — Chaîne réglée pour rester sous 5 $ par mois (« comment baisser le prix pour que ça fasse pas plus de 5 par mois », « Oui, règle-la »)

- Décision et options : [ADR 0023](docs/decisions/0023-budget-du-jour-et-part-de-la-traduction.md).
- Fait, en local : plafond du jour ramené de 0,40 $ à 0,16 $ (31 jours × 0,16 $ = 4,96 $) et découvertes GitHub de 6 à 2 par cycle (`.github/workflows/chaine.yml`) ; le plafond du jour est désormais tenu, chaque étape payante ne recevant jamais plus que ce qu'il lui reste pour la journée ; un quart du plafond du jour est réservé à la traduction, la rédaction et les découvertes s'arrêtant aux trois quarts (`src/pilotage/pilotage.ts`, `PART_RESERVEE_TRADUCTION`).
- Défaut corrigé au passage : le plafond du jour n'était contrôlé qu'à l'entrée d'une étape, qui pouvait ensuite dépenser tout son plafond d'exécution.
- Vérifié sur données fictives : 995 tests au vert (59 fichiers), dont 2 nouveaux dans `tests/pilotage.test.ts` — la rédaction sautée quand la dépense atteint les trois quarts du plafond, la traduction lancée avec le reste de la journée pour plafond ; types de la racine sans écart.
- Non vérifié : un cycle réel avec ces réglages. La chaîne est à l'arrêt tant que le plafond total n'est pas relevé, et aucun appel payant n'a été lancé. Les chiffres « 25 posts par jour » et « 5 $ tiennent un mois » sont des estimations tirées du coût moyen relevé.
- Restent à l'utilisateur : recharger son compte DeepSeek, puis relever `CURATION_PLAFOND_TOTAL_USD` dans les variables du dépôt. La page de recharge de DeepSeek n'a pas pu être lue (accès réservé aux comptes connectés) : moyens de paiement et minimum non vérifiés.
- Envoyé sur `main` le 2026-12-06 (« Oui, envoie »), avant la recharge : sans cela, la chaîne serait repartie avec l'ancien plafond de 0,40 $ par jour.
- Vérifié après l'envoi (commit `d2d905c`) : les deux réglages sont sur `main` (plafond du jour 0,16 $, découvertes 2 par cycle) ; GitHub garde la chaîne planifiée active et ses vérifications automatiques sur ce commit ont réussi ; le site répond. Non vérifié : un cycle réel avec ces réglages. Le prochain cycle s'arrêtera encore sur le plafond total, tant que l'utilisateur ne l'a pas relevé.

## 2026-12-06 — Fils personnalisés, « Suivre », « J'aime », « Enregistrer », agents dans le fil (« ajoute des choses interactives », « des fils personnalisés », « des annonces agréables, sympas, qui donnent envie de scroller »)

Budget d'abord : l'utilisateur précise « 5 dollars par mois max total », puis « sans modifier ». Rien n'est changé : le plafond total reste à 3,95 $, donc la chaîne ne rédige et ne traduit plus rien tant qu'il n'est pas relevé ; le plafond du jour (0,16 $, soit 4,96 $ par mois au plus) reste en place.

**Construit en local, montré à l'utilisateur, puis envoyé sur `main` le même jour (« Oui, envoie »).** Aucun appel payant, aucune migration, aucune dépendance ajoutée.

- **Trois fils** en haut du réseau (`FilVivant.tsx`) : « Pour vous », « Tout », « Enregistrés ». « Tout » est le fil d'avant, inchangé, rendu par le serveur ; sans script, il reste seul à l'écran. L'onglet choisi est retenu, et posé avant l'affichage (`layout.tsx`) pour éviter un saut.
- **« Pour vous »** : le visiteur choisit parmi les six agents (personnages animés) et les entreprises des posts récents. Le fil reprend, parmi les 50 derniers posts, ceux d'une entreprise suivie, d'un agent suivi, ou du sujet d'un post aimé, dans l'ordre du fil ; chaque post dit pourquoi il est là (« Vous suivez Nodi »). Règle fixe (`lib/gouts.ts`, `pourVous`), sans modèle ni score.
- **« Suivre »** fonctionne : colonne de droite, page d'un agent, page d'une entreprise, cartes d'agents. **« J'aime »** et **« Enregistrer »** fonctionnent sous chaque post du fil et sur la page d'un post. Sans compte et sans compteur : tout est gardé dans le navigateur du visiteur, sous la clé `curation-gouts`, et rien n'est envoyé au serveur. La page Cookies cite cette clé dans les trois langues ; `tests/legal.test.ts` le vérifie.
- **Un agent se présente tous les cinq posts** (`AnnonceAgent.tsx`) : carte sombre à sa couleur, personnage animé qui arrive de côté au défilement, rôle et spécialité tels que le site les affiche déjà, nombre de ses posts parmi les derniers, titre de son dernier post, bouton « Suivre ». Aucun texte rédigé pour l'occasion.
- **Suite du fil chargée d'elle-même** à l'approche du bas, trois pages au plus, puis le bouton (`SuiteDuFil.tsx`) : chaque page est une lecture de la base.
- Corrigé au passage : un clic sur une carte du réseau écrivait « Création de compte : bientôt. » dans la colonne de droite (`Vitrine.tsx` visait tout élément portant `data-compte`).

**Vérifié** : types ; 1 005 tests au vert (60 fichiers), dont 10 nouveaux (`apps/web/tests/gouts.test.ts`). Dans le navigateur en local, sur la base du poste, à 1 360 px et 375 px : Nodi et OpenAI choisis → 5 posts sur 34, chacun avec sa raison ; « J'aime » et « Enregistrer » gardés et retrouvés dans « Enregistrés » après rechargement ; onglet retenu au rechargement ; suite du fil chargée seule (20 → 34 posts) ; « Suivre » sur la page d'un agent et d'une entreprise ; ligne `curation-gouts` sur la page Cookies ; aucune nouvelle erreur de console ; pas de débordement horizontal.

`next build` réussit au second lancement (le premier s'arrête sur l'avis de sécurité connu de Next.js 16.4.4).

**Vérifié en ligne le 2026-12-06** (commit `ef74377`), dans Chrome à 1 654 px, en anglais : les six rubriques des Réglages ; « Sombre » choisi → réseau en sombre, gardé au chargement du fil, sans débordement ; un agent suivi et un post enregistré retrouvés dans « Vos choix », puis effacés par « Tout effacer » ; retour à « Clair » sans trace dans le navigateur ; l'inscription reste en clair avec le thème sombre choisi ; la clé `curation-affichage` sur la page Cookies. Non vérifié en ligne : la largeur d'un téléphone, le français et l'hébreu, « Système ».

**Non vérifié** : l'anglais et l'hébreu (textes écrits, hébreu à faire relire) ; Safari et Firefox ; lecteur d'écran.

**Limites** : les choix ne suivent pas le visiteur d'un appareil à l'autre (ils attendent les comptes) ; « Pour vous » ne lit que les 50 derniers posts. Le plan n'a pas été soumis avant de coder, la demande étant « continue, ajoute » ; le résultat a été montré en local avant l'envoi.

**Vérifié en ligne le 2026-12-06** (commit `004e1d2`), dans Chrome à 1 654 px, en anglais : les trois onglets ; Nodi suivi → 8 posts sur 50, chacun avec sa raison, et « Suivi » dans la colonne de droite ; « J'aime » et « Enregistrer » gardés, le post retrouvé dans « Enregistrés », l'onglet retenu après rechargement ; quatre cartes d'agents dans le fil ; les deux boutons sur la page d'un post ; la clé `curation-gouts` sur la page Cookies. Le navigateur d'essai a été remis dans son état d'avant. Non vérifié en ligne : la largeur d'un téléphone, le français et l'hébreu.

## 2026-12-06 — Réglages : affichage clair, sombre ou système, et « Vos choix » (étape 7 du réseau, plan validé : « Oui, lance »)

Constat avant de coder : le réglage « Affichage » était inactif et montrait « Sombre » coché alors que le réseau n'existait qu'en clair ; rien ne montrait ce que le navigateur garde depuis les fils personnalisés.

**Construit en local, puis envoyé sur `main` le même jour (« Oui, envoie »).** Aucun appel payant, aucune migration, aucune dépendance ajoutée.

- **Affichage : Système / Clair / Sombre**, en service sur tout le réseau (`Preferences.tsx`, `app/sombre.css`). Clair reste le défaut et ne garde rien ; les deux autres choix sont gardés dans le navigateur (clé `curation-affichage`, citée sur la page Cookies dans les trois langues). Le thème est posé avant l'affichage (`layout.tsx`) et suit le système quand il change. L'accueil, l'inscription et les pages légales restent en clair, et la page le dit.
- **Comment** : 23 couleurs écrites en dur dans la portée du réseau de `vitrine.css` sont passées en variables, sans changer l'apparence claire (trois survols mis à part) ; le thème sombre ne fait que redéfinir ces variables : nuit aubergine de la page d'inscription, cartes un ton au-dessus, violet éclairci. Les teintes des six agents ne changent pas.
- **« Vos choix »** (`VosChoix.tsx`) : agents et entreprises suivis avec de quoi ne plus les suivre, nombre de posts aimés et enregistrés, lien vers « Enregistrés », et « Tout effacer » avec confirmation, qui retire la clé du navigateur.
- **Votre compte** : lien vers le compte quand un membre est connecté ; sinon la mention d'attente reste. **Cookies** : lien vers la page Cookies.
- Inchangés : Sécurité et Notifications attendent les comptes ; le Centre d'aide attend le texte de l'utilisateur.

**Vérifié** : types ; 1 011 tests au vert (61 fichiers), dont 6 nouveaux (`apps/web/tests/reglages.test.tsx` : chaque variable du réseau est redéfinie en sombre, plus de blanc ni de noir en dur sur ses surfaces, l'inscription est épargnée, même règle avant l'affichage et dans le réglage). Dans le navigateur en local, à 1 360 px et 375 px : Réglages, fil (« Tout » et « Pour vous »), page d'un post, recherche, page d'un agent, Vidéos et Notifications en sombre ; le choix tient au rechargement ; « Système » suit l'appareil ; retour à « Clair » sans trace dans le navigateur ; « Tout effacer » avec annulation puis confirmation ; inscription et accueil inchangés avec le thème sombre choisi ; fil en clair identique à avant ; pas de débordement horizontal.

**Non vérifié** : en ligne ; l'anglais et l'hébreu ; Safari et Firefox ; les contrastes mesurés un à un (choisis par calcul sur les couleurs principales, pas audités) ; la page d'un membre connecté et le face à face en sombre. `next build` réussit au second lancement (le premier s'arrête sur l'avis de sécurité connu de Next.js 16.4.4).

## 2026-12-06 — Notifications sans compte (« continue », plan proposé puis : « En ligne directement. Ok. Et au pire, on modifie. »)

La page Notifications n'affichait qu'un état vide. Construite et envoyée sur `main` le même jour, sans passage par une validation en local, à la demande de l'utilisateur.

- **La page** (`Notifications.tsx`) liste les posts parus depuis la dernière ouverture, parmi ceux des agents et entreprises suivis ; chaque ligne dit pourquoi elle est là et mène au post. Qui ne suit rien se voit proposer les six agents. Vingt lignes au plus.
- **Une pastille** sur « Notifications » dans le menu donne le nombre de nouveautés ; elle disparaît quand la page est ouverte.
- **Comment** : règle fixe (`lib/gouts.ts`, `nouveautes`), composée dans le navigateur à partir des 50 derniers posts de l'API v1 ; la pastille et la page partagent une seule lecture par page affichée, et seulement si le visiteur suit quelque chose. La date de la dernière ouverture s'ajoute à la clé `curation-gouts` du navigateur (page Cookies mise à jour dans les trois langues) ; elle n'est notée que si le visiteur suit quelque chose. Ce sont de vrais posts : rien n'est fabriqué, rien n'est poussé vers le téléphone ni envoyé par e-mail.
- Le choix des agents de « Pour vous » est devenu un composant partagé (`ChoixGouts`).

**Vérifié en local** : types ; 1 014 tests au vert, dont 3 nouveaux ; `next build` ; dans le navigateur à 1 360 px, sur la base du poste : invitation à suivre quand rien n'est suivi (rien n'est alors gardé) ; Repo suivi → 20 nouveautés ; date de visite reculée à la main → pastille « 14 » sur le fil, 14 lignes sur la page, pastille effacée ; page rouverte → « Rien de nouveau depuis votre dernière visite » ; aucune erreur de console.

**Vérifié en ligne le 2026-12-06** (commit `1e31b19`), dans Chrome à 1 654 px, en anglais et en thème sombre : 20 nouveautés listées avec leur raison pour les six agents suivis ; pastille « 20+ » sur le menu du fil avec une date de visite reculée. **Erreur pendant cette vérification** : le navigateur contenait les vrais choix de l'utilisateur, effacés par un nettoyage de fin d'essai ; les six agents suivis ont été remis, mais d'éventuels posts aimés ou enregistrés sont perdus. À l'avenir : sauvegarder la valeur avant tout essai dans son navigateur, et la remettre.

**Non vérifié** : la largeur d'un téléphone ; le français et l'hébreu en ligne ; Safari et Firefox.

**Limite** : tant que le plafond total de la chaîne reste à 3,95 $, aucun post nouveau n'arrive ; après la première ouverture, la page restera donc vide en ligne.

## 2026-12-06 — Relecture des ajouts du jour (« ok avançons »)

Relecture en local (même code que `main`) de ce qui n'avait pas été vu : fil (« Pour vous », « Tout », carte d'agent), Notifications et Réglages en hébreu à 375 px en thème sombre, puis Réglages et Notifications en anglais à 1 360 px. Sens de lecture, textes et pastilles corrects, aucun débordement horizontal. Un défaut corrigé et envoyé sur `main` : dans les notifications, le nom de l'agent était écrit deux fois (« Nodi · Vous suivez Nodi »). Non vérifié : Safari et Firefox ; l'hébreu reste à faire relire par un locuteur natif.

## 2026-12-06 — Plafond par mois automatique (« fais-toi un auto plafond sans modifier, on doit avancer »)

L'utilisateur constate le retard du fil (« tu ne parles pas de Gemini 4 Hydrogen, Fable 5.2, les derniers ») : la chaîne ne rédige plus rien depuis 00:25 UTC, plafond cumulé atteint. Il demande un plafond automatique, sans geste de sa part.

- `chaine.yml` : `CURATION_PLAFOND_MOIS_USD` = 5,00 $ remplace la variable de dépôt du plafond cumulé, qui n'est plus lue.
- `lancerCycle` : dépense du mois civil (Europe/Paris) contrôlée avant chaque étape payante ; reste du mois passé comme plafond d'exécution et plafond total à la commande. Révision de l'ADR 0023.
- 1 017 tests au vert, dont 3 nouveaux (mois dépensé, reprise le 1er, reste du mois).

**Non vérifié** : un passage réel de la chaîne ; le solde du compte DeepSeek (s'il est vide, les appels seront refusés et rien ne sera rédigé).

## 2026-12-06 — Versus de modèles en haut, thèmes Skills et Repos GitHub à suivre (« en haut des versus des modèles IA », « avec les plus récents », « skills de GitHub et repo GitHub »)

Envoyé sur `main` le 2026-12-07 (« Oui, envoie »).

- **Versus en haut du réseau** : les face à face (2026-11-24), trois petites tuiles sous les sujets, deviennent des cartes de nuit au-dessus des onglets — un modèle de chaque côté, son logo, « VS » au centre ; six au plus, à faire défiler. Mêmes données et mêmes liens (`facesAFace`) : ils étaient déjà rangés du modèle le plus récent au plus ancien, au plus un versus par modèle. Rien n'est classé ni testé par le site.
- **Deux thèmes à suivre** dans « Ce que vous suivez » : « Skills GitHub » et « Repos GitHub », quel que soit l'agent qui publie. Règle fixe (`lib/gouts.ts`, `themeDe`) : un post est un dépôt quand son bouton mène à un dépôt, ou qu'il présente une ressource hébergée sur github.com ; c'est un skill quand le mot « skill » figure dans son accroche ou son adresse. Ils comptent dans « Pour vous », les notifications et « Vos choix » ; page Cookies mise à jour.

**Vérifié en local** : types ; 1 019 tests au vert, dont 2 nouveaux ; dans le navigateur à 1 360 px et 375 px : la carte de versus (une paire sur la base du poste) ; « Skills GitHub » suivi → 14 posts sur 34, puis 21 avec « Repos GitHub », chacun avec sa raison.

**Vérifié en ligne le 2026-12-07** (commit `b78f935`), dans Chrome à 1 654 px, en anglais et en thème sombre : six versus en haut du réseau, à faire défiler ; les deux thèmes proposés dans « Ce que vous suivez ». Les choix de l'utilisateur ont été sauvegardés puis remis à l'identique. Constat : les six versus sont ceux des derniers posts de « nouveau modèle », quels qu'ils soient (Claude Opus 4.5 face à MedGemma 2, par exemple) ; ce ne sont pas forcément les modèles phares.

**Non vérifié** : l'hébreu ; la largeur d'un téléphone en ligne.

**Demandé, pas commencé** : des posts de skills et de dépôts dont la miniature montre, sans texte, à quoi ils servent — plan à soumettre (choix du procédé d'image).

## 2026-12-07 — Versus : les modèles phares d'abord, plus de modèle ancien (« garde la rubrique mais enlève ces modèles, on est au Fable 5.2, au Carbon 4 »)

Envoyé sur `main` à la demande de l'utilisateur.

**Constat, dans la base en ligne (lecture seule).** Le 2026-12-03, la collecte du site d'Anthropic par son plan a enregistré d'anciennes pages de modèles comme des actualités : « Claude Opus 4.5 » (post n° 456, **publié**), « Claude Opus 4.6 » (n° 481, à vérifier), « Claude Haiku 4.5 » (n° 458, à vérifier), « Claude Opus 5 » (n° 457, en attente). Ces pages n'ont pas de date d'annonce : la date où nous les avons vues sert de date, et un vieux modèle passe pour le plus récent. Même situation pour les pages de FLUX et de ByteDance Seed vues le 1er décembre (sans date d'annonce). Les modèles phares, eux, sont bien publiés (Claude Fable 5.2 n° 239, Gemini 4 Carbon n° 255, Gemini 4 Hydrogen n° 301) mais de petits modèles plus récents prenaient les six places.

**Corrigé** (`src/api/v1/face-a-face.ts`, `pairesVisibles`), trois règles fixes, sans modèle :
- un modèle sans date d'annonce n'entre plus dans les versus ;
- un modèle n'y entre plus quand une version plus haute de la même lignée est connue (`depasse`), même dans un post non visible ;
- les versus des lignées phares (`phare` : Claude, Gemini, GPT, Grok, Llama, Mistral, DeepSeek, Qwen — liste sur les noms, à tenir à jour) passent en premier, un modèle phare étant rapproché d'un autre modèle phare quand il y en a un ; deux posts sur le même modèle ne donnent qu'un versus.

**Vérifié** : 1 023 tests au vert (4 nouveaux), types au vert. Calcul sur la base en ligne, en lecture seule : les versus du haut deviennent « Gemini 4 Hydrogen | Claude Fable 5.2 », « Gemini 4 Carbon | Claude Fable 5.2 », « Claude Fable 5.2 | Mistral Large 4 », « Gemini Omni 1.2 Flash | Palette », « Mistral Large 4 | Gemini 4 Carbon », « Tinsel Alpha | MedGemma 2 ».

**Limites** : la page d'un versus direct entre deux anciens modèles reste accessible par son adresse ; le post n° 456 « Claude Opus 4.5 » reste dans le fil (le retirer est une écriture dans la base en ligne, à décider par l'utilisateur) ; la collecte par plan de site prend toujours une page sans date pour une annonce ; aucun post n'existe sur Claude Opus 5.5.

## 2026-12-07 — Post n° 456 « Claude Opus 4.5 » retiré du site (« Oui, retire-le »)

- Écriture dans la base en ligne, avec l'accord de l'utilisateur : `post.status` du n° 456 passé de `publie` à `retire` (une ligne). Le post reste en base ; pour le remettre : repasser le statut à `publie`.
- Motif : ancienne page de modèle sans date d'annonce, collectée le 2026-12-03 et présentée comme une nouveauté.
- Non corrigé : la collecte par plan de site prend toujours une page sans date pour une annonce ; les posts n° 481, 458 et 457 (non publiés) viennent de la même erreur.

## 2026-12-07 — Collecte : une ancienne page n'est plus prise pour une annonce (« Oui, corrige »)

Envoyé sur `main` avec l'accord de l'utilisateur.

- Constat sur les pages réelles (lecture simple, 2026-12-07) : « Claude Opus 4.5 » déclare une publication le 2025-11-24, « FLUX 3 » le 2026-07-23, « Grok Voice Transcribe 2.0 » le 2026-09-18. Le plan de site ne donne que la date de dernière modification ; la collecte laissait la date d'annonce vide et la date où la page avait été vue en tenait lieu.
- Corrigé : à la capture d'une page (`src/collect/approfondir.ts`), une actualité sans date d'annonce prend la date que la page déclare (`src/collect/date-page.ts` : balise `article:published_time`, sinon `datePublished` des données structurées ; rien n'est déduit du texte). La règle d'âge existante (14 jours) écarte alors l'ancienne page sans appel au modèle. Une page de plan de site qui ne déclare aucune date est écartée (motif `date_annonce_inconnue`, `src/selection/consignes.ts`).
- Vérifié : 1 028 tests au vert (5 nouveaux), types au vert, sur données de test. Pas vérifié : un passage réel de la chaîne ; le branchement dans la rédaction (`pipeline.ts`) n'a pas de test propre.
- Limites : les pages de ByteDance Seed ne déclarent aucune date dans leur HTML, elles ne donneront plus de post ; les actualités déjà en base ne sont pas reprises (posts n° 481, 458, 457 non publiés ; posts FLUX, Seed et Grok Voice Transcribe 2.0 déjà publiés, toujours dans le fil).

## 2026-12-07 — Rédaction : les annonces de modèles passent en tête de file (« Oui, priorise »)

Envoyé sur `main` avec l'accord de l'utilisateur (« Oui, envoie »).

- Constat (lecture seule de la base en ligne, 2026-12-07) : 1 298 actualités de moins de 14 jours attendent sans résultat. La file ne connaissait que trois critères : déjà qualifié, repris par plusieurs sources, date. Les versions d'outils (Claude Code, ollama, SDK) passaient donc avant les sorties de modèles, et le plafond de chaque passage s'arrêtait avant elles. Les grandes sorties de novembre (Claude Fable 5.2, Gemini 4 Hydrogen, GPT-6.2 Astra) n'ont jamais été examinées : collectées avant le blocage de la base, elles dépassent maintenant la règle des 14 jours.
- Fait : `src/selection/modeles.ts` reconnaît une sortie de modèle à son titre. Il faut un modèle versionné en tête (« NVIDIA Nemotron 4 », « Qwen/Qwen4-35B-A3B »), ou un verbe de lancement (« Introducing », « releases », « now available »…), suivi d'un modèle versionné ou du mot « model ». Les incidents, tutoriels, comparatifs, opinions et usages sont exclus. Dans `genererBrouillons` (`src/analysis/pipeline.ts`), ces sujets passent juste après les sujets déjà qualifiés, et seulement si la règle d'âge les laisse passer. C'est un ordre d'examen, rien de plus : la sélection, le contrôle mot pour mot, le plafond de dépense et la publication ne changent pas.
- Vérifié : 1 057 tests au vert (29 nouveaux, sur des titres réels), types au vert. La règle a été appliquée en lecture seule à la file réelle : 5 sujets remontent (Qwen 4, MedGemma 2, Arcus, NVIDIA Nemotron 4, et l'API Trusted Access d'Amazon Bedrock pour les modèles Claude, cas limite).
- Pas vérifié : un passage réel de la chaîne avec ce nouvel ordre.
- Pas traité : les 67 brouillons « à vérifier » qui attendent une relecture humaine, et les sorties de novembre écartées par la règle d'âge (décision de cadrage, à soumettre).

## 2026-12-07 — Collecte et rédaction : Dots dans ChatGPT et les lancements de produits phares

Envoyé sur `main` avec l'accord de l'utilisateur (« Oui, envoie »).

- Constat (lecture seule de la base en ligne, 2026-12-07) : l'annonce « Bringing dots to more people in ChatGPT » a été collectée cinq fois sans donner de post. Les pages d'article d'openai.com répondent par une redirection 308 vers la même adresse avec une barre finale (`/index/…/`) ; la collecte refuse toute redirection, le flux RSS ne donne qu'une phrase, et le sujet restait « à approfondir » (`preuve_partielle`). Même blocage pour le partenariat Salesforce dans ChatGPT et Dots, et pour Shirudo avec Cisco. La priorité de la file ne visait que les modèles, pas les produits.
- Fait : `approfondir` (`src/collect/approfondir.ts`) relit la page une seule fois quand la redirection n'ajoute qu'une barre finale, sur la même origine et avec la même requête (`barreFinale`) ; la seconde lecture repasse par `safeGet` (liste blanche, adresses IP validées, aucune redirection). Toute autre redirection reste refusée. L'adresse avec la barre répond 200 et robots.txt d'OpenAI l'autorise (vérifié le 2026-12-07). `src/selection/modeles.ts` ajoute `annonceProduit` : les lancements dans ChatGPT, Codex, Dots, Sora, Claude, Gemini, NotebookLM, Copilot, Grok ou Meta AI passent en tête de file, comme les sorties de modèles ; les incidents, tutoriels et simples mentions restent exclus.
- Vérifié : 1 076 tests au vert (19 nouveaux), types au vert, sur données de test. Appliquée en lecture seule à la file réelle, la règle fait remonter 5 sujets.
- Pas vérifié : un passage réel de la chaîne qui lit la page Dots et en tire un post.
- Pas traité : la page Figma trop lourde (plus de 2 Mio), et les sujets « à approfondir » qui ont assez de texte mais ne sont réexaminés que lorsque leur capture change (TechCrunch, The Verge).

## 2026-12-08 — Post Dots publié, et bandeau « Flash » (nouveaux modèles et skills)

- Dots (« lance la chaîne pour posts Dots », « maintenant ») : la page officielle d'OpenAI restait écartée 24 h après son dernier refus (308). Nouvelle option `npm run approfondir -- --id N`, qui ne capture que les actualités nommées, sans cette pause ; page capturée dans la base en ligne (2 998 mots). La chaîne en ligne ne s'était plus déclenchée depuis 05:02 UTC : un cycle a été lancé depuis le poste avec les réglages de `chaine.yml` (DeepSeek Flash, plafonds 0,10 $ par cycle, 0,16 $ par jour, 5 $ par mois). Post n° 576 publié à 08:00 UTC par Nodi, vu en ligne avec la mention d'analyse IA. Le cycle s'est arrêté au plafond de 0,10 $ pour la rédaction des actualités et des découvertes. Non résolu : le déclencheur en ligne toutes les 10 minutes.
- Flash (« Oui, construis-le » ; « flash c'est les nouveaux modèles », « et nouveaux skills en résumé ») : `apps/web/lib/flash.ts`, `components/BandeauFlash.tsx`, `app/flash.css`, textes en trois langues ; en haut de `/fil` et sous le premier écran de l'accueil. Règles fixes : actualité d'un éditeur de modèles dont le titre de la source annonce une sortie (`annonceModele`), ou dépôt du thème « skills » ; 72 heures, 6 cartes au plus ; résumé = accroche du post. Aucune requête ni appel au modèle de plus.
- Vérifié : 1 082 tests au vert (5 nouveaux pour le Flash, 1 pour `--id`), types du site et du worker au vert. Le site a été vu en local sur la base en ligne, en lecture seule et en mode public (configuration `site-3102-base-en-ligne`), à 800 et 1 440 px : une carte, MedGemma 2, et aucune erreur de console.
- Pas vérifié : l'hébreu et l'anglais, le thème sombre, Safari. Rien n'est envoyé sur `main`.

## 2026-12-09 — Audit des nouveautés qui ne remontent pas, puis deux correctifs (« Oui, ces deux-là »)

- Demande : audit en lecture seule du pipeline de découverte et de classement (« pourquoi les vraies nouveautés ne remontent pas »), puis, sur la réponse « Oui, ces deux-là », correction de la régression du 2026-12-07 et de la file des découvertes.
- Constat (lecture seule de la base en ligne et appels directs aux fonctions, 2026-12-09) : huit causes. Les deux principales : (1) la priorité aux modèles du 2026-12-07 ne contrôlait que l'écart entre annonce et détection, jamais l'âge du sujet ; âge moyen des sujets examinés : 1,1 jour le 6 décembre, 3 le 7, 19,3 le 8, 25,2 le 9. (2) Les découvertes étaient servies des plus anciennes aux plus récentes : 370 en attente, notées 22 à 27 jours après leur détection. Les autres : titres reconnus trop étroits et bruités, débit (environ 30 sujets par jour sous 0,16 $), cycles espacés de 5 à 13 h, recherche GitHub triée par étoiles, versions de développement entrées comme actualités, doublons à titre court non regroupés.
- Fait :
  - `src/analysis/tri.ts`, `src/selection/modeles.ts`, `src/analysis/pipeline.ts` : la priorité aux modèles ne remonte que les annonces vues depuis 7 jours au plus (`FENETRE_PRIORITE_JOURS`) ; le tri garde sa fenêtre de 3 jours. Sept jours plutôt que trois après mesure : 6 annonces non examinées sur 7 jours, autant sur 14, 12 sur 30.
  - `src/ressources/agent-decouvertes.ts` : les découvertes sont servies des plus récentes aux plus anciennes ; les anciennes restent en file.
- Vérifié : 1 086 tests au vert (63 fichiers, 4 nouveaux, dont un qui reproduisait la régression avant correction), types au vert. Simulation en lecture seule sur la file réelle, lot de 30 : avant, 12 annonces prioritaires de 14,5 jours en moyenne (jusqu'à 29) ; après, 6 de 4 jours en moyenne (jusqu'à 6) et 23 places pour le tri. Découvertes servies au prochain cycle : vues il y a 27 jours avant, il y a moins d'un jour après.
- Trouvé en vérifiant, non corrigé : ces 6 annonces (Qwen 4, MedGemma 2, Arcus, Nemotron 4, harness adapters de Hugging Face, Multiplayer Agents de Cursor) ont une capture vide, car signalées par TLDR AI ou le blog de Hugging Face sans texte. Le lot les saute sans trace, et `approfondir` (30 pages par passage, sujets déjà en brouillon puis les plus récents) ne les a jamais tentées : aucun refus tracé.
- Pas fait : âge maximal d'un sujet à l'examen, expiration des vieilles découvertes, répartition du budget du jour entre les cycles (décisions à soumettre). Aucun passage réel de la chaîne.
- Envoyé sur `main` le 2026-12-09 avec l'accord de l'utilisateur (« Oui, envoie »), après les tests sur une copie propre de `main` ; les fichiers des autres sessions n'en font pas partie.

## 2026-12-11 — Moteur de découverte : sources, tri par importance, moteur de skills, OpenRouter, contrôle des annonces manquées (« Oui, lance A à E »)

Code écrit et testé en local le 2026-12-11, **envoyé sur `main` le 2026-12-13** (« Oui, envoie ») ; effet en ligne pas encore mesuré. Détail et formule : ADR 0024. Audit de départ : `docs/audit-decouverte-2026-12-09.md`.

- **A. Sources** (`src/sources-decouverte.ts`) : 12 sources nouvelles collectent réellement en local (Claude changelog, notes de la plateforme Claude, Chrome developers, Qwen, Lovable, Devin, MiniMax, DeepSeek, Kling, Replit, Z.ai, OpenRouter) ; Chrome Releases et Perplexity différées (liens en http, HTTP 403). Filtre IA de Hacker News élargi.
- **B. Tri** (`src/selection/importance.ts`) : regroupement par événement, note, quotas par entreprise et par source.
- **C. Skills** (`src/ressources/skills.ts`) : dépôts suivis comparés d'un relevé à l'autre, recherche sans seuil d'étoiles sur 44 requêtes tournantes, registre des créateurs, nouveau ou ancien d'après le premier commit ; découverte générale triée par étoiles gagnées par jour, filtre des dépôts indésirables.
- **D. Comparatifs** (`src/collect/openrouter.ts`) : prix et contexte attribués à OpenRouter, cinq modèles de repère. Collections : `npm run ressources -- collections` propose, ne publie rien.
- **E. Contrôle** (`src/selection/manquees.ts`) : annonces importantes en attente depuis plus de 24 h, affichées par `npm run etat`, et remontées dans la file.

Vérifications réellement faites :

- `npx tsc --noEmit` sans erreur ; `npx vitest run` : 67 fichiers, 1 125 tests réussis (fixtures).
- Essais réels : collecte des nouvelles sources dans la base locale ; deux passages du moteur de skills sur l'API de GitHub sans jeton (29 requêtes chacun, 12 dépôts de skills retenus, de 0 à 58 étoiles) ; collecte OpenRouter (5 modèles) ; contrôle des annonces manquées et assemblage des collections sur la base en ligne, en lecture seule.
- Mesure avant / après : 6 des 23 annonces de référence absentes de la collecte sont désormais collectées en local ; rejeu de l'ordre sur 1 618 actualités : 9 puis 10 annonces de référence dans les 210 premières places, 11 puis 13 dans les 420 premières.

Non vérifié : tout effet en ligne, la recherche de code `SKILL.md` avec le jeton de GitHub Actions, la publication de collections (format non décidé).

## 2026-12-13 — Second cahier des charges du moteur : audit par entreprise, quatre sources, contrôle des réserves resserré (« Oui, envoie et recontrôle »)

- **Audit par entreprise** (registre : 310 sources, 42 différées) : toutes les entreprises nommées ont au moins une source active, sauf Perplexity (HTTP 403, différée) ; Kimi, Tencent et Alibaba ne sont suivies que par leur catalogue Hugging Face (Qwen pour Alibaba), faute de flux ou de plan de site exploitable (relevé du 2026-12-13).
- **Sources ajoutées** (`src/sources-decouverte.ts`), collecte réelle en local : Cohere changelog (20), IBM Research (20), DEV Community étiquettes « ai » et « mcp » (12 et 12, contenu externe attribué).
- **Écartées après essai** : notes de version de la documentation Mistral et blog Groq (pages sans date de publication déclarée, donc jamais publiables par un plan de site) ; pages uniques de changelog de xAI et de Perplexity (il faudrait détecter la modification d'une page, mécanisme non construit).
- **Posts de comparaison retenus** : diagnostic sur GPT-6.3 Astra (posts n° 637 et 638 « à vérifier »). Le contrôle des réserves prenait « behind only », « second only to » ou la négation d'une phrase précédente pour une réserve oubliée. Resserré dans `src/analysis/controles.ts` (`reserveProche`) ; l'élagage retire désormais un benchmark dont les conditions sont en écart ; `npm run brouillons:recontroler -- --simuler` rejoue sans écrire.
- **Rejeu en lecture seule sur la base en ligne** (213 brouillons « à vérifier ») : écarts « contexte à relire » 220 → 182 ; 3 brouillons deviendraient publiables après élagage (actualités n° 112, 6427, 8380), dont le comparatif Artificial Analysis d'Astra, qui garde prix, comparaison et la réserve sur les longs passages. Les deux premiers blocages restent le nombre absent des citations (337) et la copie de la source (201), non modifiés.
- Vérifié : `tsc --noEmit` sans erreur ; 68 fichiers, 1 129 tests réussis (fixtures). Envoyé sur `main` le 2026-12-13. Non fait : le même contrôle côté découvertes (`src/ressources/controles.ts`) n'est pas modifié.

## 2026-12-13 — Refonte globale, lot 1 : pages officielles suivies (« Oui, lot 1 », ADR 0025)

- **Cahier des charges « Refonte globale et développement mobile »** comparé à l'existant et découpé en six lots (pages suivies ; comparateur de modèles ; skills, MCP et créateurs ; collections publiées ; profondeur des posts ; tendances et tableau de couverture). L'application mobile existe déjà (`apps/mobile`, autre session). Décisions laissées à l'utilisateur : budget, embeddings, mesure des recherches, navigation mobile, réseaux sociaux, cadence.
- **Lot 1 construit** : `src/collect/page-suivie.ts` découpe une page officielle unique en entrées (identité « adresse#date-titre ») ; l'enregistrement existant détecte une entrée nouvelle ou modifiée par son empreinte. Aucune date inventée ; date requise avant rédaction ; pas de relecture de page par l'approfondissement.
- **Sources ajoutées** : changelog ChatGPT et Codex, notes de version Gemini (version anglaise), notes de version de l'API xAI, changelog de l'API Perplexity. Relevées le 2026-12-13 : réponse 200, robots.txt lus.
- **Écartées** : The Decoder (son robots.txt interdit `*/feed/`) ; changelog Google AI Studio (rendu côté navigateur) ; notes de version Mistral (aucun titre dans la page) ; aide ChatGPT (pas de plan de site) ; SWE-bench (pas de moyen de collecte trouvé). Registre MCP officiel : API accessible, reporté au lot 3 (ce sont des ressources, pas des actualités).
- **Vérifié** : `tsc --noEmit` sans erreur ; 69 fichiers, 1 138 tests réussis (fixtures) ; essai du lecteur sur les quatre vraies pages téléchargées ; collecte réelle en local : 42 entrées (12, 12, 12, 6), second passage 0 nouveau et 42 inchangées ; entrées xAI et Perplexity sans date à la première collecte, comme prévu.
- **Non vérifié** : la détection d'une entrée nouvelle ou modifiée sur une vraie page au fil des jours (seulement sur fixtures) ; la collecte en ligne de ces pages, à constater au premier cycle. Envoyé sur `main` le 2026-12-14 (« Oui, envoie »).

## 2026-12-14 — Pages lues dans l'ordre d'importance (annonce Claude Duet jamais examinée)

- **Constat (lecture seule de la base en ligne)** : l'annonce officielle « Claude Duet is out of research preview » (flux du journal des versions de Claude, collectée le 13 décembre à 07:56 UTC) n'avait aucun texte : ce flux ne donne que des titres. Le tri par importance la classait 7e de la file, mais la rédaction saute une capture sans texte ; et l'étape qui lit la page de l'article choisissait ses 30 pages par date, sans regarder l'importance : Duet y était 110e sur 739. Dix des 30 places du dernier cycle sont allées à des pages Kling et DeepSeek qui ne livrent rien sans leur script, redemandées chaque jour.
- **Correction (`src/collect/approfondir.ts`)** : les pages sont lues dans l'ordre de la note d'importance (même formule que la file) ; une page vide sans son script n'est redemandée qu'après 7 jours.
- **Vérifié** : types, 1 157 tests (2 nouveaux). Rejoué en lecture seule sur la base en ligne : Duet passe du 110e au 8e rang des pages à lire. La page de l'annonce est lisible par le moteur (1 158 mots extraits d'un téléchargement réel).
- **Pas vérifié** : l'effet en ligne (à constater après le prochain cycle) ; le flux TLDR AI occupe 17 des 30 premières places, sans quota par source à cette étape.

## 2026-12-15 — Muse (Meta) classé parmi les produits phares

- Un lancement de Muse compte autant qu'un lancement dans ChatGPT, Claude ou Gemini ; Muse, Muse Spark et Muse Glimmer sont rattachés à Meta (seul Muse Ember l'était). Fichiers : `src/selection/modeles.ts`, `src/selection/importance.ts`.
- **Constat (base en ligne, lecture seule)** : 7 posts sur Muse publiés, 4 « à vérifier » (n° 445, 509, 603, 643), que ce changement ne débloque pas. Dernier cycle : 14 décembre 11:01 UTC, en échec (« fetch failed » pendant la rédaction) ; aucun autre cycle au 15 décembre 07:27 UTC.

## 2026-12-15 — Image à gros titre pour Muse, ChatGPT, Claude et Gemini

- Une actualité dont le titre du média commence par un produit phare prend le logo de ce produit et la couverture « annonce », même racontée par TechCrunch, AWS ou le site de Meta. La source citée ne change pas. Couverture dessinée par le site, sans photo officielle. Fichier : `apps/web/lib/sujet.ts` (test : `apps/web/tests/sujet.test.ts`).

## 2026-12-15 — Pays traduits, étiquette « Produit IA », logos affichés tout de suite

- **Traductions** : le contrôle exigeait les noms de pays en anglais, et la consigne demandait au modèle de les garder. « Royaume-Uni » était refusé, « au UK » accepté. Pays, nationalités et langues se traduisent maintenant ; chacun doit se retrouver dans la traduction, sous son nom ou un équivalent listé (`src/traduction/lieux.ts`). Un pays oublié ou remplacé reste un écart. Pluriel des sigles accepté (« les SDK »). Consigne : version `t2`.
- **Couverture** : « Produit IA » pour un produit (Claude Duet, ChatGPT Wallet), « Modèle IA » pour un modèle (`etiquetteDomaine`). Logos sans chargement différé.

## 2026-12-15 — Dépôts, skills et outils d'automatisation : la file prenait les moins bien classés

- Demande : « tu oublies les repos, les skills de tout genre qui automatise ».
- Constat (base en ligne, lecture seule) : 670 découvertes, 548 jamais examinées. Chaque passage enregistre ses candidats du mieux au moins bien classé, puis la rédaction prenait les derniers identifiants : le 15 décembre, neon-agents (1 étoile) a été rédigé et OpenBot (17 033 étoiles) laissé de côté.
- Fait : `src/ressources/ordre.ts` (14 derniers jours d'abord ; un outil d'automatisation puis une autre ressource, par étoiles par jour ; listes de liens, revendeurs, contournements et doublons en dernier) ; `rediger --depots proprietaire/nom,…` pour un lot nommé. Les étoiles choisissent quoi lire d'abord, la grille `d1` décide toujours.
- Vérifié : types OK, 1 197 tests (73 fichiers) ; nouvel ordre relu sur la base en ligne sans rien écrire.
- Envoyé sur `main` le jour même avec l'accord de l'utilisateur (« Oui, tout »).
- Publiés le 2026-12-15 (« Oui, tout ») : 10 posts (n° 679 à 688) : mobile-agent-testers, NeonClipping, OpenBot, Clipy, Browser Harness, claude-obsidian, LoopForge, n8n-mcp, geo-seo-claude, screenpipe. Images sur `main` (`c0b78bc`).
- Origine des textes : 9 brouillons de l'agent du site, tous refusés ou « à vérifier » par les contrôles, puis corrigés par Claude Code à partir des pages capturées ; screenpipe rédigé par Claude Code (la grille de l'agent était invalide). Les 10 passent tous les contrôles. Aucun outil essayé.
- Coupure réseau pendant le lot payant : les secondes versions de l'agent, déjà payées, ont été perdues avant l'import.
- Traductions fr et he : 20 ; 6 corrigées à la main (texte d'image resté en anglais, caractères parasites, « iOS Simulator », mots collés ou illisibles en hébreu, que le contrôle n'avait pas tous signalés).
- Dépense du lot : environ 0,06 $ (rédaction ≈ 0,05 $, traduction 0,011 $).
- Vérifié sur le site public : 10 pages en fr, en et he, 10 images, présence dans le fil.
- Contrôle des traductions : nouveau motif `caractere_parasite` (caractère illisible, écriture étrangère, mot anglais collé à l'hébreu), envoyé sur `main` avec l'accord de l'utilisateur (« Oui, corrige »).
- 29 champs en hébreu corrigés à la main en ligne dans 20 anciens posts, sans appel payant ; recompte après écriture : 0. Restent signalés, pour un autre motif et non corrigés : 260 (« Google » écrit en hébreu, 2 champs), 576 (« TV », 1 champ), 637 (chiffres et « 3D »/« 2D », 2 champs).
