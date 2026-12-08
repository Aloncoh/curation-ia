// Bandeau Flash (lib/flash.ts), sur des publications fictives : nouveaux modèles et skills des 72 dernières heures.
import { describe, expect, it } from 'vitest';
import type { Publication } from '@curation/contrat';
import { flash, genreFlash } from '../lib/flash.ts';

const MAINTENANT = new Date('2026-12-08T12:00:00.000Z');

function post(id: number, o: { titre: string; url: string; nature?: Publication['nature']; publie_le?: string | null; accroche?: string; depot?: boolean }): Publication {
  return {
    id,
    nature: o.nature ?? 'actualite',
    statut: o.publie_le === null ? 'en_attente' : 'publie',
    publie_le: o.publie_le === undefined ? '2026-12-08T08:00:00.000Z' : o.publie_le,
    compte: { id: 'nodi', identifiant: 'nodi', nom: 'Nodi', type: 'agent', avatar: '/marque/agent-nodi.png', bio: 'b', specialite: 's' },
    contenu: [{ type: 'paragraphe', cle: 'accroche', texte: o.accroche ?? o.titre }],
    original: null,
    bouton: o.depot ? { type: 'depot', url: o.url } : null,
    media: null,
    sources: { documents: [{ titre: o.titre, url: o.url, capture_le: null }], passages: [] },
  } as unknown as Publication;
}

describe('genreFlash', () => {
  it('reconnaît une sortie de modèle chez un éditeur de modèles', () => {
    expect(genreFlash(post(1, { titre: 'Introducing GPT-6.2', url: 'https://openai.com/index/gpt-6-2/' }))).toBe('modele');
    expect(genreFlash(post(2, { titre: 'Gemini 4 Neon is now available', url: 'https://blog.google/technology/gemini-4-neon/' }))).toBe('modele');
  });

  it('laisse un produit, un partenariat ou un éditeur hors modèles', () => {
    expect(genreFlash(post(3, { titre: 'Bringing dots to more people in ChatGPT', url: 'https://openai.com/index/bringing-dots/' }))).toBeNull();
    expect(genreFlash(post(4, { titre: 'Introducing GPT-6.2', url: 'https://www.figma.com/blog/x' }))).toBeNull();
    expect(genreFlash(post(5, { titre: 'Introducing GPT-6.2', url: 'https://openai.com/index/gpt-6-2/', nature: 'ressource' }))).toBeNull();
  });

  it('reconnaît un skill, pas un simple dépôt', () => {
    expect(genreFlash(post(6, { titre: 'x', url: 'https://github.com/a/skills/tree/main/skills/frontend-design', nature: 'ressource', accroche: 'Un skill pour Claude Code.' }))).toBe('skill');
    expect(genreFlash(post(7, { titre: 'x', url: 'https://github.com/a/outil', nature: 'ressource', accroche: 'Une bibliothèque.' }))).toBeNull();
  });
});

describe('flash', () => {
  it('garde 72 heures de posts publiés, le plus récent d’abord, et écarte le reste', () => {
    const modele = (id: number, publie_le: string | null) => post(id, { titre: 'Introducing GPT-6.2', url: 'https://openai.com/index/gpt-6-2/', publie_le });
    const r = flash([
      modele(1, '2026-12-08T08:00:00.000Z'),
      modele(2, '2026-12-08T10:00:00.000Z'),
      modele(3, '2026-12-04T10:00:00.000Z'), // plus de 72 h
      modele(4, null), // pas publié
      modele(5, '2026-12-09T10:00:00.000Z'), // futur
      post(6, { titre: 'Bringing dots to more people in ChatGPT', url: 'https://openai.com/index/dots/' }),
    ], MAINTENANT);
    expect(r.map((x) => [x.p.id, x.genre])).toEqual([[2, 'modele'], [1, 'modele']]);
  });

  it('s’arrête à la taille demandée', () => {
    const lot = Array.from({ length: 9 }, (_, i) => post(i + 1, { titre: 'x', url: `https://github.com/a/skill-${i}`, nature: 'ressource', accroche: 'Un skill.' }));
    expect(flash(lot, MAINTENANT)).toHaveLength(6);
    expect(flash([], MAINTENANT)).toEqual([]);
  });
});
