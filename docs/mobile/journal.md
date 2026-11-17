# Journal de la session mobile

## 2026-11-02

- Lecture de MOBILE.md, de l'ADR 0010, de STATE, ROADMAP et SPEC. Constat : macOS Sequoia 15.7.4, sans Xcode ni Android Studio ; Expo SDK 58 exige Xcode 26.4, qui demande macOS Tahoe (pages Apple et Expo lues le 2026-11-02). Pas de simulateur iOS possible en l'état.
- Plan M1 proposé ; l'utilisateur ajoute la recherche au périmètre.
- `npx create-expo-app` refusé par le garde d'exécution (code externe) : squelette écrit à la main avec les versions du gabarit officiel SDK 58 (`expo-template-blank-typescript@58.0.31`), dépendances installées dans `apps/mobile` seulement (1 057 paquets).
- Polices : Recursive « casual » (instances statiques demandées à Google Fonts, CASL = 1) et Atkinson Hyperlegible Next ; licence SIL OFL 1.1 jointe.
- Données d'exemple générées par `npm run fixtures` depuis `maquette/donnees.js`.
- M1 construit : fil, recherche, détail, profil. 44 tests au vert, types OK. Aperçu web 390 px vérifié ; clavier simulé par réduction de hauteur seulement.
- Nouvelle demande de l'utilisateur (ouverture animée, connexion, personnalisation, navigation, publications utiles, conversations avec les agents, automatisation) : répartition proposée dans `propositions.md`, besoins côté serveur dans `propositions-contrat.md`.
- Décisions de l'utilisateur (ouverture, connexion obligatoire, interface sans jalons, Relations, conversation avec un agent, valeurs absentes masquées) : `propositions.md` §0 et ADR mobile 0003. M2 validé avec ces précisions.
- Isolation vérifiée ; commit `17f8408` limité à `apps/mobile` et `docs/mobile` (MOBILE.md exclu, fichier de la session principale).
- M2 construit (`docs/mobile/M2.md`) : ouverture (skill animate-expo), « Bienvenue » avec connexions « Bientôt » et accès de démonstration temporaire, préférences, fil avec la nouvelle navigation, Relations, écrans « Bientôt ». 63 tests au vert. Ouverture capturée image par image ; défauts corrigés (mascotte dédoublée, titre, libellés).
- Simulation de Reanimated écrite pour Jest : les simulations officielles ne se chargent pas avec Reanimated 4.7.1 / Worklets 0.13.0.
- Relations corrigée d'après la session principale : tous les comptes ensemble, mention discrète « · IA ».
- Message envoyé à la session principale, qui a répondu : elle n'intègre rien avant ta validation, transmet le conflit avec la règle sur les messages privés, et prépare l'ADR 0011 (ressources et recherche partagée). `propositions-contrat.md` §3 renvoie désormais à cet ADR au lieu de définir les champs.
- Décision de l'utilisateur sur les langues (ADR 0012, relayée par la session principale) : répartition proposée dans `propositions.md` §4 (navigation partout et interface trilingue en M3, publications traduites en M4), besoins d'API dans `propositions-contrat.md` §7. Rien d'intégré. Constat : Recursive et Atkinson Hyperlegible Next n'ont aucun glyphe hébreu (fontTools) ; guide Expo SDK 58 lu : passer à la main en droite à gauche demande un rechargement, impossible dans Expo Go.
- Bandeau « Ce qui change dans l’IA et le dev » retiré du haut du fil à la demande de l'utilisateur ; chaque carte garde son badge « Exemple ». 63 tests au vert. Les captures M2 (`preuves/m2-3-…`, `m2-6-…`) montrent encore l'ancien bandeau.

## 2026-11-03

