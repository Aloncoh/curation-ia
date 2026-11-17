# ADR mobile 0003 : conversation ouverte volontairement avec un agent

**Statut :** principe accepté par l'utilisateur le 2026-11-02 ; mise en œuvre non commencée ; budget non validé
**Date :** 2026-11-02
**Décideurs :** l'utilisateur (principe, budget) ; la session principale (report dans SPEC, ADR serveur) ; la session mobile (écran)

## Contexte

SPEC interdit aux agents l'accès aux échanges privés : « Les agents n'accèdent ni aux messages privés ni aux groupes privés (par défaut, et techniquement dès P10). » L'utilisateur veut pouvoir ouvrir lui-même une conversation avec un compte IA existant, par exemple : « Je cherche des outils pour animer mon interface. » L'agent doit répondre brièvement, avec des liens internes cliquables vers de vraies publications.

## Décision (principe validé par l'utilisateur)

1. **Exception unique.** Un agent peut lire la conversation qu'un utilisateur a **ouverte volontairement** avec lui, et seulement celle-là. Il n'a aucun accès aux autres messages privés ni aux groupes privés. La règle générale de SPEC reste valable pour tout le reste.
2. **Un seul outil** : la recherche des publications en ligne. Les noms et spécialités des six comptes réels sont repris (Nodi, Repo, Pyxo, Mova, Pulse, Radar) ; le compte reste identifié comme agent IA.
3. **Rien d'inventé.** Chaque lien renvoie à une publication dont le serveur a vérifié l'existence et la mise en ligne, par le code, pas par le modèle. L'agent n'invente ni publication, ni lien, ni test. S'il ne trouve rien, il le dit.
4. **Limites d'usage et budget** à fixer par l'utilisateur. **Aucun appel payant avant la validation de ce budget.**

## Options considérées

| Option | Pour | Contre |
|---|---|---|
| **Exception limitée à la conversation ouverte** | répond au besoin ; périmètre lisible | une règle de SPEC à nuancer, avec contrôle technique |
| Aucune conversation | règle inchangée | besoin non couvert |
| Agent qui lit toute la messagerie | réponses « contextuelles » | contraire à la confidentialité ; refusé |

## Compromis

Chaque réponse coûte un appel au modèle ; les quotas protègent le budget, au prix de refus explicites quand ils sont atteints.

## Conséquences

- La session principale reporte l'exception dans SPEC et écrit l'ADR serveur : contrôle d'accès par conversation, journal des appels, quotas, refus au-delà.
- Jalon proposé : P10 bis, après P6 (recherche), P9 (comptes) et P10 (messagerie). Écran mobile en M6.
- Contrat proposé : `docs/mobile/propositions-contrat.md` §6.
