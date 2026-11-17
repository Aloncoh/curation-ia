# ADR mobile 0001 : socle Expo SDK 58, Expo Router, tests jest-expo

**Statut :** acceptée (décision technique de Claude, signalée à l'utilisateur)
**Date :** 2026-11-02

## Contexte

L'ADR 0010 retient Expo / React Native pour l'application. MOBILE.md demande une application isolée dans `apps/mobile`, sans dépendance installée à la racine. Le projet principal teste avec Vitest. Le Mac de développement n'a pas Xcode (macOS Sequoia 15.7.4).

## Décision

1. **Expo SDK 58** (`expo@58.0.22`, React Native 0.88.1, React 19.3.0 ; version `latest` sur npm le 2026-11-02), versions des modules prises dans `bundledNativeModules.json` du SDK.
2. **Expo Router** (routes par fichiers dans `app/`), sans en-têtes natifs : barres dessinées par l'application pour garder l'identité.
3. **Tests : jest-expo + React Native Testing Library + `expo-router/testing-library`.** Écart avec Vitest, propre à `apps/mobile`.
4. Seuls des modules utilisables dans **Expo Go** : l'utilisateur peut essayer sans compte développeur ni compilation.

## Options considérées

| Option | Pour | Contre |
|---|---|---|
| **jest-expo** | préréglage officiel d'Expo ; simule les modules natifs ; routeur testable | deuxième outil de test dans le dépôt |
| Vitest | même outil que le serveur | React Native n'est pas pris en charge officiellement ; simulations à écrire soi-même |
| Navigation React seule | moins de dépendances | liens profonds et web à refaire ; Expo Router est le choix par défaut d'Expo |

## Compromis

Deux outils de test dans le monorepo : la logique pure (recherche, mise en forme) reste sans dépendance à React Native, donc déplaçable vers `packages/` et Vitest au moment de la fusion.

## Conséquences

- `npm test` dans `apps/mobile` lance jest ; la racine n'est pas touchée.
- Sous Jest, la police d'icônes est simulée (`tests/ecrans.test.tsx`).
- M2 (2026-11-02) : Reanimated 4.7.1 et Worklets 0.13.0 ajoutés pour l'ouverture. Leurs simulations officielles ne se chargent pas sous Jest ; `tests/setup.ts` installe une simulation minimale du projet (`tests/simulations/`), et la chronologie de l'ouverture est testée en fonctions pures.
- Compilation native : impossible sur ce Mac avec SDK 58 (Xcode 26.4 exige macOS Tahoe). À trancher avant P9 bis : mise à jour de macOS, ou compilation EAS (compte Expo).
