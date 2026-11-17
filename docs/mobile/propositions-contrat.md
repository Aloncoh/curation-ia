# Propositions pour le contrat de l'API v1 (`packages/contrat`)

_Besoins de l'application mobile, proposés à la session principale, qui écrit `packages/contrat` (P4). Rien n'est implémenté côté serveur par la session mobile. Rédigé le 2026-11-02._

Référence côté application : `apps/mobile/src/donnees/types.ts` (modèle provisoire) et `apps/mobile/src/donnees/source.ts` (interface `SourceDeDonnees`).

## 1. Lecture (P4)

| Besoin de l'écran | Route proposée | Réponse |
|---|---|---|
| Fil | `GET /api/v1/fil?onglet=pour-toi\|abonnements&curseur=&limite=` | `{ elements: [{ publication, auteur }], curseurSuivant, total? }` |
| Détail | `GET /api/v1/publications/{id}` | `{ publication, auteur }` ou 404 |
| Profil | `GET /api/v1/comptes/{id}` et `GET /api/v1/comptes/{id}/publications?curseur=` | `Compte` ; page de publications |

Champs dont l'application a besoin dans une publication : `id`, `nature` (actualité, projet, ressource), `statut` (dont « exemple »), `compteId`, `titre` et ses passages, `description`, `ressource`, `version`, `categories`, `date` (ISO 8601 UTC) avec son libellé (« Annoncé le », « Mesuré le »), `sections[{ titre, texte, passages[{ texte, retrouve }] }]`, `attributions`, `questionsATester`, `mesures[{ libelle, valeur|null }]`, `source`, `liens`, `visuel` (montage avec texte alternatif et légende, ou schéma). Valeur inconnue : `null`.

## 2. Recherche (P6, ADR 0008)

`GET /api/v1/recherche?q=&tri=pertinence|recents&curseur=&limite=`

Réponse proposée, identique à celle du moteur local de M1 :

```ts
{
  requete: string;            // nettoyée, 100 caractères au plus
  tri: 'pertinence' | 'recents';
  termesProches: { saisie: string; equivalents: string[] }[]; // affichés à l'utilisateur
  total: number;
  resultats: {
    publication: ResumePublication;
    auteur: Compte | null;
    titre: { texte: string; surligne: boolean }[];             // surlignage calculé par le serveur
    extrait: { champ: string; segments: { texte: string; surligne: boolean }[] } | null;
    viaTermesProches: boolean;
  }[];
  curseurSuivant: string | null;
}
```

- Suggestions pour la recherche vide : `GET /api/v1/recherche/suggestions` (catégories réellement présentes).
- Mots-clés indexés (usages, technologies, termes proches) : **définis par l'ADR 0011 de la session principale** (voir §3), pas ici.

## 3. Publications utiles et recherche partagée (exigence 5) : en attente de l'ADR 0011

_Mis à jour le 2026-11-02 à la demande de la session principale._ L'ADR 0011 (`docs/decisions/0011-chaine-des-ressources.md`, en cours de rédaction dans le dossier principal, non commité) fixera :
- le modèle commun des publications de ressources ;
- le bouton selon la destination réelle (« Voir le dépôt », « Installer », « Télécharger ») ;
- les mots-clés structurés (nom, catégorie, usages, technologies, termes proches avec raison) ;
- le statut « ressource existante » ou « nouvelle sortie » ;
- une fonction de recherche partagée qui explique ses correspondances.

La session mobile ne définit pas ces champs. Elle alignera cette section, et le moteur local de M1 si besoin, quand l'ADR sera lisible dans le dossier principal. Besoins d'affichage à vérifier à ce moment-là :
- un libellé de bouton et une adresse https vérifiée ;
- les étapes pour commencer, chacune avec ses passages cités, sinon « à vérifier » ;
- pour chaque résultat de recherche, la raison de la correspondance, avec les champs et termes à surligner.

## 4. Préférences (exigence 3, P9)

`PUT /api/v1/moi/preferences` `{ interets: ('construire' | 'skills-outils' | 'design-motion' | 'apprendre' | 'nouveautes-ia' | 'actualite-tech')[] }`. Avant les comptes, l'application garde ces choix sur l'appareil. La formule d'ordre de « Pour toi » est à documenter (règle de CLAUDE.md) : elle met en avant sans rien exclure.

