/**
 * Lexique des termes proches (ADR 0008, deuxième couche), version mobile M1.
 *
 * Chaque groupe réunit des formulations équivalentes, en français et en anglais.
 * Ce n'est PAS une recherche par le sens : un besoin formulé autrement
 * (« repo pour un Jarvis ») n'est pas compris. Le lexique est volontairement
 * court et relu ; il sera remplacé par le lexique versionné du serveur (P6).
 *
 * Règle de prudence : n'ajouter que des formulations réellement interchangeables.
 * « plugin » et « extension » ne sont pas regroupés : chez GitHub Copilot,
 * ce sont deux produits différents.
 */

export const VERSION_LEXIQUE = 'mobile-m1-2026-11-02';

export const GROUPES_DE_TERMES_PROCHES: readonly (readonly string[])[] = [
  ['revue de code', 'relecture de code', 'code review'],
  ['UX', 'expérience utilisateur', 'user experience', 'UX design'],
  ['UI', 'interface utilisateur', 'user interface'],
  ['motion design', 'animation', 'motion graphics'],
  ['IA', 'AI', 'intelligence artificielle', 'artificial intelligence'],
  ['LLM', 'grand modèle de langage', 'modèle de langage', 'language model'],
  ['MCP', 'Model Context Protocol'],
  ['assistant de code', 'agent de code', 'coding agent', 'coding assistant'],
  ['sécurité', 'sécuriser', 'security', 'secure'],
  ['dépôt', 'repository', 'repo'],
  ['ligne de commande', 'command line', 'CLI'],
  ['génération d’images', 'générer des images', 'image generation'],
  ['open source', 'logiciel libre'],
];

/** Mots ignorés dans une requête, sauf s'ils sont seuls ou dans une expression du lexique. */
export const MOTS_VIDES = new Set([
  'a', 'au', 'aux', 'avec', 'ce', 'ces', 'd', 'dans', 'de', 'des', 'du', 'en', 'et', 'l', 'la', 'le', 'les',
  'ma', 'mes', 'mon', 'ou', 'par', 'pour', 'sa', 'ses', 'son', 'sur', 'ta', 'tes', 'ton', 'un', 'une',
  'an', 'and', 'for', 'in', 'my', 'of', 'on', 'the', 'to', 'with',
]);
