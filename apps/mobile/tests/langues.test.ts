import { describe, expect, test } from '@jest/globals';
import { en } from '../src/textes/en';
import { CATALOGUES, LANGUES, langueDeLAppareil, langueDepuisCode, resoudreLangue, sensDe } from '../src/textes/langues';
import { dateCourte } from '../src/ui/format';

describe('choix de la langue (ADR 0012)', () => {
  test('ordre : choix mémorisé, puis appareil, puis anglais', () => {
    expect(resoudreLangue('en', [{ languageCode: 'fr' }])).toBe('en');
    expect(resoudreLangue(null, [{ languageCode: 'fr' }])).toBe('fr');
    expect(resoudreLangue(null, [])).toBe('en');
  });

  test('première langue disponible dans l’ordre des préférences de l’appareil', () => {
    expect(langueDeLAppareil([{ languageCode: 'de' }, { languageCode: 'he' }, { languageCode: 'fr' }])).toBe('he');
    expect(langueDeLAppareil([{ languageCode: 'de' }, { languageCode: 'es' }])).toBe('en');
    expect(langueDeLAppareil([{ languageCode: null, languageTag: 'fr-CA' }])).toBe('fr');
  });

  test('codes : ancien code Android de l’hébreu, régions, inconnus', () => {
    expect(langueDepuisCode('iw')).toBe('he');
    expect(langueDepuisCode('he-IL')).toBe('he');
    expect(langueDepuisCode('FR_fr')).toBe('fr');
    expect(langueDepuisCode('de')).toBeNull();
    expect(langueDepuisCode(undefined)).toBeNull();
  });

  test('sens de lecture : l’hébreu seul de droite à gauche', () => {
    expect(sensDe('he')).toBe('rtl');
    expect(sensDe('fr')).toBe('ltr');
    expect(sensDe('en')).toBe('ltr');
  });
});

/** Forme d'un catalogue : clés imbriquées, et type de chaque valeur. */
function forme(objet: Record<string, unknown>, prefixe = ''): string[] {
  return Object.entries(objet).flatMap(([cle, valeur]) =>
    valeur && typeof valeur === 'object' ? forme(valeur as Record<string, unknown>, `${prefixe}${cle}.`) : [`${prefixe}${cle}:${typeof valeur}`],
  );
}

function valeurs(objet: Record<string, unknown>): unknown[] {
  return Object.values(objet).flatMap((v) => (v && typeof v === 'object' ? valeurs(v as Record<string, unknown>) : [v]));
}

describe('catalogues', () => {
  test('les trois catalogues ont exactement les mêmes clés', () => {
    const reference = forme(en).sort();
    for (const langue of LANGUES) expect(forme(CATALOGUES[langue]).sort()).toEqual(reference);
  });

  test('aucun texte vide, y compris ceux produits par une fonction', () => {
    for (const langue of LANGUES) {
      for (const v of valeurs(CATALOGUES[langue])) {
        const texte = typeof v === 'function' ? (v as (...a: unknown[]) => unknown)('X', 'Y') : v;
        expect(typeof texte).toBe('string');
        expect((texte as string).trim().length).toBeGreaterThan(0);
      }
    }
  });

  test('l’hébreu isole les noms latins insérés dans une phrase', () => {
    expect(CATALOGUES.he.commun.profilDe('Nodi')).toContain('⁨Nodi⁩');
  });

  test('accords en anglais et en hébreu', () => {
    expect(CATALOGUES.en.commun.nombreExemples(1)).toBe('1 example post');
    expect(CATALOGUES.en.commun.nombreExemples(9)).toBe('9 example posts');
    expect(CATALOGUES.he.commun.nombreExemples(1)).toBe('פרסום אחד לדוגמה');
    expect(CATALOGUES.he.commun.nombreExemples(9)).toBe('9 פרסומים לדוגמה');
  });
});

describe('dates selon la langue, heure de Paris', () => {
  const iso = '2026-10-29T19:47:53.000Z';
  test('anglais et hébreu', () => {
    expect(dateCourte(iso, 'en')).toBe('29 Oct 2026');
    const hebreu = dateCourte(iso, 'he') ?? '';
    expect(hebreu).toMatch(/29/);
    expect(hebreu).toMatch(/2026/);
    expect(hebreu).toMatch(/[֐-׿]/);
  });
});
