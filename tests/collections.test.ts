// Collections thématiques (collections.ts) : regroupement déterministe, 3 à 10 éléments, diversité des créateurs.
import { describe, expect, it } from 'vitest';
import { assemblerCollections, elementDePost, elementDeSkill, type ElementCollection } from '../src/ressources/collections.ts';

const el = (depot: string, categorie: string, date: string, extra: Partial<ElementCollection> = {}): ElementCollection => ({ nom: depot.split('/')[1]!, depot, lien: `https://github.com/${depot}`, type: 'depot', categorie, date, ...extra });

describe('collections thématiques', () => {
  it('un thème à moins de trois éléments n’a pas de collection ; « autre » jamais', () => {
    const r = assemblerCollections([el('a/x', 'frontend', '2026-12-01'), el('b/y', 'frontend', '2026-12-02'), el('c/z', 'autre', '2026-12-03'), el('d/z', 'autre', '2026-12-03'), el('e/z', 'autre', '2026-12-03')]);
    expect(r).toEqual([]);
  });

  it('regroupe par thème, les plus récents d’abord, au plus deux par créateur et dix en tout, sans doublon de lien', () => {
    const elements = [
      el('a/un', 'frontend', '2026-12-01'), el('a/deux', 'frontend', '2026-12-02'), el('a/trois', 'frontend', '2026-12-03'),
      el('b/x', 'frontend', '2026-12-04'), el('b/x', 'frontend', '2026-12-05'),
      ...Array.from({ length: 12 }, (_, i) => el(`c${i}/s`, 'securite', `2026-11-${String(10 + i)}`)),
    ];
    const r = assemblerCollections(elements);
    expect(r.map((c) => [c.categorie, c.elements.length])).toEqual([['securite', 10], ['frontend', 3]]);
    expect(r[1]!.elements.map((e) => e.depot)).toEqual(['b/x', 'a/trois', 'a/deux']);
    expect(r[1]!.titre).toBe('3 dépôts pour le frontend');
    expect(r[0]!.elements[0]!.depot).toBe('c11/s');
  });

  it('respecte la fenêtre et les éléments déjà collectionnés', () => {
    const elements = [el('a/x', 'devops', '2026-12-01'), el('b/y', 'devops', '2026-12-02'), el('c/z', 'devops', '2026-12-03'), el('d/v', 'devops', '2026-10-01')];
    expect(assemblerCollections(elements, { depuis: '2026-11-15' })[0]!.elements).toHaveLength(3);
    expect(assemblerCollections(elements, { depuis: '2026-11-15', dejaCollectionnes: new Set(['https://github.com/a/x']) })).toEqual([]);
  });

  it('un skill pointe vers son dossier dans le dépôt, un post vers son dépôt', () => {
    const s = elementDeSkill({ depot: 'acme/skills', chemin: 'skills/sql review/SKILL.md', premierVu: '2026-12-11T08:00:00.000Z', creeLe: '2026-12-09T00:00:00Z', nouveau: true, categorie: 'backend' });
    expect(s).toMatchObject({ nom: 'sql review', lien: 'https://github.com/acme/skills/tree/HEAD/skills/sql%20review', type: 'skill', date: '2026-12-09T00:00:00Z', nouveau: true });
    expect(elementDeSkill({ depot: 'acme/solo', chemin: 'SKILL.md', premierVu: '2026-12-11T08:00:00.000Z', creeLe: null, nouveau: false, categorie: 'tests' })).toMatchObject({ nom: 'solo', lien: 'https://github.com/acme/solo', date: '2026-12-11T08:00:00.000Z' });
    expect(elementDePost({ id: 12, titre: 'react-skill', depot: 'neo/react-skill', publieLe: '2026-12-10T00:00:00Z' })).toMatchObject({ categorie: 'frontend', post: 12, lien: 'https://github.com/neo/react-skill' });
    const r = assemblerCollections([s, el('b/api', 'backend', '2026-12-08'), el('c/db', 'backend', '2026-12-07')]);
    expect(r[0]!.titre).toBe('3 skills et dépôts pour le backend et les API');
  });
});
