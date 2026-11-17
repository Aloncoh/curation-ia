# Curation AI — application mobile (M1 à M4)

Application Android et iPhone en Expo SDK 58 / React Native 0.88. Depuis M4 (2026-11-17), elle lit les **vraies publications** par l'API v1 du site, en lecture seule, et s'ouvre sur les actualités de l'IA ; aucun compte, rien d'envoyé aux magasins. Cadre : ADR 0010 et ADR 0017 ; jalons : `docs/mobile/M1.md` à `docs/mobile/M4.md`.

Les exemples de la maquette restent disponibles sans réseau : `EXPO_PUBLIC_SOURCE=exemples npm run web`.

Au premier lancement : ouverture animée, puis « Bienvenue ». Les connexions Google, Apple et e-mail ne sont pas encore branchées ; **« Essayer la démonstration »** est un accès temporaire pour tester (`src/config.ts`). Dans « Mon profil » (en haut à gauche de chaque onglet) : Abonnements, Abonnés, Messages, langue (appareil, English, Français, עברית), centres d'intérêt, « Revoir l'ouverture » et « Quitter la démonstration ».

Interface en anglais, français et hébreu (ADR 0012 du dossier principal, ADR mobile 0004). En hébreu, l'écran se lit de droite à gauche ; sur téléphone, ce sens change au lancement suivant.

## Commandes (depuis `apps/mobile`)

| Commande | Effet |
|---|---|
| `npm install` | installe les dépendances de l'application seulement |
| `npm run fixtures` | recopie les exemples de la maquette dans `fixtures/exemples.json` et les images dans `assets/images` |
| `npm start` | lance Metro sur le port 8081 et affiche un QR code |
| `npm run web` | aperçu dans le navigateur (http://localhost:8081) ; avec l'API réelle, le navigateur est bloqué faute d'en-tête CORS : utiliser les deux commandes suivantes |
| `npm run relais` | relais local de l'API v1 pour l'aperçu web (http://localhost:8082, lecture seule) |
| `npm run web:reel` | aperçu web branché sur le relais |
| `npm run verifier` | types (`tsc`) puis tests (`jest`) |

## Essayer sur ton téléphone (Expo Go)

1. Installe **Expo Go** depuis l'App Store ou le Play Store (application gratuite).
2. Mets le téléphone et le Mac sur le **même Wi-Fi**.
3. Dans `apps/mobile`, lance `npm start`.
4. iPhone : vise le QR code avec l'appareil photo. Android : scanne-le depuis Expo Go.
5. À vérifier :
   - l'ouverture : fluidité, toucher pour passer, version courte à la réouverture, réduction des animations du téléphone ;
   - le parcours accueil → préférences → fil ;
   - la recherche avec le clavier ouvert : résultats visibles et touchables, bouton d'effacement, touche « Rechercher » ;
   - le défilement et le mode sombre.

Si Expo Go demande de créer un compte, arrête-toi : aucune inscription n'est prévue sans ton accord.

## Organisation

- `app/` : écrans (Expo Router) : bienvenue, préférences, onglets (fil, Reels, Relations, Groupes), recherche, publication, profil, espace personnel, messages, notifications, créer. `apercu-ouverture` : outil de développement (ouverture arrêtée à `?t=0…1`), désactivé hors développement.
- `src/ouverture/` : chronologie (fonctions pures) et composant de l'ouverture (Reanimated).
- `src/appareil/` : état gardé sur l'appareil (ouverture vue, démonstration, centres d'intérêt, langue).
- `src/textes/` : catalogues de l'interface (`en.ts` définit la forme, `fr.ts`, `he.ts` non relu), choix de la langue et sens de lecture (`contexte.tsx`).
- `src/fil/` : ordre de « Pour toi » selon les centres d'intérêt (formule en tête du fichier).
- `src/ressources/` : règles d'affichage du bouton d'une ressource (ADR 0011).
- `src/donnees/` : modèle provisoire et **couche d'accès unique** (`SourceDeDonnees`) ; aujourd'hui les exemples, demain l'API v1.
- `src/recherche/` : recherche locale (normalisation, lexique de termes proches, pertinence) ; même contrat que l'ADR 0008.
- `src/ui/` : thème repris de la maquette, composants, cartes.
- `tests/` : jest-expo (89 tests au 2026-11-03) ; `tests/setup.ts` et `tests/simulations/` remplacent les modules natifs sous Jest.
- `assets/fonts/` : Recursive (casual) et Atkinson Hyperlegible Next, licence SIL OFL 1.1 jointe.
