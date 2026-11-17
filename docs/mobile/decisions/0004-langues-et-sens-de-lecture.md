# ADR mobile 0004 : langues de l'interface et sens de lecture

**Statut :** acceptée (M3, 2026-11-03), dans le cadre de l'ADR 0012 du dossier principal ; police hébraïque en attente du choix de l'utilisateur
**Date :** 2026-11-03
**Décideurs :** l'utilisateur (langues, paquet partagé, calendrier, police) ; la session mobile (réalisation)

## Contexte

L'ADR 0012 fixe une interface en anglais, français et hébreu : langue choisie, sinon celle de l'appareil, sinon l'anglais ; l'hébreu de droite à gauche, les URL et le code de gauche à droite. Les textes de l'interface vivront dans un paquet partagé, compilé dans le site et l'application ; d'ici P4, l'application les garde chez elle. Avec Expo SDK 58, le sens de lecture suit `I18nManager` de React Native et ne change qu'au lancement suivant ; ce n'est pas possible dans Expo Go (guide « Localization », lu le 2026-11-02).

## Décision

1. **Catalogues en TypeScript** (`src/textes/en.ts`, `fr.ts`, `he.ts`). L'anglais, langue de secours, définit le type `Textes` ; une clé manquante dans une autre langue fait échouer la vérification des types. Les accords passent par de petites fonctions (`nombreExemples(n)`). Les clés sont prêtes à rejoindre le paquet partagé.
2. **Choix de la langue** gardé dans l'état de l'appareil (`langue`, `null` = suivre l'appareil), lu par expo-localization ; l'ancien code Android `iw` vaut l'hébreu.
3. **Sens de lecture** :
   - web : `lang` et `dir` posés sur la page, changement immédiat ;
   - téléphone : `I18nManager.allowRTL` et `forceRTL` au changement de langue, pris en compte au lancement suivant ; « Mon profil » le signale ;
   - styles logiques (`marginStart`, `paddingStart`, `borderStart…`) plutôt que gauche/droite ; icônes de direction retournées (`IconeDirection`) ;
   - noms et termes latins insérés dans une phrase hébraïque isolés (U+2068/U+2069) ; marque de sens (U+200F) quand une mention courte doit suivre le sens hébreu.
4. **Contenu dans sa propre langue** (`BlocContenu`) : les exemples français gardent leur sens dans une interface en hébreu. Aucune traduction de contenu n'est produite par l'application.
5. **Police hébraïque** : à choisir par l'utilisateur (`M3.md`). Sur le web, elle peut ne couvrir que les lettres hébraïques ; sur téléphone, elle remplacera les polices de l'interface en hébreu.

## Options considérées

| Option | Pour | Contre | Choix |
|---|---|---|---|
| **Catalogues TypeScript typés** | complétude vérifiée à la compilation ; fonctions pour les accords | format propre au projet | **retenue** |
| Bibliothèque i18n (i18next, FormatJS) | formats standard, pluriels ICU | dépendance de plus ; clés non vérifiées par les types sans outillage | écartée pour l'instant, à revoir avec le paquet partagé si le site en a besoin |
| Mise en page miroir calculée à la main, sans `I18nManager` | changement immédiat sur téléphone | à refaire dans chaque composant ; contraire au guide Expo | écartée |

## Compromis

Sur téléphone, passer à l'hébreu (ou en sortir) demande un redémarrage de l'application. Sur Android, un bloc de contenu dans l'autre sens que l'interface ne peut pas forcer sa direction (style `direction` réservé à iOS dans React Native 0.88) : le texte reste lisible mais suit l'alignement de l'interface.

## Conséquences

- Tout nouveau texte d'interface passe par les catalogues ; le test « mêmes clés, aucun texte vide » le garantit.
- À la fusion, la session principale déplace les catalogues dans le paquet partagé (ADR 0012).
- Vérification sur téléphone du sens de droite à gauche : avec une version compilée (P9 bis ou mise à jour de macOS).
