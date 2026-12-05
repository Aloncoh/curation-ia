/**
 * Manège des agents sur la page d'inscription : fonctions pures, sans appareil.
 */
import { describe, expect, it } from '@jest/globals';
import { ACCUEIL, angleDe, creer, place, plusCourt, vivre, type Agent, type Attention } from '../src/ui/arene-vie';

const LARGEUR = 390;
const HAUTEUR = 268;
const TAILLE = 144;
const NOMBRE = 6;
const CALME: Attention = { x: 0, y: 0, reste: 0 };

function places(angle: number) {
  return Array.from({ length: NOMBRE }, (_, i) => place(i, NOMBRE, angle, LARGEUR, HAUTEUR));
}

function simuler(agents: Agent[], secondes: number, angle: number, attention: Attention) {
  for (let i = 0; i < secondes * 60; i += 1) vivre(agents, 1 / 60, angle, LARGEUR, HAUTEUR, 50, TAILLE, attention);
}

describe('manège des agents', () => {
  it('à chaque tour, un nouvel agent est devant : au centre, le plus grand, le plus bas', () => {
    for (let actif = 0; actif < NOMBRE; actif += 1) {
      const tous = places(angleDe(actif, NOMBRE));
      const devant = tous[actif]!;
      expect(devant.x).toBeCloseTo(LARGEUR / 2, 5);
      expect(devant.echelle).toBeCloseTo(1, 5);
      expect(devant.avant).toBeCloseTo(1, 5);
      tous.forEach((p, i) => {
        if (i === actif) return;
        expect(p.echelle).toBeLessThan(0.75);
        expect(p.sol).toBeLessThan(devant.sol);
      });
    }
  });

  it('personne ne sort de l’arène ni ne se pose au même endroit qu’un autre', () => {
    for (const angle of [angleDe(ACCUEIL, NOMBRE), angleDe(0, NOMBRE), angleDe(3, NOMBRE), 17, 95]) {
      const tous = places(angle);
      tous.forEach((p, i) => {
        // L'agent le plus large fait 1,152 fois sa hauteur.
        const demi = (TAILLE * 1.152 * p.echelle) / 2;
        expect(p.x - demi).toBeGreaterThanOrEqual(0);
        expect(p.x + demi).toBeLessThanOrEqual(LARGEUR);
        expect(p.sol).toBeLessThanOrEqual(HAUTEUR);
        expect(p.sol - TAILLE * p.echelle).toBeGreaterThanOrEqual(0);
        tous.slice(i + 1).forEach((q) => expect(Math.hypot(p.x - q.x, p.sol - q.sol)).toBeGreaterThan(40));
      });
    }
  });

  it('à l’accueil, personne n’est devant : le dernier et le premier encadrent le centre', () => {
    const tous = places(angleDe(ACCUEIL, NOMBRE));
    expect(tous[0]!.x).toBeGreaterThan(LARGEUR / 2 + 40);
    expect(tous[NOMBRE - 1]!.x).toBeLessThan(LARGEUR / 2 - 40);
    expect(tous[0]!.echelle).toBeCloseTo(tous[NOMBRE - 1]!.echelle, 5);
    tous.forEach((p) => expect(p.echelle).toBeLessThan(1));
  });

  it('le manège avance toujours d’un cran dans le même sens, y compris du dernier au premier', () => {
    let angle = angleDe(ACCUEIL, NOMBRE);
    // Accueil, puis deux tours complets : 0, 1, … 5, 0, 1, … 5.
    for (let pas = 0; pas < 2 * NOMBRE; pas += 1) {
      const cible = plusCourt(angle, angleDe(pas % NOMBRE, NOMBRE));
      expect(cible - angle).toBeCloseTo(pas === 0 ? 30 : 60, 5);
      angle = cible;
      expect(place(pas % NOMBRE, NOMBRE, angle, LARGEUR, HAUTEUR).avant).toBeCloseTo(1, 5);
    }
  });

  it('sans toucher, ceux des côtés se tournent vers celui qui se présente', () => {
    const agents = creer(NOMBRE);
    simuler(agents, 2, angleDe(0, NOMBRE), CALME);
    // L'agent 1 est à droite du centre : il regarde à gauche ; l'agent 5, à gauche, regarde à droite.
    expect(agents[1]!.tourne).toBeLessThan(-20);
    expect(agents[1]!.rx).toBeLessThan(-0.8);
    expect(agents[5]!.tourne).toBeGreaterThan(20);
    // Celui de devant regarde droit devant lui.
    expect(Math.abs(agents[0]!.tourne)).toBeLessThan(1);
    expect(Math.abs(agents[0]!.rx)).toBeLessThan(0.05);
  });

  it('au toucher, tous tournent la tête vers le doigt et le suivent des yeux', () => {
    const agents = creer(NOMBRE);
    simuler(agents, 1, angleDe(0, NOMBRE), { x: LARGEUR + 60, y: 700, reste: 3 });
    // Le doigt est en bas à droite : tête à droite, regard à droite et vers le bas.
    for (const a of agents) {
      expect(a.tourne).toBeGreaterThan(30);
      expect(a.rx).toBeGreaterThan(0.8);
      expect(a.ry).toBeGreaterThan(0.8);
      expect(a.bascule).toBeLessThan(-8);
    }
    simuler(agents, 1, angleDe(0, NOMBRE), { x: -60, y: 700, reste: 3 });
    for (const a of agents) expect(a.tourne).toBeLessThan(-30);
  });
});
