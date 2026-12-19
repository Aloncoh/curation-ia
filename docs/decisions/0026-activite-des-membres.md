# ADR-0026 : Activité des membres — « J'aime », enregistrements, commentaires, posts, modération

**Statut :** acceptée ; code écrit et testé en local le 2026-12-14 ; rien n'est envoyé sur `main`, la base en ligne n'est pas migrée, les comptes restent fermés en ligne
**Date :** 2026-12-14
**Décideurs :** l'utilisateur (« On va travailler la fonctionnalités création de compte activités de compte like partage comment Création de post », plan en quatre étapes validé par « Oui, lance ») ; Claude pour la conception

## Contexte

La connexion des membres existe depuis l'ADR 0022 (GitHub, Google, e-mail avec mot de passe en local), mais un membre ne pouvait rien faire de son compte : « J'aime » et « Enregistrer » restaient dans le navigateur, sans compteur ; les commentaires affichaient un état vide ; aucun membre ne pouvait publier. La SPEC §7.12 demande pour P9 : profil, publications des membres, commenter, réagir, enregistrer, partager, blocages, signalements et modération, avec des avis humains séparés des analyses IA et des compteurs qui partent de zéro.

Contraintes : aucune dépense ; pas de second service ; l'application mobile doit pouvoir s'en servir sans second développement ; les comptes ne sont pas ouverts en ligne (pas de clés dans Vercel, base en ligne non migrée), donc rien ne doit lire les tables des membres tant qu'ils sont fermés.

## Décision

1. **Sept tables à côté de celles de la connexion** (`src/membres/schema.ts`, migration `drizzle-membres/0001_activite.sql`, journal à part) : `member_profile`, `member_like`, `member_save`, `member_comment`, `member_post`, `member_report`, `member_block`. Toutes liées au membre avec suppression en cascade.
2. **Une « cible » en texte** désigne ce sur quoi porte une action : `p:<id>` pour une publication des agents, `m:<id>` pour un post de membre (`c:<id>` pour signaler un commentaire). Une seule table de « J'aime », une seule d'enregistrements et une seule de commentaires servent donc aux deux.
3. **Un module sans dépendance au site** (`src/membres/social.ts`) porte toutes les règles et valide toutes les entrées par schéma (zod). Il reçoit l'identifiant du membre déjà authentifié et ne fait confiance à rien d'autre.
4. **Routes `/api/v1/social/…`** (états, réactions, commentaires, signalements, blocages, posts) : le site et, plus tard, l'application passent par elles. Toute écriture exige une session **et** un en-tête `Origin` égal à l'adresse configurée du site. Comptes fermés : réponse 404 `ferme`, aucune table lue.
5. **Compteurs réels, à partir de zéro** : le nombre de « J'aime » et de commentaires ne s'affiche que s'il est supérieur à zéro. Le fil demande les états de tous ses posts en un seul appel (50 cibles au plus).
6. **Le goût local est conservé** : pour un visiteur, « J'aime » et « Enregistrer » restent dans le navigateur comme avant (ils nourrissent le fil « Pour vous »). Pour un membre, ils sont en plus écrits sur son compte, qui fait foi pour l'affichage.
7. **Commentaires** : texte brut de 1 000 caractères au plus, un seul niveau de réponses, suppression par l'auteur (le texte est effacé de la base), 30 par heure et par membre.
8. **Posts de membres** : trois types (`decouverte`, `projet`, `test`), titre, texte brut de 20 à 2 000 caractères et **un lien https obligatoire**, 5 par jour et par membre. Ils vivent dans une rubrique à part, « Communauté », et portent toujours la mention « Post de membre — non vérifié par la plateforme » ; un `test` porte « Test déclaré par ce membre — non vérifié par la plateforme ». Ils ne sont jamais mêlés au fil des agents ni présentés comme des analyses.
9. **Publication immédiate, modération après coup** : un post ou un commentaire est visible dès qu'il est écrit ; tout membre peut le signaler avec un motif ; les modérateurs (adresses vérifiées listées dans `CURATION_MODERATEURS`) le masquent ou écartent le signalement sur `/moderation`. Un membre peut bloquer un autre membre : ses contenus ne lui sont plus rendus.
10. **Suppression du compte** : elle efface aussi toute l'activité du membre, les signalements qui visaient ses contenus et les réactions et commentaires laissés sous ses posts.

## Options considérées

- **A. Tables par type de cible** (un « J'aime » pour les publications, un autre pour les posts de membres) : clés étrangères complètes, mais le double de tables, de routes et de tests. Écartée ; la cible en texte est validée par motif et son existence vérifiée à chaque écriture.
- **B. Mettre les posts de membres dans la table `post` des agents** : un seul fil, mais cette table exige une actualité sourcée, un niveau de preuve et passe par les contrôles de citations. Un post de membre n'est pas une analyse sourcée ; les mêler brouillerait la règle « avis humains séparés des analyses IA ». Écartée.
- **C. Relecture avant publication** : rien n'est visible sans l'accord de l'éditeur. Plus sûr, mais chaque commentaire attendrait une seule personne. Écartée par défaut ; elle reste possible en changeant le statut de départ (`visible` → un statut d'attente).
- **D. Service de commentaires externe** : compte tiers, données chez un tiers, identité visuelle étrangère. Écartée.

