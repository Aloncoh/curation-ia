# ADR-0022 : Connexion des membres par GitHub et Google

**Statut :** acceptée pour le code, construit le 2026-12-06 et en ligne le même jour sans clés : la connexion reste inactive. L'ouverture attend les clés de l'utilisateur, la vérification des obligations légales (SPEC §7.12) et son accord pour la migration de la base en ligne.
**Date :** 2026-12-06
**Décideurs :** l'utilisateur (méthode de connexion, plan, comptes chez GitHub et Google, ouverture), Claude (voie technique)

## Contexte

L'inscription est l'étape 4 du réseau (STATE.md). Le 2026-12-06, l'utilisateur a choisi la méthode : « GitHub + Google », l'e-mail et Apple plus tard, puis validé le plan (« Oui, lance »). SPEC §7.12 exige que les obligations de confidentialité soient vérifiées sur sources officielles avant l'ouverture des comptes ; cet ADR ne couvre que la construction.

Contraintes du projet : aucun secret dans le dépôt ; aucun compte créé ni clé saisie à la place de l'utilisateur ; la base en ligne n'est migrée qu'avec son accord ; les lectures de la base sont comptées (ADR 0019) ; le site ne lit la base que par l'API v1 (ADR 0010).

## Ce que les sources disent (lues le 2026-12-06)

- **Better Auth** (better-auth.com/docs, pages installation, Next.js, adaptateur Drizzle, GitHub, Google) : compatible avec Next.js 16 ; adaptateur Drizzle avec `provider: "sqlite"` ; tables `user`, `session`, `account`, `verification`, renommables ; GitHub exige le droit `user:email`. La compatibilité avec libSQL n'est pas documentée. Registre npm : version 1.7.29, licence MIT, dépendances paires `next ^16` et `drizzle-orm ^0.45.2`.
- **Auth.js** (authjs.dev) : « The Auth.js project is now part of Better Auth » ; l'installation proposée reste `next-auth@beta`.
- **GitHub** (docs.github.com, OAuth Apps) : jusqu'à 10 adresses de retour par application ; `user:email` donne les adresses e-mail, `read:user` le profil.
- **Google** (support.google.com/cloud, validation et audience des applications OAuth) : pas de validation exigée pour une application limitée aux droits non sensibles ; le mode « test » plafonne à 100 utilisateurs.
- Non trouvé : les règles de Google pour un site en `vercel.app` ; les consignes de marque de Google pour le bouton.
- Lu dans le code installé, pas dans la documentation : la télémétrie de la bibliothèque est coupée par défaut ; ses champs et ses options (`storeStateStrategy`, `updateAccountOnSignIn`, `deleteUser`, `cookieCache`).

## Décision

1. **Bibliothèque : Better Auth 1.7.29**, installée dans `apps/web`, avec son adaptateur Drizzle sur la base du site.
2. **Tables à part** (`src/membres/schema.ts`) : `member`, `member_session`, `member_identity`, `member_verification`. Dates en texte ISO 8601 UTC, comme le reste de la base. Le nom `account` reste aux comptes publics du site (ADR 0004).
3. **Migrations à part** : dossier `drizzle-membres/`, journal `__membres_migrations`, commandes `npm run membres:generate` et `npm run membres:migrate`. Motif : les commandes de la chaîne s'arrêtent dès qu'une migration du dossier commun est en attente (`src/cli/shared.ts`) ; une migration des membres envoyée avant d'être appliquée en ligne aurait arrêté la publication. `membres:migrate` refuse une base distante sans l'option `--base-en-ligne`.
4. **Sans configuration, rien n'existe** : sans `CURATION_MEMBRES_SECRET`, `CURATION_MEMBRES_URL` et au moins une paire de clés (`CURATION_GITHUB_ID` / `_SECRET`, `CURATION_GOOGLE_ID` / `_SECRET`), les adresses `/api/auth/…` répondent 404, les boutons sont inactifs et aucune table des membres n'est lue. Le code peut donc être en ligne avant la migration.
5. **Données gardées** : nom, e-mail, adresse de l'avatar, identifiant chez le fournisseur, instant et version des conditions acceptées. Les jetons du fournisseur, l'adresse IP et le navigateur ne sont jamais écrits en base ; l'aller-retour chez le fournisseur est suivi dans un cookie, pas en base.
6. **Conditions** : un compte n'est créé que si la case a été cochée juste avant (cookie de dix minutes posé par la page) ; la connexion d'un membre existant ne la redemande pas.
7. **Pages** : `/inscription` (deux boutons, phrase sur les données, case non cochée, « Continuer sans compte ») et `/profil` (ce que le site garde, déconnexion, suppression immédiate du compte). Les boutons « Créer un compte » du site deviennent des liens vers `/inscription`.
8. **Exception à l'ADR 0010** : la bibliothèque lit et écrit ses quatre tables directement ; le reste du site continue de passer par l'API v1.

