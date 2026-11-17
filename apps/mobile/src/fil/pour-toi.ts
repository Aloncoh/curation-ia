/**
 * Ordre du fil « Pour toi » selon les centres d'intérêt (M3, données d'exemple).
 *
 * Formule (CLAUDE.md : la formule de classement est documentée) :
 * 1. Un centre d'intérêt correspond à une publication si son compte, l'une de ses
 *    catégories ou sa nature figure dans la table CORRESPONDANCES ci-dessous.
 * 2. Score = nombre de centres d'intérêt choisis qui correspondent (0 à 6).
 * 3. Ordre : score décroissant ; à égalité, l'ordre de la source (du plus récent au plus ancien).
 * 4. Rien n'est retiré : toutes les publications restent dans le fil.
 * Aucun signal de popularité n'entre dans le calcul.
 *
 * Limite : les catégories des exemples sont des libellés français. Avec l'API v1,
 * l'ordre viendra du serveur (P9) et s'appuiera sur les mots-clés structurés de
 * l'ADR 0011 au lieu de ces libellés.
 */

import type { Publication } from '../donnees/types';
import type { Interet } from '../interets';

interface Correspondance {
  comptes: readonly string[];
  categories: readonly string[];
  natures: readonly Publication['nature'][];
}

export const CORRESPONDANCES: Record<Interet, Correspondance> = {
  construire: {
    comptes: ['repo', 'pyxo'],
    categories: ['projet GitHub', 'outil de développement', 'assistant de code', 'MCP'],
    natures: ['projet'],
  },
  'skills-outils': {
    comptes: ['repo'],
    categories: ['MCP', 'plugins', 'extension', 'outil de développement'],
    natures: [],
  },
  'design-motion': {
    comptes: ['mova'],
    categories: ['design'],
    natures: [],
  },
  apprendre: {
    comptes: ['repo'],
    categories: ['projet GitHub', 'assistant de code'],
    natures: ['projet'],
  },
  'nouveautes-ia': {
    comptes: ['nodi'],
    categories: ['modèles', 'assistant de code'],
    natures: [],
  },
  'actualite-tech': {
    comptes: ['radar', 'pulse'],
    categories: ['grandes entreprises', 'annonce officielle'],
    natures: ['actualite'],
  },
};

const normaliser = (texte: string) =>
  texte
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();

/** Centres d'intérêt choisis qui correspondent à cette publication. */
export function interetsCorrespondants(publication: Publication, interets: readonly Interet[]): Interet[] {
  const categories = new Set(publication.categories.map(normaliser));
  return interets.filter((i) => {
    const c = CORRESPONDANCES[i];
    return (
      c.comptes.includes(publication.compteId) ||
      c.natures.includes(publication.nature) ||
      c.categories.some((categorie) => categories.has(normaliser(categorie)))
    );
  });
}

/** Trie sans rien retirer ; sans centre d'intérêt, l'ordre de la source est conservé tel quel. */
export function ordonnerPourToi<T extends { publication: Publication }>(elements: readonly T[], interets: readonly Interet[]): T[] {
  const choisis = [...new Set(interets)];
  return elements
    .map((element, rang) => ({ element, rang, score: interetsCorrespondants(element.publication, choisis).length }))
    .sort((a, b) => b.score - a.score || a.rang - b.rang)
    .map((x) => x.element);
}
