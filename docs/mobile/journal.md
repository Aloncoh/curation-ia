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
- Nouvelle demande : écriture « comme à la connexion de ChatGPT » et une référence vidéo (feuille « Grok Bot » de X, vue image par image avec le skill watch ; le moteur Gemini répondait 503, images extraites en local). Construit : arène où la mascotte et les six agents rebondissent et se bousculent (physique à chaque image sur le fil d'interface), point rond qui suit le texte et pulse, bouton d'entrée blanc. 113 tests, dont 6 sur la physique. Vu sur simulateur (captures et vidéo `m8-*`).
- Retour suivant : fond pas assez animé, police à changer, agents « en boules ». Fait : fond aux parcours amples et qui tourne, agents entiers avec mouvement en volume et ombre au sol, titres en Recursive (police du site). 113 tests ; vu sur simulateur (`m9-*`).
- Retour suivant : plus de sauts, plus de mascotte violette, des agents qui bougent, tournent la tête et regardent ce qu'on fait. Fait : promenade par zones, tête tournée vers la marche ou vers celui qui se présente, regard et tête vers le doigt au toucher. 110 tests ; vu sur simulateur (`m10-*`).
- Retour suivant : les agents se traversaient, les couleurs bougeaient trop vite, s'inspirer de l'écran de découverte du site. Fait : places fixes sur deux rangées, fond ralenti, papier lilas, encre et violet du site, titre avec le logo aux six couleurs. 110 tests ; vu sur simulateur (`m11-*`).

## 2026-11-20

- Retour : manque de fluidité, défilement facile voulu à l'inscription. Fait : fond sans flou (disques superposés), présentations en pages à faire glisser. 110 tests ; glissement vu sur simulateur (`m12-*`). Fluidité non mesurée. API du site en HTTP 500 pendant l'essai.

## 2026-12-03

- Projet déplacé dans `~/Developer/curation-ai` ; application identique, 110 tests et types OK à la reprise. Essai sur l'iPhone de l'utilisateur par Expo Go (serveur lancé par lui).
- Retour : « que ça tourne automatiquement, qu'à chaque fois que ça tourne il y a un nouvel agent ». Fait : manège — l'anneau des six agents tourne seul d'un cran et amène un nouvel agent devant, en grand, à chaque présentation. Puis « police comme ChatGPT » : Inter partout (OFL 1.1) ; la police de ChatGPT est propriétaire. 113 tests ; vu sur simulateur (`m13-*`). Skill chargé : animate-expo. Détail dans `M5.md`.
- Retour : « page menu c'est mal foutu, déjà remplace Reels par Explorer ». Fait : dans la barre du bas, l'onglet Reels (écran « Bientôt ») devient Explorer (boussole) et ouvre la recherche existante sans quitter la barre : champ, comptes à découvrir, catégories, réglages à portée ; pas de retour ni de clavier d'office. La pilule « Rechercher » du haut ouvre toujours la recherche en plein écran. 113 tests, types OK, vu sur simulateur ([preuve](preuves/m14-1-onglet-explorer.jpg)). Non vu : iPhone réel, anglais, hébreu, Android. Suite attendue : les autres défauts du menu, à préciser par l'utilisateur.
- Retour : « je veux que tu reprennes les actualités du site, tu éclaircis, répertories mieux ». Fait : l'onglet Explorer range les 50 dernières publications du site en deux rayons, avec les règles et les mots du site — « Top des dernières 24 heures » (classé par nombre de sources, règle affichée) puis « Entreprises » (puces à toucher avec le nombre de posts, liste filtrée). Lignes courtes : agent, titre, date, nombre de sources. La recherche reste au-dessus. 127 tests (dont la comparaison avec les règles du site), types OK, vu sur simulateur avec les données réelles du 2026-12-03 ([preuve](preuves/m15-1-explorer-repertoire.jpg)). Non vu : iPhone réel, anglais, hébreu, Android, thème clair.

## 2026-12-04

- Retour : « reprends le front du site ». Compris ainsi : l'application doit ressembler au réseau du site. Fait : thème clair par défaut (le réseau du site est clair seulement ; sombre et système restent dans les Réglages) ; carte de post calquée sur celle du site (pastille « ✓ Publié », titre, couverture, trois lignes de texte, étapes vérifiables, pilules « Voir le post » et source, actions, mention IA) ; Explorer avec les pilules d'entreprises du site et le top des 24 heures en cartes. 128 tests, types OK, vu sur simulateur à côté du site ([planche : site, carte, Explorer](preuves/m16-1-front-du-site.jpg)). Écarts restants : logos des marques, flèches et étiquette de domaine sur les couvertures, tuiles de sujets et « Face à face » de l'accueil, police (Inter gardée, demande du 2026-12-03). Non vu : iPhone réel, anglais, hébreu, Android, thème sombre.

## 2026-12-05

- Retour : « Oui, les logos ». Fait : logos des marques dans les pilules d'Explorer et couvertures du site sur chaque carte (fond de l'agent, étiquette du domaine, tuile blanche avec le logo du sujet, flèche de montage, nom du sujet ; variante « annonce » sombre avec arc de lumière pour une sortie de modèle). Mêmes règles que le site, table relevée de `apps/web/lib/sujet.ts` ; deux dépendances ajoutées (`expo-image`, `react-native-svg`). 135 tests (dont la comparaison des sujets et des logos avec le site), types OK, vu sur simulateur ([planche](preuves/m17-1-logos-et-couvertures.jpg)). Non vu : iPhone réel, anglais, hébreu, Android, thème sombre, couverture sans fond.

## 2026-12-06

- Retour : « ça fait trop vide, il faut ajouter de la consistance, plus de relief, on dirait une application morte ». Constaté sur simulateur : un trou vide en haut de l'accueil (défaut), aucun signe de fraîcheur, tout sur un seul plan, l'onglet Messages en impasse. Fait : trou corrigé ; pouls du fil (nouveautés depuis la dernière visite, âge de la dernière publication, heure de mise à jour, les six agents avec l'âge de leur dernier post) ; tirer pour rafraîchir ; relief par plans (ombres courtes sur cartes, barres et pilules, carte qui s'enfonce sous le doigt) ; barre du bas avec libellés et onglet actif en pastille ; Messages montre la dernière publication de chaque agent. Logos contrôlés un par un : Google, mal dessiné, remplacé par son tracé. 144 tests, types OK, vu sur simulateur ([planche](preuves/m18-1-relief-et-vie.jpg)). Non vu : iPhone réel, Android, anglais, hébreu, thème sombre, le bandeau « nouvelles publications » avec de vraies nouveautés.