## Options envisagées

### A. Better Auth (retenue)
Maintenue, licence MIT, prévue pour Next.js 16, tables et noms adaptables. Coût : une dépendance de plus, et un comportement à vérifier par des tests (fait).

### B. Auth.js (next-auth)
Connue, mais encore en bêta pour sa version 5 et désormais rattachée à Better Auth : pas un bon point de départ pour un nouveau projet.

### C. Écrire le protocole OAuth à la main
Aucune dépendance et un schéma exactement à nous, mais le code le plus sensible du site (état, cookies, sessions) serait le nôtre, sans relecture extérieure.

### D. Mettre les tables dans le schéma et le dossier de migrations communs
Plus simple, mais lie la chaîne de publication à une migration qui attend un accord : écartée (voir Décision, point 3).

## Compromis

- La bibliothèque attend des colonnes que nous laissons vides (jetons, adresse IP, navigateur, mot de passe) : un peu de schéma inutile contre l'assurance de rester sur son chemin normal.
- Deux journaux de migrations dans la même base : une commande de plus à connaître, contre une chaîne qui ne dépend pas des comptes.
- La session est relue dans son cookie signé pendant cinq minutes : moins de lectures de la base, mais une déconnexion faite ailleurs peut mettre jusqu'à cinq minutes à se voir sur un autre appareil.
- Les deux champs des conditions sont « facultatifs » pour la bibliothèque (elle contrôle les champs avant notre garde-fou) et obligatoires en base.

## Conséquences

- Plus facile : ouvrir la connexion revient à saisir des clés et à lancer une migration ; ajouter l'e-mail ou Apple plus tard se fait dans la même bibliothèque.
- Plus difficile : une mise à jour de Better Auth peut changer ses tables ; les tests du parcours (`apps/web/tests/membres.test.ts`) servent d'alerte.
- À revoir : le lien entre un membre et un compte public du site (table `account`, type `human`) quand les profils publics ouvriront ; la connexion dans l'application mobile ; les pages légales, qui disent encore que les comptes ne sont pas ouverts.

## Révision du 2026-12-06 : e-mail avec mot de passe

Demande de l'utilisateur, le jour même : « tu dois ajouter inscription par mail avec mot de passe ». Construit le 2026-12-06, code en ligne le même jour ; cette voie reste fermée en ligne.

- **Décision** : `emailAndPassword` de la même bibliothèque, ouvert seulement si `CURATION_MEMBRES_EMAIL=oui` ; dix caractères au moins ; le mot de passe n'est gardé que sous forme d'empreinte, dans `member_identity.password`.
- **Risque traité** : sans vérification de l'adresse, quelqu'un peut créer un compte avec l'adresse d'un autre. La bibliothèque rattache une connexion GitHub ou Google à un membre existant de même adresse ; nous refusons ce rattachement quand le membre a été créé par mot de passe et que son adresse n'est pas prouvée (`apps/web/lib/membres.ts`, testé).
- **Risques non traités, à régler avant l'ouverture en ligne** : (1) pas de vérification de l'adresse ni de « mot de passe oublié » sans service d'envoi d'e-mails — compte à créer par l'utilisateur, tarif à vérifier ; (2) la limite de tentatives de la bibliothèque est en mémoire, donc sans effet sur des fonctions sans état comme celles de Vercel : il faudra la compter en base ; (3) le message « un compte utilise déjà cette adresse » révèle qu'une adresse est inscrite.
- **Conséquence** : les « données gardées » du point 5 incluent désormais l'empreinte d'un mot de passe ; la page d'inscription le dit (« Votre mot de passe n'est jamais gardé en clair »).

## Actions

1. [x] Bibliothèque installée, tables et migration locale, pages, textes en trois langues, tests (2026-12-06).
2. [x] Essai dans le navigateur en local avec un membre fictif et GitHub simulé : inscription, profil, déconnexion, suppression (2026-12-06).
3. [ ] Essai réel en local : l'utilisateur crée l'application OAuth GitHub et le client OAuth Google, saisit les clés et se connecte lui-même.
4. [ ] Obligations vérifiées sur sources officielles (RGPD, règlement sur les services numériques, droit israélien) et pages légales mises à jour.
5. [ ] Ouverture en ligne : clés dans Vercel par l'utilisateur, migration de la base en ligne avec son accord, envoi sur son « envoie ».
6. [ ] À lire avant l'ouverture : consignes de marque de Google pour le bouton, règles de Google pour un site en `vercel.app`.