## Compromis

- La cible en texte n'a pas de clé étrangère vers `post` (autre journal de migrations) : une publication retirée garde ses « J'aime » en base, mais ils ne sont plus affichés ni acceptés.
- La session est relue dans son cookie signé pendant cinq minutes (ADR 0022) : un compte supprimé ailleurs peut encore tenter une écriture pendant ce délai ; elle échoue sur la clé étrangère du membre.
- La modération repose sur une seule personne et sur le signalement par des membres connectés. Un visiteur sans compte ne peut pas signaler.
- Le contrôle d'origine suppose un navigateur. L'application mobile aura besoin d'un autre mécanisme (jeton), à décider à son jalon.
- Pas de notification à l'auteur d'un contenu masqué, pas de recours : à revoir avec les obligations légales.

## Conséquences

- Plus facile : toute nouvelle interaction sur une publication ou un post de membre réutilise la même cible et les mêmes routes ; l'application mobile a déjà son API.
- Plus difficile : ouvrir en ligne demande désormais, en plus des clés, la migration `0001_activite`, une liste de modérateurs et la mise à jour des pages légales (les données gardées ne sont plus seulement celles de la connexion).
- À revoir : la vérification des obligations de modération et de confidentialité (SPEC §7.12) ; les abonnements entre comptes et le fil « Abonnements », non construits ici ; la recherche dans les posts de membres.

## Obligations légales relevées le 2026-12-14 (recherche documentaire, pas un avis juridique)

Sources lues ce jour : règlement (UE) 2022/2065 (DSA) et RGPD sur EUR-Lex (versions du Journal officiel, rectificatifs non contrôlés), CNIL, service-public, décision du Conseil d'État n° 459724, traduction anglaise non officielle de la loi israélienne après l'amendement n° 13 (gov.il). **Légifrance n'a pas pu être lu** (accès refusé, non contourné) : le texte actuel de la LCEN et du décret n° 2021-1362 reste à vérifier.

Écarts entre ce qui est construit et ce que les textes lus demandent :

1. **Signalement ouvert à tous** (DSA art. 16) : aujourd'hui réservé aux membres connectés. Il faut un formulaire public ou une adresse, avec l'adresse exacte du contenu, une explication, le nom et l'e-mail du notifiant, un accusé de réception et la décision communiquée.
2. **Motifs envoyés à l'auteur d'un contenu masqué** (DSA art. 17) : aujourd'hui rien n'est envoyé.
3. **Points de contact publics** pour les autorités et pour les utilisateurs (DSA art. 11 et 12), et **conditions générales qui décrivent la modération** (art. 14).
4. **Notice de confidentialité** à mettre à jour (RGPD art. 13) : nouvelles données, ce qui est public, bases légales, durées de conservation, prestataires, transferts vers les États-Unis ; y nommer les droits d'accès et de rectification (loi israélienne, art. 11), avec une version en hébreu.
5. **Accès et export des données sur demande** (RGPD art. 15 et 20) : seule la suppression existe.
6. **Registre minimal des traitements et consigne en cas de violation de données** (RGPD art. 30 et 33).
7. **Âge minimal** : 15 ans en France pour consentir seul (loi Informatique et Libertés, art. 45) ; le fournisseur de connexion ne transmet pas l'âge.
8. **Conservation des données d'identification des auteurs** (LCEN art. 6 et décret n° 2021-1362) : elle pourrait entrer en conflit avec la suppression immédiate et totale du compte. Non tranché tant que le texte n'est pas lu.

Les micro-entreprises sont dispensées du rapport de transparence (DSA art. 15(2)) et de la section 3 (art. 19), pas des articles 11, 12, 14, 16, 17 et 18.

Incertitudes qui commandent le reste : le DSA vise les services « fournis normalement contre rémunération » — son application à un site sans revenus n'est tranchée par aucune source lue ; le lieu d'établissement de l'éditeur (France ou Israël) décide du besoin d'un représentant dans l'Union ; le statut de micro-entreprise d'un particulier sans activité économique n'est pas écrit.

**Décisions pour l'utilisateur** : lieu d'établissement, âge minimal, identité affichée de l'éditeur, conservation après suppression du compte. Décidé par l'utilisateur le 2026-12-18 (« Tout effacer ») : rien n'est conservé après la suppression d'un compte, messages signalés compris. Le point 8 ci-dessus reste à vérifier sur le texte officiel.

## Révision du 2026-12-16 : notifications, export, signalement sans compte

Écarts 1, 2 et 5 traités dans le code, en local (migration `0002_suites`, `src/membres/compte.ts`) :

