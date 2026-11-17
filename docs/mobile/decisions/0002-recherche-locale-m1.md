# ADR mobile 0002 : recherche locale sur les exemples, même contrat que le serveur

**Statut :** acceptée (périmètre décidé par l'utilisateur le 2026-11-02 ; méthode choisie par Claude)
**Date :** 2026-11-02

## Contexte

L'utilisateur veut la recherche dès M1 : retrouver une publication par nom de ressource, mot-clé ou sujet, sans tenir compte des majuscules ni des accents, avec des synonymes simples, sans prétendre à une recherche par le sens. Le serveur n'existe pas encore : l'ADR 0008 prévoit la recherche en P6 (index plein texte, lexique, vecteurs seulement sur preuve), avec une fonction `rechercher(requete, { tri, curseur })`.

## Décision

1. En M1, la recherche tourne **dans l'application, sur les 9 exemples**, par `src/recherche/` : normalisation, lexique de 13 groupes, pertinence par champ, extrait surligné.
2. **Même contrat que l'ADR 0008** : `rechercher(requete, { tri, curseur, limite })` renvoie `{ requete, tri, termesProches, total, resultats, curseurSuivant }`. L'écran ne connaît que `SourceDeDonnees.rechercher`.
3. Avec l'API v1, la source « api-v1 » appellera la route du serveur (proposée dans `propositions-contrat.md`) ; le moteur local ne servira plus qu'aux exemples hors ligne.
4. Les termes proches appliqués sont **montrés** à l'utilisateur ; l'écran vide et l'écran sans résultat disent ce que la recherche ne fait pas.

## Options considérées

| Option | Pour | Contre |
|---|---|---|
| **Moteur local, même contrat** | utilisable tout de suite, testable, sans serveur | deux implémentations à garder cohérentes jusqu'à P6 |
| Attendre l'API (P6) | une seule implémentation | pas de recherche avant P6, contraire à la demande |
| Bibliothèque de recherche floue | moins de code | résultats moins explicables, pas de lexique relu |

## Compromis

Le lexique mobile est provisoire : il devra être fusionné dans le lexique versionné du serveur (P6). La pertinence dit où le mot apparaît, pas si la publication est bonne.

## Conséquences

- Défaut trouvé et corrigé : « codex » ramené à « code » par la règle du pluriel.
- La requête « motion design » ne trouve rien sur les exemples. Sur les vraies publications, elle dépendra des champs d'usage et de mots-clés demandés au serveur (`propositions-contrat.md`), pas d'une compréhension du sens.
