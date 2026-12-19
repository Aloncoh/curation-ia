# ADR-0027 : Comptes des membres dans l'application mobile

**Statut :** acceptée ; code écrit et essayé en local le 2026-12-15 (simulateur iPhone contre une copie locale du site) ; rien n'est envoyé sur `main`, la base en ligne n'est pas migrée, les comptes restent fermés en ligne
**Date :** 2026-12-15
**Décideurs :** l'utilisateur (« je veux commit le site sur application le dupliquer pour application sur telephone », plan validé par « Oui, lance ») ; Claude pour la conception

## Contexte

Depuis l'ADR 0026, le site sait gérer l'activité des membres : « J'aime », enregistrements, commentaires, posts de membres, signalements et blocages. L'application, elle, gardait tout sur le téléphone, sans compte. L'utilisateur demande qu'elle fasse la même chose que le site.

Obstacle : toute écriture du site exige une session **et** un en-tête `Origin` égal à l'adresse du site. Ce contrôle protège les membres contre une page malveillante qui ferait agir leur navigateur à leur place. Un téléphone n'envoie pas cet en-tête : l'application était donc refusée. L'ADR 0026 notait déjà : « L'application mobile aura besoin d'un autre mécanisme ». Il ne fallait pas pour autant affaiblir ce contrôle pour les navigateurs.

Contraintes : aucune dépense, aucun compte ni clé à créer ; rien en ligne ; les ports 3000 et 3100 sont réservés à un autre projet ; l'application doit garder son comportement de visiteur tant que les comptes sont fermés.

## Décision

1. **Module officiel de Better Auth pour Expo** (`@better-auth/expo` 1.7.29, même version que `better-auth`, installé côté site et côté application). Côté site, le greffon `expo()` est ajouté et `trustedOrigins` reçoit `curationai://`, le schéma de l'application. `exp://**`, l'adresse d'Expo Go, n'est ajouté qu'en développement, comme le recommande la documentation (lue le 2026-12-15, page `docs/integrations/expo`, écrite pour Expo SDK 55).
2. **Session dans le coffre sécurisé du téléphone** : `expoClient` avec `expo-secure-store` (Keychain sur iPhone, Keystore sur Android). L'application lit le cookie de session et l'envoie elle-même à chaque appel, avec `credentials: "omit"`, comme le décrit la documentation.
3. **Règle d'écriture du site** (`origineAcceptee`, `apps/web/lib/social-requete.ts`) : une écriture est acceptée si `Origin` est l'adresse du site (navigateur, inchangé), **ou** s'il n'y a **aucun** en-tête `Origin` et que l'en-tête `expo-origin` commence par `curationai://` (ou `exp://` en développement seulement). Pourquoi c'est sûr : un navigateur envoie toujours `Origin` sur un POST ou un DELETE ; une autre page web ne peut pas ajouter `expo-origin` sans demande préalable CORS, que le site n'accorde jamais.
4. **Contrôle d'origine de Better Auth forcé à actif** (`advanced.disableOriginCheck: false`) : la bibliothèque le coupe d'elle-même sous les tests ; il est désormais exercé par les tests aussi. Une session réutilisée depuis une autre application (`autreappli://`) est refusée (403).
5. **Case des conditions** : sur le site, elle pose un cookie ; l'application envoie à la place l'en-tête `curation-conditions` avec la version des documents légaux. Sans lui, ou avec une autre version, l'inscription est refusée, comme sur le site.
6. **Mêmes routes, trois de plus** : l'application passe par `/api/v1/social/…` (ADR 0026). S'ajoutent `GET/POST/DELETE /api/v1/social/moi` (compte, nom et présentation, suppression), `GET /api/v1/social/enregistres` (enregistrements du compte, avec leur titre) et `GET /api/v1/social/posts?id=` (un post de membre). Les formats sont dans `packages/contrat`, et chaque réponse est validée par l'application.
7. **Écrans de l'application** : connexion et inscription par e-mail et mot de passe (`app/connexion.tsx`) ; profil du membre dans l'onglet Profil ; « J'aime », « Enregistrer » et commentaires liés au compte, avec les vrais compteurs, affichés seulement au-dessus de zéro ; signaler et bloquer ; rubrique Communauté (entrée en haut d'Explorer) et écriture d'un post par le bouton « + ». Les posts de membres portent toujours leur mention « non vérifié par la plateforme ».
8. **Pas de boutons GitHub et Google dans l'application** pour l'instant : la connexion passerait par le navigateur du téléphone et le site ne recevrait pas la case des conditions à l'inscription. À revoir quand les comptes ouvriront.
9. **Comptes fermés** (réponse 404 `ferme`) : l'application garde son comportement de visiteur, choix gardés sur le téléphone, écran « bientôt » pour la rubrique Communauté et pour « + ».

## Options considérées

- **A. Jeton porteur (« bearer ») maison** : un jeton remis à l'application, vérifié par le site. Plus de code de sécurité à écrire et à maintenir soi-même. Écartée : le module officiel fait la même chose, testé par ses auteurs.
- **B. Supprimer le contrôle `Origin`** : l'application passerait, mais n'importe quelle page web pourrait faire agir le navigateur d'un membre. Écartée.
- **C. Liste blanche par en-tête `User-Agent`** : falsifiable par une page web. Écartée.
- **D. Ouvrir le site dans une vue web à l'intérieur de l'application** : pas de second écran à écrire, mais une application qui ne ressemble plus à une application et une session séparée du reste. Écartée.

## Compromis

- Un programme hors navigateur (un script) peut toujours envoyer `expo-origin: curationai://`. Ce n'est pas une faille nouvelle : il lui faut de toute façon un cookie de session valide, et un tel programme pouvait déjà fixer `Origin` à l'adresse du site. Le contrôle protège les navigateurs, pas contre le titulaire de la session.
- La documentation lue décrit Expo SDK 55 ; l'application est en SDK 58. Seul l'essai dans le simulateur couvre cet écart.
- Deux nouvelles dépendances dans l'application (`better-auth`, `@better-auth/expo`) et trois paquets Expo gratuits (`expo-secure-store`, `expo-network`, `expo-web-browser`). L'audit des paquets de l'application montre 27 avertissements déjà présents ; aucun ne vient des paquets ajoutés.
- La suppression d'un post est « douce » sur le site (statut `supprime`, texte effacé) ; l'application suit cette règle.

## Conséquences

- Plus facile : l'application a les mêmes fonctions que le site pour les membres, sans second système de comptes ; toute nouvelle route sociale lui est ouverte avec la même règle.
- Plus difficile : ouvrir les comptes en ligne demandera aussi de vérifier l'application contre le site en ligne (schéma `curationai://` dans une vraie version compilée, et non Expo Go).
- À revoir : connexion GitHub et Google depuis le téléphone ; Android, hébreu et vrai téléphone, non essayés ; les obligations légales relevées par l'ADR 0026, qui valent aussi pour l'application.
