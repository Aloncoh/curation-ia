# ADR-0025 : Pages officielles suivies — détecter ce qui change sur une page unique

**Statut :** acceptée ; code écrit et testé en local le 2026-12-13, envoyé sur `main` le 2026-12-14 ; collecte en ligne à constater
**Date :** 2026-12-13
**Décideurs :** l'utilisateur (cahier des charges « Refonte globale », lot 1 validé par « Oui, lot 1 ») ; Claude pour la conception

## Contexte

Le moteur ne découvrait qu'une **nouvelle adresse** : entrée de flux, page listée par un plan de site, version GitHub. Plusieurs éditeurs publient pourtant leurs nouveautés sur **une seule page qui se modifie**, sans flux : changelog de ChatGPT et Codex, notes de version de Gemini, de l'API xAI, changelog de l'API Perplexity. Ces pages avaient été écartées le 2026-12-13 pour ce motif. Une fonctionnalité peut y apparaître sans annonce de presse.

## Décision

Un nouveau mode de la source « flux » : `config.page` (`src/collect/page-suivie.ts`).

- **Découpage.** La zone `<main>` de la page (scripts et styles retirés) est découpée en entrées : chaque titre du niveau déclaré (`entrees`) ouvre une entrée, qui s'arrête au titre d'entrée suivant ou à la date suivante.
- **Identité.** `adresse#date-titre`. Une entrée inconnue est un nouveau document ; une entrée dont le texte change garde son identité et reçoit une nouvelle capture (empreinte SHA-256 différente), l'ancienne est conservée. C'est l'enregistrement existant (`store.ts`) qui compare les empreintes : aucun nouveau schéma, aucune migration.
- **Dates.** Une date n'est lue que si un titre ou un `<time>` n'est **que** une date (jour, mois, année). Un mois seul n'est pas une date : aucun jour n'est inventé.
  - Page qui date ses entrées (`dates: true`, ChatGPT, Gemini) : une entrée sans date est refusée et comptée.
  - Page sans date par entrée (`dates: false`, xAI, Perplexity) : à la **première collecte**, la page entière est l'état de départ et rien n'est daté ; ensuite, une entrée inconnue prend la date de la collecte où elle est vue, marquée `dateObservee`.
- **Date requise avant rédaction**, comme pour les plans de site : une entrée sans date n'est jamais rédigée. L'état de départ d'une page sans dates ne produit donc aucun post.
- **Pas de relecture de page** : le texte de l'entrée est la capture ; l'approfondissement ignore ces sources (relire l'adresse donnerait la page entière).
- **Panne visible** : zéro entrée exploitable est une erreur de format (la structure a changé), jamais un succès vide.
- `uneParDate` (ChatGPT et Codex) : chaque entrée a sa propre date ; les sous-titres du même niveau (« New features ») restent dans son texte. `titres` écarte les versions de Codex CLI, déjà collectées par ses releases GitHub.

## Options considérées

| Option | Complexité | Coût | Limite |
|---|---|---|---|
| A. Découper la page en entrées (retenue) | faible : un lecteur pur, l'enregistrement existant | aucun | dépend de la structure HTML de chaque page |
| B. Empreinte de la page entière, puis comparaison ligne à ligne avec la capture précédente | moyenne : état par source, algorithme de comparaison | aucun | un changement de menu ou de pied de page crée de fausses nouveautés ; une « nouveauté » sans titre ni frontière |
| C. Demander au modèle ce qui a changé entre deux captures | faible en code | appels au modèle à chaque passage | coût récurrent, et vérification confiée au modèle seul (contraire aux règles produit) |
| D. Suivre les commits des dépôts de documentation | faible | aucun | la plupart de ces documentations ne sont pas publiques sur GitHub |

## Compromis

A donne des nouveautés **délimitées et titrées**, que la suite de la chaîne sait déjà traiter, sans coût. Le prix : une déclaration par page (niveau de titre, présence de dates) et une panne quand l'éditeur refond sa page — panne tracée, donc visible dans `npm run etat`. B reste possible plus tard pour des pages sans titres (page de prix), où il n'y a pas d'entrée à découper.

## Conséquences

- Quatre sources officielles nouvelles, sans flux ni dépense ; d'autres pages s'ajoutent par une ligne de registre.
- Les pages de **prix** et les documentations sans titres datés ne sont pas couvertes (option B, à décider au lot 2 pour le comparateur).
- Les pages rendues côté navigateur (changelog de Google AI Studio) et celles sans titres (notes de version de Mistral) restent hors collecte.
- Une entrée renommée par l'éditeur devient une nouvelle entrée (identité = date + titre).

## Actions

1. [x] Lecteur, branchement dans la collecte, tests sur pages d'essai (9 tests).
2. [x] Essai sur les quatre vraies pages et collecte réelle en local (42 entrées, second passage : 0 nouveau).
3. [x] Envoi sur `main` le 2026-12-14 à la demande de l'utilisateur.
4. [ ] Constat en ligne au premier cycle.
