import { describe, expect, jest, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { lireDonnees } from '../src/appareil/etat';
import {
  DEBUT_ABREGEE,
  DUREE_ABREGEE_MS,
  DUREE_COMPLETE_MS,
  NOMBRE_AVATARS,
  enMouvement,
  etatAvatar,
  etatFil,
  etatHalo,
  etatMascotte,
  opaciteFond,
  sortie,
} from '../src/ouverture/chronologie';
import { Ouverture } from '../src/ouverture/Ouverture';

// Réduction des animations pilotée par la simulation de Reanimated (tests/simulations/reanimated.tsx).
const reduire = (oui: boolean) => {
  (globalThis as { __mouvementReduit?: boolean }).__mouvementReduit = oui;
};

const RAYON = 110;
const distance = (e: { x: number; y: number }) => Math.hypot(e.x, e.y);

describe('chronologie de l’ouverture', () => {
  test('courbes : bornes et forme', () => {
    expect(sortie(0)).toBe(0);
    expect(sortie(1)).toBe(1);
    expect(sortie(0.5)).toBeGreaterThan(0.8); // sortie franche
    expect(enMouvement(0.1)).toBeLessThan(0.1); // démarre doucement
    expect(enMouvement(0.9)).toBeGreaterThan(0.9); // et freine à l’arrivée
    for (let x = 0; x < 1; x += 0.05) expect(sortie(x + 0.05)).toBeGreaterThanOrEqual(sortie(x));
  });

  test('au départ, rien n’est visible : ni avatar ni mascotte', () => {
    for (let i = 0; i < NOMBRE_AVATARS; i += 1) expect(etatAvatar(0, i, RAYON).opacite).toBe(0);
    expect(etatMascotte(0, -200, 0.75).opacite).toBe(0);
  });

  test('les six avatars orbitent sur le cercle, régulièrement espacés', () => {
    const etats = Array.from({ length: NOMBRE_AVATARS }, (_, i) => etatAvatar(0.34, i, RAYON));
    for (const e of etats) {
      expect(e.opacite).toBeCloseTo(1, 10);
      expect(distance(e)).toBeCloseTo(RAYON, 3);
    }
    const ecart = Math.hypot(etats[0]!.x - etats[1]!.x, etats[0]!.y - etats[1]!.y);
    expect(ecart).toBeCloseTo(RAYON, 3); // hexagone régulier : côté = rayon
    // Ils tournent : la position change entre deux instants.
    expect(etatAvatar(0.2, 0, RAYON).x).not.toBeCloseTo(etatAvatar(0.3, 0, RAYON).x, 1);
  });

  test('ils se réunissent au centre et s’effacent', () => {
    expect(distance(etatAvatar(0.55, 0, RAYON))).toBeLessThan(RAYON);
    const reunis = etatAvatar(0.75, 0, RAYON);
    expect(distance(reunis)).toBeCloseTo(0, 5);
    expect(reunis.opacite).toBe(0);
  });

  test('la mascotte n’apparaît qu’après leur réunion, puis rejoint sa place sur « Bienvenue »', () => {
    expect(etatMascotte(0.6, -200, 0.75).opacite).toBe(0);
    const apparue = etatMascotte(0.76, -200, 0.75);
    expect(apparue.opacite).toBeCloseTo(1, 5);
    expect(apparue.y).toBeCloseTo(0, 10);
    const arrivee = etatMascotte(1, -200, 0.75);
    expect(arrivee.y).toBeCloseTo(-200, 5);
    expect(arrivee.echelle).toBeCloseTo(0.75, 5);
    expect(arrivee.opacite).toBeCloseTo(1, 5);
  });

  test('sans cible (ouvertures suivantes), la mascotte s’efface sur place', () => {
    const fin = etatMascotte(1, null, 1);
    expect(fin.opacite).toBeCloseTo(0, 5);
    expect(fin.y).toBe(0);
  });

  test('halo et fond', () => {
    expect(etatFil(0.3).opacite).toBeGreaterThan(0.5); // le fil relie les avatars en orbite
    expect(etatFil(0.7).opacite).toBe(0);
    expect(etatFil(0.7).echelle).toBeLessThan(0.1); // il s’est resserré avec eux
    expect(etatHalo(0.5).opacite).toBe(0);
    expect(etatHalo(0.66).opacite).toBeGreaterThan(0.4);
    expect(etatHalo(0.95).opacite).toBe(0);
    expect(opaciteFond(0.8)).toBe(1);
    expect(opaciteFond(1)).toBe(0);
  });

  test('durées : courte, et plus courte encore aux ouvertures suivantes', () => {
    expect(DUREE_COMPLETE_MS).toBeLessThanOrEqual(1600);
    expect(DUREE_ABREGEE_MS).toBeLessThan(600);
    // La version abrégée commence exactement quand la mascotte apparaît.
    expect(etatMascotte(DEBUT_ABREGEE, null, 1).opacite).toBe(0);
    expect(etatMascotte(DEBUT_ABREGEE + 0.05, null, 1).opacite).toBeGreaterThan(0);
  });
});

describe('composant d’ouverture', () => {
  test('affiche les six avatars réels et la mascotte, puis se termine sans attente ajoutée', async () => {
    reduire(false);
    const fin = jest.fn();
    await render(<Ouverture abregee={false} cible={{ centreY: 160, taille: 112 }} onFin={fin} />);
    for (const cle of ['agent-nodi', 'agent-repo', 'agent-pyxo', 'agent-mova', 'agent-pulse', 'agent-radar']) {
      expect(screen.getByTestId(`ouverture-${cle}`)).toBeTruthy();
    }
    expect(screen.getByTestId('ouverture-mascotte')).toBeTruthy();
    expect(fin).toHaveBeenCalledTimes(1);
  });

  test('réduction des animations : ni orbite ni avatars, un fondu seulement', async () => {
    reduire(true);
    const fin = jest.fn();
    await render(<Ouverture abregee={false} cible={null} onFin={fin} />);
    expect(screen.queryByTestId('ouverture-agent-nodi')).toBeNull();
    expect(screen.getByTestId('ouverture-mascotte')).toBeTruthy();
    expect(fin).toHaveBeenCalledTimes(1);
    reduire(false);
  });

  test('image arrêtée pour l’aperçu : ne se termine pas d’elle-même', async () => {
    const fin = jest.fn();
    await render(<Ouverture abregee={false} cible={null} onFin={fin} progressionFigee={0.4} />);
    expect(fin).not.toHaveBeenCalled();
  });
});

describe('état gardé sur l’appareil', () => {
  test('lecture prudente', () => {
    expect(lireDonnees(null).session).toBeNull();
    expect(lireDonnees('pas du json').ouvertureVue).toBe(false);
    const d = lireDonnees(JSON.stringify({ ouvertureVue: true, session: 'demo', interets: ['apprendre', 'inconnu'], preferencesTraitees: true }));
    expect(d).toEqual({ ouvertureVue: true, session: 'demo', interets: ['apprendre'], preferencesTraitees: true, langue: null, jaimes: [], affichage: 'clair', affichageChoisi: false, recherches: [], derniereVue: null, suivis: { agents: [], entreprises: [], themes: [] }, sujetsAimes: {}, gardes: [], fil: 'tout', notifsVuesLe: null });
    // Réglages et « j'aime » gardés sur l'appareil : valeurs inconnues écartées.
    expect(lireDonnees(JSON.stringify({ affichage: 'rose', jaimes: ['12', 3, ''], recherches: 'x' }))).toMatchObject({ affichage: 'clair', jaimes: ['12'], recherches: [] });
    // Thème : clair comme le site tant que rien n'est choisi ; un ancien « systeme » par défaut redevient clair.
    expect(lireDonnees(JSON.stringify({ affichage: 'systeme' }))).toMatchObject({ affichage: 'clair', affichageChoisi: false });
    expect(lireDonnees(JSON.stringify({ affichage: 'sombre' }))).toMatchObject({ affichage: 'sombre', affichageChoisi: true });
    expect(lireDonnees(JSON.stringify({ affichage: 'systeme', affichageChoisi: true }))).toMatchObject({ affichage: 'systeme', affichageChoisi: true });
    expect(lireDonnees(JSON.stringify({ affichage: 'sombre', affichageChoisi: true })).affichage).toBe('sombre');
    expect(lireDonnees(JSON.stringify({ session: 'admin' })).session).toBeNull();
    expect(lireDonnees(JSON.stringify({ langue: 'he' })).langue).toBe('he');
    expect(lireDonnees(JSON.stringify({ langue: 'de' })).langue).toBeNull();
  });
});
