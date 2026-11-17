import { describe, expect, test } from '@jest/globals';
import jeu from '../fixtures/exemples.json';
import { creerSourceExemples } from '../src/donnees/source-exemples';
import type { JeuExemples } from '../src/donnees/types';
import { fr } from '../src/textes/fr';
import { dateCourte } from '../src/ui/format';
import { CLES_IMAGES } from '../src/ui/images';

const donnees = jeu as JeuExemples;

describe('données d’exemple', () => {
  test('toutes les publications sont signalées comme exemples', () => {
    expect(donnees.publications.length).toBeGreaterThan(0);
    for (const p of donnees.publications) expect(p.estExemple).toBe(true);
  });

  test('chaque publication a un auteur connu et des dates ISO 8601 en UTC', () => {
    const comptes = new Set(donnees.comptes.map((c) => c.id));
    for (const p of donnees.publications) {
      expect(comptes.has(p.compteId)).toBe(true);
      if (p.date !== null) expect(p.date).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/);
    }
    expect(donnees.genere_le).toMatch(/Z$/);
  });

  test('chaque image référencée existe dans l’application', () => {
    const cles = new Set(CLES_IMAGES);
    for (const c of donnees.comptes) expect(cles.has(c.avatar)).toBe(true);
    for (const p of donnees.publications) if (p.visuel?.type === 'montage') expect(cles.has(p.visuel.image)).toBe(true);
  });

  test('chaque visuel porte la mention d’illustration', () => {
    for (const p of donnees.publications) {
      // Les exemples n'ont que des montages et des schémas ; les visuels de l'API v1 n'ont pas de légende.
      if (p.visuel?.type === 'montage' || p.visuel?.type === 'schema') expect(p.visuel.legende).toContain('Illustration — ne prouve pas le fonctionnement');
    }
  });

  test('les liens externes sont en https', () => {
    for (const p of donnees.publications) {
      for (const l of [p.source, ...p.liens]) if (l) expect(l.url.startsWith('https://')).toBe(true);
    }
  });

  test('le fil est trié du plus récent au plus ancien', async () => {
    const fil = await creerSourceExemples().fil();
    const dates = fil.elements.map((e) => e.publication.date ?? '');
    expect([...dates].sort().reverse()).toEqual(dates);
    expect(fil.total).toBe(donnees.publications.length);
  });

  test('un compte sans publication reste consultable', async () => {
    const source = creerSourceExemples();
    expect((await source.compte('pulse'))?.nom).toBe('Pulse');
    expect(await source.publicationsDuCompte('pulse')).toEqual([]);
    expect(await source.compte('inconnu')).toBeNull();
    expect(await source.publication('inconnue')).toBeNull();
  });
});

describe('affichage des valeurs', () => {
  test('dates en heure de Paris', () => {
    expect(dateCourte('2026-10-29T19:47:53.000Z', 'fr')).toBe('29 oct. 2026');
    // 23 h 30 UTC le 31 décembre = 1er janvier à Paris.
    expect(dateCourte('2026-12-31T23:30:00.000Z', 'fr')).toBe('1 janv. 2027');
  });

  test('date absente ou invalide : rien à afficher (information masquée)', () => {
    expect(dateCourte(null, 'fr')).toBeNull();
    expect(dateCourte('pas une date', 'fr')).toBeNull();
  });

  test('accords', () => {
    expect(fr.commun.nombreExemples(1)).toBe('1 publication d’exemple');
    expect(fr.commun.nombreExemples(9)).toBe('9 publications d’exemple');
  });
});
