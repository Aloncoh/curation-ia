/**
 * Chronologie de l'ouverture.
 *
 * Tout dérive d'une seule progression p ∈ [0, 1] (durée complète : 1,5 s) :
 *   0,00 → 0,22  les six avatars apparaissent sur un fil lavande (légèrement décalés) ;
 *   0,00 → 0,70  ils tournent ensemble (un peu moins d'un tour, accéléré puis freiné) ;
 *   0,34 → 0,66  le fil se resserre jusqu'au centre, les avatars rétrécissent ;
 *   0,58 → 0,70  ils s'effacent en se réunissant ; un halo lavande s'ouvre au centre ;
 *   0,62 → 0,80  la mascotte principale apparaît de leur réunion ;
 *   0,76 → 0,92  elle rejoint sa place sur « Bienvenue » ;
 *   0,90 → 1,00  le fond s'efface : la mascotte est déjà à sa place, aucune ne se dédouble.
 *
 * Fonctions pures marquées 'worklet' : elles tournent sur le fil d'interface
 * (Reanimated) et se testent comme du JavaScript ordinaire.
 */

export const DUREE_COMPLETE_MS = 1500;
/** Ouvertures suivantes : on commence à l'apparition de la mascotte. */
export const DEBUT_ABREGEE = 0.62;
export const DUREE_ABREGEE_MS = Math.round((1 - DEBUT_ABREGEE) * DUREE_COMPLETE_MS);
/** Toucher l'écran termine l'animation en au plus ce temps. */
export const DUREE_PASSER_MS = 180;
/** Réduction des animations : fondu seul. */
export const DUREE_REDUITE_MS = 250;

export const NOMBRE_AVATARS = 6;
export const TAILLE_AVATAR = 72;
export const TAILLE_MASCOTTE = 148;
export const TAILLE_HALO = 220;

/** Courbe de Bézier cubique (comme en CSS), résolue par dichotomie : robuste et suffisamment précise. */
export function courbe(x1: number, y1: number, x2: number, y2: number, x: number): number {
  'worklet';
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  let bas = 0;
  let haut = 1;
  let t = x;
  for (let i = 0; i < 24; i += 1) {
    const xt = ((ax * t + bx) * t + cx) * t;
    if (Math.abs(xt - x) < 1e-5) break;
    if (xt < x) bas = t;
    else haut = t;
    t = (bas + haut) / 2;
  }
  return ((ay * t + by) * t + cy) * t;
}

/** Sortie franche, pour ce qui apparaît (courbe du skill animate-expo). */
export function sortie(x: number): number {
  'worklet';
  return courbe(0.23, 1, 0.32, 1, x);
}

/** Mouvement à l'écran : accélère puis freine. */
export function enMouvement(x: number): number {
  'worklet';
  return courbe(0.77, 0, 0.175, 1, x);
}

/** Position de p dans l'intervalle [a, b], ramenée à [0, 1]. */
export function segment(p: number, a: number, b: number): number {
  'worklet';
  if (p <= a) return 0;
  if (p >= b) return 1;
  return (p - a) / (b - a);
}

export function melange(a: number, b: number, t: number): number {
  'worklet';
  return a + (b - a) * t;
}

export interface EtatElement {
  x: number;
  y: number;
  echelle: number;
  opacite: number;
}

/** Avatar n° i : position relative au centre, échelle, opacité. */
export function etatAvatar(p: number, i: number, rayonDepart: number): EtatElement {
  'worklet';
  const decalage = 0.025 * i;
  const entree = sortie(segment(p, decalage, 0.2 + decalage));
  const angle = -Math.PI / 2 + (i * 2 * Math.PI) / NOMBRE_AVATARS + 1.8 * Math.PI * enMouvement(segment(p, 0, 0.7));
  const resserrement = enMouvement(segment(p, 0.34, 0.66));
  const rayon = rayonDepart * (1 - resserrement);
  const echelle = melange(0.9, 1, entree) * melange(1, 0.55, resserrement);
  const opacite = entree * (1 - segment(p, 0.58, 0.7));
  return { x: rayon * Math.cos(angle), y: rayon * Math.sin(angle), echelle, opacite };
}

/** Fil lavande qui relie les avatars : il apparaît avec eux et se resserre avec eux. */
export function etatFil(p: number): { echelle: number; opacite: number } {
  'worklet';
  const resserrement = enMouvement(segment(p, 0.34, 0.66));
  return { echelle: Math.max(0.02, 1 - resserrement), opacite: 0.7 * sortie(segment(p, 0.04, 0.24)) * (1 - segment(p, 0.5, 0.64)) };
}

/** Halo lavande au point de réunion. */
export function etatHalo(p: number): { echelle: number; opacite: number } {
  'worklet';
  const ouverture = sortie(segment(p, 0.56, 0.86));
  const monte = segment(p, 0.56, 0.66);
  const descend = segment(p, 0.66, 0.86);
  return { echelle: melange(0.9, 1.7, ouverture), opacite: 0.45 * monte * (1 - descend) };
}

/**
 * Mascotte principale. `dyCible` : décalage vertical du centre de l'écran vers sa
 * place sur « Bienvenue » ; `echelleCible` : sa taille finale rapportée à TAILLE_MASCOTTE.
 * Sans cible (ouvertures suivantes), elle s'efface sur place.
 */
export function etatMascotte(p: number, dyCible: number | null, echelleCible: number): EtatElement {
  'worklet';
  const apparition = sortie(segment(p, 0.62, 0.8));
  const opaciteApparition = sortie(segment(p, 0.62, 0.74));
  if (dyCible === null) {
    const depart = segment(p, 0.84, 1);
    return { x: 0, y: 0, echelle: melange(0.9, 1, apparition) * melange(1, 1.04, depart), opacite: opaciteApparition * (1 - sortie(depart)) };
  }
  const glisse = enMouvement(segment(p, 0.76, 0.92));
  return { x: 0, y: dyCible * glisse, echelle: melange(0.9, 1, apparition) * melange(1, echelleCible, glisse), opacite: opaciteApparition };
}

/** Fond de l'ouverture : il s'efface pendant le passage à l'écran suivant. */
export function opaciteFond(p: number): number {
  'worklet';
  return 1 - segment(p, 0.9, 1);
}