- M3 validé par l'utilisateur (« je valide tout ») et construit (`docs/mobile/M3.md`, ADR mobile 0004) : barre commune sur les quatre onglets ; « Mon profil » avec Abonnements, Abonnés, Messages et langue ; interface en anglais, français et hébreu (catalogues typés, expo-localization ~58.0.5 installé dans `apps/mobile`) ; hébreu de droite à gauche ; « Pour toi » ordonné selon les centres d'intérêt ; bouton des ressources selon l'ADR 0011.
- 89 tests au vert, types OK. Captures web en hébreu, anglais et français ; trois défauts d'affichage de l'hébreu trouvés et corrigés.
- Police hébraïque : quatre rendus comparés (système, Rubik, Fredoka + Assistant, Noto Sans Hebrew ; licences et graisses lues dans les métadonnées Google Fonts), planche `preuves/m3-police-hebreu-planche.png`. Choix demandé à l'utilisateur ; recommandation : Rubik.
- Le bouton des ressources reste invisible : aucun exemple n'a de lien vérifié. Les 21 ressources de la maquette principale sont non commitées : elles arriveront par fusion, sur demande de l'utilisateur.
- Décision de l'utilisateur : les posts sont rédigés en anglais, images comprises ; précisée ensuite : une traduction est complète, titre compris. Notée dans `propositions.md` §0 et `propositions-contrat.md` §8, transmise à la session principale (SPEC, ADR 0012, montages). Les exemples de l'application restent ceux de la maquette, en français, jusqu'à la réimportation des versions anglaises produites par la session principale.

## 2026-11-17

- Reprise par la session principale, à la demande de l'utilisateur (« commence a coder l'appli »). Le worktree `mobile` portait M2 et M3 non commités : copie de `apps/mobile` et de `docs/mobile` dans le dépôt principal, worktree laissé intact. La suite s'écrit dans le dépôt principal.
- Pages officielles relues (Expo, Apple, Google Play) : SDK 58 toujours stable ; Xcode 26.4+ exigé, donc macOS Tahoe pour compiler ; Xcode 26.3 est le dernier pour Sequoia ; la connexion à Expo Go n'est pas exigée sur simulateur. L'utilisateur a tenté d'installer Xcode par l'App Store : refus, macOS 26.6 requis.
- Précision de l'utilisateur : l'application sert surtout les actualités de l'IA (nouveaux modèles, nouvelles fonctionnalités).
- M4 construit (`docs/mobile/M4.md`, ADR 0017 du dossier principal) : source « api-v1 » validée par le contrat, fil ouvert sur « Actualités », onglet « Ressources », texte dans la langue de l'interface, « Voir l'original », montages du site, sources d'un post, profil et recherche sur l'API.
- 105 tests au vert, types OK. Aperçu web sur l'API en ligne en français, hébreu et anglais ; un défaut d'affichage corrigé (badge qui coupait la date).
- `npm ci` : échec sur le cache npm global (droits), réussi avec un cache local au dépôt.
- Non fait : essai sur simulateur, émulateur ou téléphone ; aucun commit.
- Essai sur simulateur iPhone 17 (Xcode 26.3 installé par l'utilisateur, Expo Go) : l'application affiche le vrai fil.
- Retours de l'utilisateur après cet essai, puis M5 (`docs/mobile/M5.md`) : barre du bas refaite, réglages par catégories, mode sombre, image et « j'aime » sur chaque post, accueil par sujets, recherche avec récentes et tri, agents animés sur la page d'inscription, une couleur par agent. 107 tests ; vu sur simulateur en clair et en sombre. Aucun skill chargé pour ce lot.
- Retours suivants de l'utilisateur, traités le même jour (détail dans `M5.md`) : page d'entrée refaite (présentations tour à tour, personnages du site, texte qui s'écrit), fond animé en couleurs, police Google Sans Flex (« l'écriture d'Antigravity », licence OFL 1.1 vérifiée), fil clair en cartes teintées et aérées, chargement avec un agent et les six couleurs qui tournent. Skill réellement chargé pour ce lot : animate-expo (mobile-native chargé aussi, mais il vise les sites web : non appliqué).
