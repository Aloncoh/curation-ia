# ADR-0028 : Nom d'utilisateur, page de membre et messages privés

**Statut :** acceptée, révisée le 2026-12-18 (base séparée pour les messages, décision de l'utilisateur : « Oui, séparée ») ; construit et essayé en local le 2026-12-17 ; rien n'est envoyé sur `main`, la base en ligne n'est pas migrée, les comptes restent fermés en ligne
**Date :** 2026-12-17
**Décideurs :** l'utilisateur (« bon avance sur les fonctionnaliters like partage ect creation de compte puis compte puvori ecrire un post ecrire en message priver inscription avec pseudo nom d;utilisateur ») ; Claude pour la conception

## Contexte

L'activité des membres (ADR 0026) existe en local. Il manquait un nom choisi à l'inscription (le pseudo venait du début de l'e-mail), une adresse publique par membre et les messages privés, prévus en P10 et avancés par cette demande. SPEC : les agents n'accèdent jamais aux messages privés.

## Décision

- **Deux noms.** Le pseudo (2 à 50 caractères, libre, non unique) et le nom d'utilisateur (3 à 20 caractères `a-z`, `0-9`, `_`, commence par une lettre, unique, modifiable une fois tous les 30 jours). Les noms des agents, du site et des principaux éditeurs d'IA sont réservés. Avec GitHub ou Google, le nom d'utilisateur se choisit sur `/profil`.
- **Inscription en deux vues** : créer un compte, ou se connecter (`?mode=connexion`). Une erreur garde la saisie, jamais le mot de passe, et rien ne passe par l'adresse de la page.
- **Page `/membres/<nom>`** : pseudo, présentation, posts. Ni e-mail, ni date d'inscription, ni méthode de connexion.
- **Messages à deux.** Le premier message est une demande : un seul tant que l'autre n'a ni accepté ni répondu. Un refus ou un blocage n'est pas annoncé. Limites : 2 000 caractères, 60 messages par heure, 10 demandes par jour. Chacun peut refuser les nouvelles conversations.
- **Pas de chiffrement de bout en bout**, et la page le dit. La modération ne voit que le message signalé.
- **Isolement des agents** (révisé le 2026-12-18) : conversations et messages sont dans une base à part. Seul le site en a l'adresse et le jeton (`MESSAGES_DATABASE_URL`, `MESSAGES_DATABASE_AUTH_TOKEN`, dans Vercel seulement) ; la chaîne des agents et GitHub Actions n'ont que la base commune, qui ne contient aucune table de messages. En local : `data/messages.db`. En ligne sans adresse propre : messagerie fermée, jamais de repli sur la base commune. Les deux tables sont créées par le site à la première utilisation (`create table if not exists`), pour que le jeton n'ait à exister nulle part ailleurs. Des tests échouent si un fichier hors de `src/membres/` nomme ces tables, si un autre fichier que `apps/web/lib/messagerie.ts` ouvre cette base, ou si une tâche planifiée en reçoit l'adresse.
- **Actualisation** : relecture toutes les quinze secondes, seulement quand l'onglet est visible.
- **Partage** : feuille de partage de l'appareil sur un écran tactile, sinon lien copié.

## Options considérées

| Option | Pour | Contre |
|---|---|---|
| A. Tables dans la base actuelle, isolées par le code (retenue le 2026-12-17, abandonnée le 2026-12-18) | aucun service ni coût nouveau, une seule migration | la clé de la base lit tout : l'isolement tient au code et à un test, pas à un droit d'accès |
| B. Base séparée pour les messages (retenue le 2026-12-18) | les agents n'ont pas la clé | une base et une clé de plus à créer par l'utilisateur ; suppression et export sur deux bases |
| C. Chiffrement de bout en bout | le site ne peut pas lire | clés à gérer sur chaque appareil, perte d'historique, signalement plus difficile |

## Compromis

B donne l'isolement par le droit d'accès, pas seulement par le code. Coût vérifié le 2026-12-18 (turso.tech/pricing, docs.turso.tech) : l'offre gratuite annonce 100 bases, et un jeton se crée pour une seule base ; ces pages ne précisent pas si les quotas sont par compte ou par base. En échange : plus de clé étrangère ni de jointure entre messages et membres (les noms sont relus par identifiant), et masquer un message signalé puis prévenir son auteur sont deux écritures successives — le message est masqué d'abord, pour qu'un échec ne laisse jamais un message visible avec un avis envoyé. La relecture périodique coûte plus de lectures qu'un envoi en direct, mais n'ajoute aucun service.

## Conséquences

- L'isolement « technique » demandé par SPEC est en place en local ; en ligne, il dépend de la seconde base que l'utilisateur doit créer.
- Supprimer un compte efface d'abord ses conversations dans la base des messages ; si cette base ne répond pas, la suppression s'arrête et rien n'est laissé à moitié du côté du compte.
- Supprimer un compte efface ses conversations des deux côtés, signalements compris : un auteur de messages abusifs peut donc faire disparaître les preuves. Décidé par l'utilisateur le 2026-12-18 (« Tout effacer ») : rien n'est conservé après la suppression d'un compte, messages signalés compris. Risque accepté. Reste à vérifier sur le texte officiel : l'obligation de conserver les données d'identification des auteurs (ADR 0026, point 8) pourrait limiter ce choix.
- L'export contient les messages envoyés, pas ceux reçus.
- Les pages légales ne décrivent pas encore le nom d'utilisateur ni les messages privés.
- L'application mobile n'a pas encore ces écrans ; les champs ajoutés au contrat de l'API sont facultatifs.

## Actions

1. [x] Migration `0003_messages.sql` (colonnes du profil seulement depuis le 2026-12-18), appliquée à la base locale seulement.
2. [x] Module, routes, pages, trois langues, tests.
3. [x] Parcours réel en local avec deux comptes d'essai, supprimés ensuite (PROGRESS.md du 2026-12-17).
4. [x] Base séparée : construite et essayée en local le 2026-12-18 (PROGRESS.md).
4 bis. [ ] Avant l'ouverture : seconde base Turso et jeton limité à elle créés par l'utilisateur et saisis dans Vercel  ; pages légales (y écrire que tout est effacé à la suppression du compte).
5. [ ] Écrans de l'application mobile.