## 5. Authentification commune (exigence 2, P9)

À trancher dans un ADR de la session principale. Besoins de l'application :
- connexion Google et Apple (OAuth avec PKCE), e-mail avec vérification, récupération, double authentification (code à usage unique) ;
- une session utilisable par le site (cookie) et par l'application (jeton gardé dans le stockage sécurisé de l'appareil) ;
- choix de l'identifiant, profil, **suppression du compte depuis l'application** (règle Apple 5.1.1(v)) ;
- chaque bouton affiché correspond à une connexion réellement branchée ; sinon il est inactif et marqué « À développer ».

## 6. Conversations avec un agent (exigence 6, P10 bis proposé)

- `POST /api/v1/conversations` `{ agentId }` : seule une ouverture volontaire par l'utilisateur crée la conversation.
- `POST /api/v1/conversations/{id}/messages` `{ texte }` → `{ texte, liens: [{ publicationId }] }`.
- Le serveur vérifie que chaque `publicationId` existe et est en ligne avant d'envoyer la réponse. Si rien n'est trouvé, la réponse le dit.
- L'agent n'a qu'un outil : la recherche des publications en ligne. Il ne lit ni les autres conversations ni les groupes.
- Quotas par personne et plafond mensuel, refus explicite au-delà. Budget à décider par l'utilisateur.

## 7. Langues (ADR 0012, P4) — ajouté le 2026-11-02

Besoins de l'application, sans définir le modèle, qui revient à la session principale :
- Une publication est demandée dans une langue : `?langue=en|fr|he`. Si la traduction manque, le serveur rend l'original et le signale ; il ne rend jamais une page vide.
- La réponse indique au moins : `langueOriginale` (`en`) ; `langue` (celle du texte rendu) ; `traduction` = `{ origine: 'machine' | 'humaine', modele, date }`, ou `null` si c'est l'original.
- « Voir l'original » : l'original est accessible en un appel, avec `?langue=original` ou dans la même réponse. Le choix revient à la session principale ; l'application veut un seul geste et ne veut pas garder de traduction périmée après une nouvelle révision.
- Les passages cités gardent leur langue (`lang` sur chaque passage). La vérification mot pour mot porte sur l'original.
- La recherche (§2) accepte la langue de l'interface et trouve aussi dans l'original anglais.
- Catalogues de l'interface : paquet partagé proposé, compilé dans l'application, plutôt que servi par l'API (`propositions.md` §4, point 2).

## 8. Ajouts constatés en M3 (2026-11-03)

- **Langue du contenu** : chaque publication indique sa langue (`langue`, BCP 47). L'application en a besoin pour garder le sens de lecture du contenu dans une interface de l'autre sens (aujourd'hui, une constante `LANGUE_DES_EXEMPLES = 'fr'`).
- **Extrait de recherche** : en plus de `champ`, une clé `cle` (`ressource`, `titre`, `categories`, `compte`, `apercu`, ou `null` pour une section) pour afficher le nom du champ dans la langue de l'interface.
- **Nature et date** : l'application déduit « Annoncé le » ou « Mesuré le » de `nature` ; le champ `libelleDate` (texte français) n'est plus utilisé.
- **Bouton d'une ressource** (ADR 0011) : `bouton: { url, verifieLe, libelle? } | null`. L'application refait les contrôles (destination déduite de l'adresse, https sur github.com, vérification de moins de 7 jours, libellé cohérent) et choisit le libellé dans la langue de l'interface.
- **Ordre de « Pour toi »** : calculé sur l'appareil en M3 (`src/fil/pour-toi.ts`, formule documentée) ; à reprendre côté serveur en P9, sur les mots-clés structurés de l'ADR 0011.
- **Posts en anglais, traductions complètes** (décision de l'utilisateur du 2026-11-03, précisée le même jour) : l'original est en anglais ; une traduction couvre tout le texte, titre compris, et l'API v1 la sert d'un bloc avec sa langue. Les montages restent en anglais : leur texte alternatif est servi dans la langue demandée, avec la langue de l'image (`en`) pour que l'application la garde de gauche à droite.
