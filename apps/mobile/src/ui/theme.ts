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

import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useColorScheme, type TextStyle } from 'react-native';
import { useEtatAppareilFacultatif } from '../appareil/etat';

/**
 * Une seule famille, titres compris : Inter (demande de l'utilisateur du 2026-12-03, « je veux
 * police comme ChatGPT »). La police de ChatGPT elle-même (OpenAI Sans, et Söhne avant 2025) est
 * une police propriétaire : on ne peut pas l'embarquer. Inter est la linéale libre la plus proche
 * (sobre, droite, très lisible à l'écran). Licence SIL Open Font License 1.1, jointe dans le paquet
 * @expo-google-fonts/inter (LICENSE_FONT, lue le 2026-12-03). Une graisse = un fichier, importé
 * seul : pas de `fontWeight`, qui ferait épaissir la lettre une seconde fois. L'hébreu, absent de
 * cette police, retombe sur celle du système.
 *
 * Avant : Google Sans Flex pour le texte (2026-11-17) et Recursive « casual » pour les titres ; le
 * paquet et les fichiers restent dans le dépôt (assets/fonts) mais ne sont plus chargés.
 */
export const TYPO = {
  titre: { fontFamily: 'Inter_700Bold' },
  titreFort: { fontFamily: 'Inter_600SemiBold' },
  titreMoyen: { fontFamily: 'Inter_500Medium' },
  texte: { fontFamily: 'Inter_400Regular' },
  texteMoyen: { fontFamily: 'Inter_500Medium' },
  texteGras: { fontFamily: 'Inter_600SemiBold' },
} as const satisfies Record<string, TextStyle>;

/** Chargées au lancement (app/_layout.tsx) ; si le chargement échoue, la police du système prend le relais. */
export const FICHIERS_POLICES = {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
};

const clair = {
  /** Fond des écrans et du fil. */
  feutre: '#ffffff',
  /** Fond du fil, légèrement lilas : les cartes des posts s'en détachent. */
  fondFil: '#f4f1fc',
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
  fondFil: '#0c0b10',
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

/**
 * Une couleur par agent éditorial, reprise du site (apps/web/lib/personnages.ts) : `couleur` pour
 * les aplats et les anneaux, `lueur` pour les accents sur fond sombre. Elles donnent sa couleur à
 * chaque couverture, à chaque sujet de l'accueil et à l'anneau de l'avatar.
 */
export const COULEURS_AGENTS: Record<string, { couleur: string; lueur: string }> = {
  nodi: { couleur: '#1fa77a', lueur: '#3ef0a8' },
  repo: { couleur: '#e8732f', lueur: '#4fd0ff' },
  pyxo: { couleur: '#2f8fd8', lueur: '#4fb0ff' },
  mova: { couleur: '#9a5cf0', lueur: '#c39bff' },
  pulse: { couleur: '#d99a12', lueur: '#ffc847' },
  radar: { couleur: '#12a6a0', lueur: '#40e8d8' },
};

/** Couleur d'un compte ; le violet de la mascotte pour un compte sans couleur propre. */
export function couleurDuCompte(id: string | null | undefined): string {
  return (id && COULEURS_AGENTS[id]?.couleur) || '#7a6ed6';
}

/** Cœur du « J'aime ». */
export const COEUR = '#e5484d';

/**
 * Relief (demande de l'utilisateur du 2026-12-06 : « plus de relief, on dirait une application
 * morte ») : trois plans — le papier, les cartes posées dessus, les barres au-dessus de tout.
 * Ombres courtes et nettes (8 points de flou au plus), jamais le halo large des cartes « flottantes ».
 * En thème sombre, le relief vient des teintes : ces ombres n'y changent presque rien.
 */
export const RELIEF = {
  carte: { boxShadow: '0 1px 2px rgba(21, 19, 27, 0.07), 0 6px 8px -5px rgba(21, 19, 27, 0.16)' },
  barreHaut: { boxShadow: '0 1px 0 rgba(21, 19, 27, 0.05), 0 6px 8px -6px rgba(21, 19, 27, 0.14)' },
  barreBas: { boxShadow: '0 -1px 0 rgba(21, 19, 27, 0.05), 0 -6px 8px -6px rgba(21, 19, 27, 0.14)' },
  bouton: { boxShadow: '0 1px 2px rgba(21, 19, 27, 0.08), 0 3px 6px -3px rgba(21, 19, 27, 0.18)' },
  accent: { boxShadow: '0 2px 4px rgba(82, 67, 194, 0.28), 0 6px 8px -4px rgba(82, 67, 194, 0.40)' },
} as const;

export const RAYON = 12;
export const MARGE = 16;

export function useTheme() {
  const schema = useColorScheme();
  // Clair par défaut, comme le réseau du site ; Réglages > Affichage : sombre, ou le thème de l'appareil.
  const choix = useEtatAppareilFacultatif()?.affichage ?? 'clair';
  const estSombre = choix === 'systeme' ? schema === 'dark' : choix === 'sombre';
  return { couleurs: estSombre ? sombre : clair, estSombre };
}
