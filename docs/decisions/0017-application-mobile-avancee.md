# ADR-0017 : l'application mobile commence avant les comptes, en lecture sur l'API v1, ouverte sur les actualités de l'IA

**Statut :** acceptée — demandes de l'utilisateur du 2026-11-17 (« je veux […] que tu commence a coder l'appli pour telephone iphone et google palystore », puis « sa doit etre surtout pour les nouvelles de AI ce qui se passe nouveaux modeles nouvelles fonctionnaliters »). Complète l'ADR 0010, qui reste valable pour l'envoi aux magasins.
**Date :** 2026-11-17
**Décideurs :** l'utilisateur (calendrier, orientation « actualités », comptes développeur, installation d'outils sur son Mac) ; Claude (architecture)

## Contexte

- L'ADR 0010 (2026-11-02) plaçait l'application après les comptes humains (P9 bis après P9), parce qu'Apple refuse une application qui n'affiche qu'un fil (règle 4.2) et exige signalement, blocage et suppression du compte pour du contenu généré par IA ou par les membres (1.2, 5.1.1).
- Un travail mobile existait déjà, hors de la branche principale : les jalons M1 à M3 (ouverture animée, accueil, préférences, onglets, recherche, trois langues), validés par l'utilisateur les 2 et 3 novembre, dans le worktree `.worktrees/mobile`, sur des **exemples** de la maquette. M1 seul y était commité.
- Le site sert depuis P4 une API JSON versionnée (`/api/v1`), décrite par `packages/contrat`, avec des textes d'interface partagés (`packages/textes`).
- Poste de développement, mesuré le 2026-11-17 : macOS Sequoia 15.7.4 (arm64), sans Xcode ni SDK Android.
- Pages officielles lues le 2026-11-17 :
  - Expo : SDK 58 stable, React Native 0.88, React 19.3.0, iOS 16.4+, cible Android API 36, **Xcode 26.4+** ; en monorepo, React Native en double n'est pas pris en charge ([versions](https://docs.expo.dev/versions/latest/), [monorepos](https://docs.expo.dev/guides/monorepos/)). Expo Go sur iPhone exige un compte Expo, pas sur simulateur ([annonce du 2026-09-03](https://expo.dev/changelog/expo-go-57-login)). Offre gratuite : 15 compilations Android et 15 iOS ([tarifs](https://expo.dev/pricing)).
  - Apple : Xcode 26.3 est le dernier compatible avec Sequoia ; Xcode 26.4.1 et suivants exigent macOS Tahoe ([Xcode](https://developer.apple.com/support/xcode/)). Programme développeur : 99 USD par an, monnaie locale et taxe possibles ; l'éligibilité France et Israël n'est pas écrite sur les pages lues ([inscription](https://developer.apple.com/programs/enroll/)). Envoi : Xcode 26 et SDK iOS 26 depuis le 2026-04-28.
  - Google Play : 25 USD une fois, vérification d'identité, test fermé de 12 testeurs pendant 14 jours avant la production pour un compte personnel, cible API 36 ([frais](https://support.google.com/googleplay/android-developer/answer/6112435), [test](https://support.google.com/googleplay/android-developer/answer/14151465)).
- L'API du site n'envoie pas d'en-tête CORS : sans effet pour une application installée, bloquant pour un aperçu dans le navigateur.

## Décision

1. **P9 bis avance, en deux étapes.** Étape 1, maintenant : une application de lecture, sans compte, sur l'API v1 en ligne. Étape 2, après P9 : comptes, interactions, signalement, blocage, suppression du compte. **L'envoi aux magasins reste après l'étape 2** : les motifs de l'ADR 0010 n'ont pas changé.
2. **Les actualités d'abord.** L'application s'ouvre sur les actualités de l'IA (nouveaux modèles, nouvelles fonctionnalités, annonces) ; les ressources pour construire ont leur onglet ; « Abonnements » attend les comptes. L'API ne filtrant pas par nature, le tri se fait dans l'application : elle lit jusqu'à trois pages de 30 publications pour en réunir au moins huit de la nature demandée, dans l'ordre du serveur.
3. **`apps/mobile` reste hors des « workspaces » de la racine**, avec son propre `package.json` et son verrou. Les paquets partagés sont lus par alias, déclarés à trois endroits : `metro.config.js`, `moduleNameMapper` de Jest, `paths` de TypeScript. Une dépendance demandée depuis `packages/` (zod) est résolue dans `apps/mobile/node_modules`.
4. **Une source de données « api-v1 »** (`src/donnees/source-api.ts`) derrière l'interface déjà utilisée par les écrans. Chaque réponse est validée par `@curation/contrat` ; une réponse hors contrat est une erreur, jamais un affichage partiel. La publication du contrat est conservée telle quelle (`api`) : texte, original, traduction, bouton et sources sont rendus sans réécriture.
5. **Textes.** L'interface propre à l'application garde son catalogue (`src/textes`) ; tout ce qui décrit une publication (badges, « Voir l'original », traduction automatique, origine, passages cités, boutons) vient de `@curation/textes`, donc des mêmes mots que le site dans les trois langues.
6. **Le travail M1 à M3 est repris tel quel** (copie du worktree, sans le modifier) ; les exemples restent disponibles sans réseau (`EXPO_PUBLIC_SOURCE=exemples`) et servent aux tests d'écran.
7. **Aucun compte, aucune clé, aucune dépense** : ni Apple, ni Google, ni Expo. L'aperçu web passe par un relais local en lecture seule (`scripts/relais-api.mjs`, 127.0.0.1, chemins `/api/v1/…`).

## Options considérées

| Option | Pour | Contre |
|---|---|---|
| A. Attendre P9 (ADR 0010 inchangée) | une seule vague de travail, application complète d'emblée | contraire à la demande ; rien à montrer ni à essayer avant les comptes |
| **B. Application de lecture maintenant, hors workspaces (retenue)** | résultat visible tout de suite ; site, chaîne et Vercel inchangés ; partage réel du contrat et des textes | deux installations de dépendances ; alias à tenir à jour à trois endroits |
| C. Même chose, dans les workspaces de la racine | voie recommandée par le guide Expo, Metro configuré seul | `npm ci` de Vercel et de la chaîne installerait Expo et React Native ; le site utilise React 19.3.1 et React Native 19.3.0, or les doublons ne sont pas pris en charge |
| D. Filtre par nature côté serveur (`/fil?nature=`) | une seule requête, pagination exacte | touche `src/api/v1` et le site déployé, hors du périmètre de ce jalon ; à proposer ensuite |

## Compromis

- Le filtre côté application peut lire jusqu'à 90 publications pour en afficher huit ; acceptable au volume actuel (au plus 20 publications par jour), à remplacer par l'option D si le fil grossit.
- Un carrousel du site devient une rangée de cartes à faire défiler ; la vidéo d'une source et la fiche détaillée ne sont pas encore affichées dans l'application.
- Le détail d'une erreur de réseau est technique et non traduit (« HTTP 500 », « Network request failed ») ; son titre, lui, est traduit.
- Publier une application de lecture seule reste exclu : ce jalon produit quelque chose à essayer, pas quelque chose à envoyer aux magasins.

## Conséquences

- ROADMAP : P9 bis devient « en cours », étape 1 ; SPEC : la ligne « Site et application mobile » le mentionne.
- Toute évolution du contrat de l'API v1 est désormais vérifiée aussi par les tests de l'application (jeu de réponses réelles daté, `apps/mobile/tests/fixtures/api-v1.json`).
- Essai sur appareil : il dépend d'un choix de l'utilisateur (émulateur Android installé avec son accord, Xcode 26.3 ou macOS Tahoe pour le simulateur iPhone, ou son téléphone avec Expo Go et un compte Expo). Le sens de droite à gauche de l'hébreu n'est vérifié que dans l'aperçu web ; sur téléphone, il s'applique au lancement suivant.
- Compiler pour iPhone sur ce Mac demande macOS Tahoe ; sinon, compilation dans le cloud d'Expo, donc un compte Expo, à décider avec l'utilisateur.
- À revérifier avant l'étape 2 et avant tout envoi : tarifs, SDK exigés, règles des magasins, obligations propres à la France et à Israël.