- **Notifications d'activité** : commentaires et réponses reçus, « J'aime » réunis par post, contenu masqué. Elles ne sont pas copiées dans une table : elles sont relues dans l'activité, donc un contenu retiré, un membre bloqué ou un compte supprimé n'en laisse aucune. Seule la date de dernière ouverture est gardée (`member_seen`). Option écartée : une table de notifications, plus rapide à gros volume mais à tenir à jour à chaque retrait.
- **Motif de modération** : obligatoire pour masquer, gardé dans `member_moderation`, montré à l'auteur avec un lien vers le contact du site. Le nom de la personne qui a signalé ne lui est jamais donné.
- **Signalement sans compte** (`/signaler`) : contenu visé montré, explication, nom, e-mail, déclaration de bonne foi, numéro de reçu. Limites : 5 par jour et par e-mail, 200 par jour au total. Adresse IP non gardée.
- **Export** : `/api/v1/social/export`, fichier JSON depuis `/profil`, sans empreinte de mot de passe ni donnée écrite par un autre membre.

Restent à faire ou à décider : l'accusé de réception et la décision ne partent pas par e-mail (pas de service d'envoi) — l'adresse est montrée au modérateur, qui doit répondre à la main avant de décider ; un membre qui signale n'est pas informé de la suite ; le recours passe par le contact général ; la durée de garde du nom et de l'e-mail des signalements n'est pas fixée ; la limite globale peut être épuisée par un abus ; les pages légales ne décrivent pas encore ces données. Écarts 3, 4, 6, 7 et 8 inchangés.

**Âge (décision de l'utilisateur, 2026-12-16, « tout age »)** : aucun âge minimal. Les conditions et la page d'inscription demandent l'accord d'un parent quand la loi l'exige (en France, avant 15 ans). Le site ne demande pas l'âge et ne vérifie pas cet accord : risque restant, à faire relire avant l'ouverture. GitHub et Google appliquent leurs propres âges minimaux.

**Lieu d'établissement (réponse de l'utilisateur, 2026-12-16)** : Israël. Textes relus ce jour sur des copies non officielles (gdpr-info.eu, eu-digital-services-act.com), EUR-Lex n'ayant pas rendu de contenu ; pas un avis juridique :

- RGPD art. 3(2) et 27 : un responsable hors de l'Union qui s'adresse à des personnes dans l'Union désigne par écrit un représentant dans l'Union, sauf traitement occasionnel et sans risque probable. Le seul fait d'être accessible ne suffit pas (considérant 23), mais le site est en français et des comptes permanents ne semblent pas « occasionnels » : à traiter comme probable.
- DSA art. 13 : représentant légal aussi, personne physique ou morale, sans exemption lue pour les petites structures. Reste incertain pour un site sans revenus (art. 3(a), « service » au sens de la directive 2015/1535, non lue).
- La Commission liste toujours Israël parmi les pays au niveau de protection reconnu (page officielle lue).
- Représentant (réponse de l'utilisateur, 2026-12-17) : un proche en France est prêt à l'être. Ce que le rôle implique, lu le même jour sur les mêmes copies non officielles :
  - mandat écrit (RGPD art. 27(1) et (4)) ; il reçoit les demandes des autorités et des membres ;
  - son identité et ses coordonnées sont données aux membres (RGPD art. 13(1)(a)) ; si le DSA s'applique, son nom, son adresse postale, son e-mail et son téléphone sont publics (art. 13(4)) ;
  - si le DSA s'applique, il peut être tenu responsable (art. 13(3)). L'art. 27 du RGPD lu ne le dit pas responsable ; le considérant 80 et les lignes directrices 3/2018 du CEPD n'ont pas pu être lus.
  - Non fait : mandat, nom et coordonnées du représentant. À ne noter dans aucun fichier versionné (dépôt public).
- L'utilisateur réside aussi en France (CLAUDE.md) : le lieu retenu dépend des faits, pas seulement du choix. À faire confirmer par un juriste.

**Nom d'utilisateur (2026-12-17)** : le pseudo ne vient plus de l'e-mail, il se choisit à l'inscription avec un nom d'utilisateur unique. Voir l'[ADR 0028](0028-messages-prives-et-noms-d-utilisateur.md).

## Actions

1. [x] Tables, migration locale, module et 17 tests sur base temporaire.
2. [x] Routes, composants, pages `/communaute`, `/communaute/ecrire`, `/communaute/<id>`, `/moderation`, profil.
3. [x] Parcours réel en local avec un compte d'essai, supprimé ensuite (PROGRESS.md du 2026-12-14).
4. [x] Obligations légales relevées sur sources officielles le 2026-12-14 (Légifrance non lu).
4 bis. [x] Écarts 1, 2 et 5 traités en local le 2026-12-16, avec les réserves de la révision.
4 ter. [ ] Combler les autres écarts et mettre à jour les pages légales, avant toute ouverture en ligne.
5. [ ] Décisions de l'utilisateur avant l'ouverture en ligne : clés dans Vercel, migration de la base en ligne, liste des modérateurs, publication immédiate ou relecture.
