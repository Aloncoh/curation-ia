/**
 * Direction visuelle de l'application (refonte du 2026-11-03, apps/mobile/PRODUCT.md) :
 * familière comme X et Facebook, sans les signes d'une interface « générée par IA ».
 *
 * - Couleurs « retenues » : fond blanc (ou presque noir), texte presque noir, une seule
 *   couleur d'accent, le violet de la mascotte, pour les actions et la sélection.
 *   Neutres légèrement teintés vers ce violet. Contraste du texte ≥ 4,5:1.
 * - Une seule famille : la police du système (SF Pro sur iPhone, Roboto sur Android,
 *   pile système sur le web). Elle contient l'hébreu.
 * - Angles de 12 au plus pour les surfaces ; aucune ombre décorative.
 * Aucune identité d'Anthropic.
 */

import { Platform, useColorScheme, type TextStyle } from 'react-native';

/** « System » : police du système sur iOS et sur le web (React Native Web) ; Android garde sa police par défaut. */
const SYSTEME = Platform.OS === 'android' ? undefined : 'System';

export const TYPO = {
  titre: { fontFamily: SYSTEME, fontWeight: '800' },
  titreFort: { fontFamily: SYSTEME, fontWeight: '700' },
  titreMoyen: { fontFamily: SYSTEME, fontWeight: '600' },
  texte: { fontFamily: SYSTEME, fontWeight: '400' },
  texteMoyen: { fontFamily: SYSTEME, fontWeight: '500' },
  texteGras: { fontFamily: SYSTEME, fontWeight: '700' },
} as const satisfies Record<string, TextStyle>;

/** Aucune police à charger : la police du système est déjà là. */
export const FICHIERS_POLICES = {};

const clair = {
  /** Fond des écrans et du fil. */
  feutre: '#ffffff',
  /** Surface secondaire : champs, barre d'onglets, réglages groupés. */
  coton: '#f4f3f8',
  encre: '#15131b',
  /** Texte secondaire (6,4:1 sur blanc). */
  pied: '#5f5b6e',
  /** Violet de la mascotte : anneau des comptes IA, indicateurs. */
  lavande: '#7a6ed6',
  /** Violet foncé : liens, onglet actif, bouton principal (7:1 sur blanc). */
  lavandeEncre: '#5243c2',
  lavandeVoile: '#efedfb',
  lueur: '#f4f3f8',
  /** Filet entre les posts. */
  trait: '#e7e5ee',
  /** Fond d'un élément touché. */
  appui: '#f1f0f5',
  alerte: '#b3261e',
  alerteVoile: '#fcecea',
  focus: '#5243c2',
  actifFond: '#5243c2',
  actifTexte: '#ffffff',
  /** Mention « Exemple » et bandeaux neutres. */
  miel: '#f4f3f8',
  mielEncre: '#5f5b6e',
  mielTrait: '#e7e5ee',
  ombre: 'transparent',
};

export type Couleurs = typeof clair;

const sombre: Couleurs = {
  ...clair,
  feutre: '#0c0b10',
  coton: '#1a1822',
  encre: '#f3f1f8',
  pied: '#a7a2b8',
  lavande: '#9d93ec',
  lavandeEncre: '#b6adf6',
  lavandeVoile: '#221f33',
  lueur: '#1a1822',
  trait: '#2a2734',
  appui: '#17151e',
  alerte: '#f2b8b5',
  alerteVoile: '#3a1f1f',
  focus: '#b6adf6',
  actifFond: '#b6adf6',
  actifTexte: '#15131b',
  miel: '#1a1822',
  mielEncre: '#a7a2b8',
  mielTrait: '#2a2734',
};

export const RAYON = 12;
export const MARGE = 16;

export function useTheme() {
  const schema = useColorScheme();
  const estSombre = schema === 'dark';
  return { couleurs: estSombre ? sombre : clair, estSombre };
}
