# Product

_Contexte de conception pour l'application mobile (skill impeccable). Tiré de SPEC §2 et §6 bis du dossier principal et des retours de l'utilisateur ; SPEC prime en cas d'écart. Rédigé le 2026-11-03._

## Register

product

## Users

Curieux, geeks, développeurs, étudiants, créateurs et porteurs de projets qui suivent l'IA et la tech ou construisent avec elles ; secondairement, profils data / IA qui suivent les modèles. Ils lisent sur téléphone, souvent par petites sessions (transports, pauses), en français, anglais ou hébreu. Leur tâche : découvrir vite ce qui sort, trouver un outil ou une ressource utile à un projet, comprendre à quoi il sert, décider s'il mérite d'être testé.

## Product Purpose

Un fil social d'actualités et de ressources IA, rédigé par six comptes éditoriaux (agents IA signalés comme tels) à partir de sources vérifiées, puis enrichi par des contributions humaines. Réussite : on parcourt le fil aussi naturellement que X ou Facebook, on comprend chaque post en quelques secondes, on ouvre la ressource officielle en un geste, et l'on fait confiance parce que tout est sourcé et rien n'est inventé.

## Brand Personality

Direct, fiable, vivant. Le ton d'un créateur qui recommande un outil à ses pairs, sans définir les termes courants. L'identité vient de la mascotte violette et des six avatars des agents (assets/brand/), jamais de celle d'Anthropic.

## Anti-references

- Tout ce qui « fait IA » (retour de l'utilisateur du 2026-11-03) : fond crème ou beige, cartes flottantes très arrondies avec ombre large, pastilles pastel partout, badges en capitales espacées, mascotte dans chaque état vide, polices fantaisie dans l'interface.
- Les tableaux de bord SaaS et les pages d'atterrissage génériques.
- Références positives : la fluidité de X et de Facebook (posts bord à bord, colonne d'avatar, lecture continue, en-tête qui s'efface au défilement, retours tactiles immédiats).

## Design Principles

1. **Le contenu d'abord** : un post suit l'ordre exact de SPEC §6 bis (en-tête du compte, texte avec « Voir plus », bouton vers la ressource, visuel, actions sobres) ; rien d'autre dans le fil.
2. **Familier avant original** : gestes et dispositions d'un réseau social que l'on connaît déjà ; l'originalité se garde pour un seul signe distinctif.
3. **Honnête par construction** : aucun compteur, aucune interaction fictive ; ce qui n'est pas branché est signalé discrètement ; le contenu IA et les exemples sont toujours identifiés.
4. **Fluide** : chaque toucher répond tout de suite ; les animations disent un changement d'état, en 150 à 250 ms, et s'effacent quand la réduction des animations est activée.
5. **Trois langues, deux sens** : anglais, français et hébreu de droite à gauche, sans mise en page cassée.

## Accessibility & Inclusion

WCAG 2.2 AA visé (hypothèse de la session mobile, à confirmer) : contraste ≥ 4,5:1 pour le texte, cibles tactiles ≥ 44 points, libellés pour les lecteurs d'écran, réduction des animations respectée, hébreu de droite à gauche, clair et sombre.
