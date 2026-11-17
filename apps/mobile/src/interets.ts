/**
 * Centres d'intérêt proposés au premier lancement (demande de l'utilisateur du
 * 2026-11-02). Ils orientent le fil « Pour toi » sans rien en exclure.
 * Leurs libellés sont dans les catalogues de langue (src/textes, clé `interets`).
 */

import type { Ionicons } from '@expo/vector-icons';

export type Interet = 'construire' | 'skills-outils' | 'design-motion' | 'apprendre' | 'nouveautes-ia' | 'actualite-tech';

export const INTERETS: readonly { id: Interet; icone: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'construire', icone: 'construct-outline' },
  { id: 'skills-outils', icone: 'extension-puzzle-outline' },
  { id: 'design-motion', icone: 'color-palette-outline' },
  { id: 'apprendre', icone: 'school-outline' },
  { id: 'nouveautes-ia', icone: 'sparkles-outline' },
  { id: 'actualite-tech', icone: 'newspaper-outline' },
];

export function estInteret(valeur: unknown): valeur is Interet {
  return typeof valeur === 'string' && INTERETS.some((i) => i.id === valeur);
}
