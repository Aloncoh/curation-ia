/**
 * Manège des six agents sur la page d'inscription.
 *
 * Demande de l'utilisateur du 2026-12-03 : « je veux que ça tourne automatiquement, qu'à chaque
 * fois que ça tourne il y a un nouvel agent ». Les six agents sont posés sur un anneau vu de
 * trois quarts ; l'anneau tourne d'un cran et amène devant, au centre et en grand, celui qui se
 * présente. Les autres attendent autour, plus petits et plus pâles, sans jamais se croiser.
 *
 * Demandes précédentes conservées (2026-11-17) : pas de saut, ils tournent la tête, ils regardent
 * ce qu'on fait — au toucher, tous tournent la tête et les yeux vers le doigt.
 *
 * Fonctions pures : celles marquées « worklet » tournent à chaque image sur le fil d'interface
 * (src/ui/arene-agents.tsx) ; toutes se testent sans appareil. Unités : points, secondes, degrés.
 */

/** Ce que chaque agent fait de sa tête et de ses yeux. */
export interface Agent {
  /** Tête et corps tournés à gauche (négatif) ou à droite, en degrés. */
  tourne: number;
  /** Penché vers le bas (négatif) ou le haut, en degrés. */
  bascule: number;
  /** Regard, de -1 à 1 sur chaque axe. */
  rx: number;
  ry: number;
}

export interface Attention {
  x: number;
  y: number;
  /** Secondes d'attention restantes après le dernier toucher. */
  reste: number;
}

/** Où se trouve un agent sur l'anneau, pour un angle donné du manège. */
export interface Place {
  /** Centre de l'agent. */
  x: number;
  /** Hauteur de ses pieds. */
  sol: number;
  /** Taille : 1 devant, plus petit derrière. */
  echelle: number;
  /** 1 : tout devant ; 0 : tout au fond. */
  avant: number;
  /** -1 : tout à gauche ; 1 : tout à droite. */
  cote: number;
}

/** Rang du présentateur quand personne ne se présente (l'accueil). */
export const ACCUEIL = -1;

function borne(valeur: number, limite: number): number {
  'worklet';
  return Math.max(Math.min(valeur, limite), -limite);
}

/** Agents au repos, tête droite. */
export function creer(nombre: number): Agent[] {
  return Array.from({ length: nombre }, () => ({ tourne: 0, bascule: 0, rx: 0, ry: 0 }));
}

/**
 * Angle du manège qui amène l'agent `rang` devant. À l'accueil, l'anneau s'arrête à mi-chemin :
 * personne n'est devant, le dernier et le premier agent encadrent le centre.
 */
export function angleDe(rang: number, nombre: number): number {
  const cran = 360 / nombre;
  return rang < 0 ? -cran / 2 : rang * cran;
}

/** Le même angle, au tour près, le plus proche de l'angle actuel : le manège prend le chemin court. */
export function plusCourt(actuel: number, cible: number): number {
  return cible + Math.round((actuel - cible) / 360) * 360;
}

/** Place de l'agent `rang` sur l'anneau, dans une arène de `largeur` × `hauteur`. */
export function place(rang: number, nombre: number, angle: number, largeur: number, hauteur: number): Place {
  'worklet';
  const theta = (((rang * 360) / nombre - angle) * Math.PI) / 180;
  const avant = (Math.cos(theta) + 1) / 2;
  const cote = Math.sin(theta);
  // Celui de devant se détache nettement : la taille ne croît vraiment qu'à l'approche du centre.
  const devant = Math.pow(avant, 12);
  // Perspective : l'anneau est plus étroit au fond, et le fond est plus haut dans l'image. Le sol
  // ne descend vraiment qu'à l'approche du centre : ceux qui attendent restent au-dessus de celui
  // de devant au lieu de se cacher derrière lui.
  const rayon = Math.min(largeur * 0.4, 165) * (0.65 + 0.35 * avant);
  const fond = hauteur * 0.36;
  return {
    x: largeur / 2 + cote * rayon,
    sol: fond + avant * avant * (hauteur - 6 - fond),
    echelle: 0.43 + 0.23 * avant + 0.34 * devant,
    avant,
    cote,
  };
}

/**
 * Avance d'un pas : tête et yeux de chaque agent. `haut` : distance entre le haut de l'écran utile
 * et le haut de l'arène (le toucher est mesuré depuis l'écran). `taille` : hauteur d'un agent devant.
 */
export function vivre(agents: Agent[], dt: number, angle: number, largeur: number, hauteur: number, haut: number, taille: number, attention: Attention): void {
  'worklet';
  const pas = Math.min(Math.max(dt, 0), 0.05);
  const attentif = attention.reste > 0;
  const lissage = 1 - Math.exp(-pas * 9);

  for (let i = 0; i < agents.length; i += 1) {
    const a = agents[i]!;
    const p = place(i, agents.length, angle, largeur, hauteur);
    let tourne = 0;
    let bascule = 0;
    let rx = 0;
    let ry = 0;
    if (attentif) {
      // Il regarde ce qu'on fait : tête et yeux vers le doigt.
      const visage = haut + p.sol - taille * p.echelle * 0.6;
      rx = borne((attention.x - p.x) / 120, 1);
      ry = borne((attention.y - visage) / 220, 1);
      tourne = rx * 40;
      bascule = -ry * 14;
    } else {
      // Ceux des côtés se tournent vers celui qui se présente, au centre ; lui regarde droit devant.
      rx = borne(-p.cote * 1.1, 1);
      tourne = -p.cote * 30;
    }
    a.tourne += (tourne - a.tourne) * lissage;
    a.bascule += (bascule - a.bascule) * lissage;
    a.rx += (rx - a.rx) * lissage;
    a.ry += (ry - a.ry) * lissage;
  }
}
