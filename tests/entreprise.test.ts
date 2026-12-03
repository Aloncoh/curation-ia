// Choix d'une entreprise sur l'accueil du réseau et blocs d'Explorer (2026-12-03) : règles fixes, sans modèle.
import { describe, expect, it } from 'vitest';
import type { Publication } from '../packages/contrat/src/index.ts';
import { decompte, ENTREPRISES, entrepriseDeCle, entreprisesDe } from '../apps/web/lib/entreprise.ts';
import { avecVideo, topRecent } from '../apps/web/lib/explorer.ts';
import { instant } from '../src/api/v1/publications.ts';

type Morceau = { accroche?: string; suite?: string; url?: string | null; documents?: { titre: string | null; url: string | null }[]; original?: string; nature?: Publication['nature']; titreMedia?: string };

function post(m: Morceau, id = 1): Publication {
  const blocs = (accroche: string) => [{ type: 'paragraphe' as const, cle: 'accroche', texte: accroche }, { type: 'paragraphe' as const, cle: 'description', texte: m.suite ?? '' }];
  return {
    id, revision_id: id, nature: m.nature ?? 'actualite', statut: 'publie', date: '2026-12-03', badge: null, langue_originale: 'en', langue: m.original ? 'fr' : 'en', traduction: null,
    compte: { id: 'pulse', identifiant: 'pulse', nom: 'Pulse', type: 'agent', avatar: '/marque/pulse.png', bio: '', specialite: '' },
    contenu: blocs(m.accroche ?? ''), original: m.original ? blocs(m.original) : null,
    bouton: m.url ? { type: 'source', url: m.url, cible: m.url } : null,
    media: m.titreMedia ? { type: 'schema', titre: m.titreMedia, elements: [], lang: 'en' } : null, video: null, fond: null,
    validite: { remplacee_par: null, source_mise_a_jour: null },
    sources: { origine: 'agent_site', modele: null, documents: (m.documents ?? [{ titre: null, url: m.url ?? null }]).map((d) => ({ ...d, capture_le: null })), passages: [], verification: 'verifie' },
  } as Publication;
}

describe('entreprisesDe', () => {
  it('rattache par l’adresse officielle, sous-domaines compris', () => {
    expect(entreprisesDe(post({ url: 'https://openai.com/index/x' }))).toEqual(['openai']);
    expect(entreprisesDe(post({ url: 'https://www.anthropic.com/news/x' }))).toEqual(['anthropic']);
    expect(entreprisesDe(post({ url: 'https://deepmind.google/blog/x' }))).toEqual(['google']);
    expect(entreprisesDe(post({ url: 'https://aws.amazon.com/blogs/x' }))).toEqual(['amazon']);
  });

  it('sur GitHub et Hugging Face, lit le compte propriétaire et pas l’hébergeur', () => {
    expect(entreprisesDe(post({ url: 'https://github.com/anthropics/claude-code/releases/tag/v2' }))).toEqual(['anthropic']);
    expect(entreprisesDe(post({ url: 'https://huggingface.co/meta-llama/Llama-5' }))).toEqual(['meta']);
    expect(entreprisesDe(post({ url: 'https://github.com/quelquun/outil' }))).toEqual([]);
    expect(entreprisesDe(post({ url: 'https://huggingface.co/blog/annonce' }))).toEqual([]);
  });

  it('rattache par un nom dans l’accroche ou dans un titre de la source, mots entiers', () => {
    expect(entreprisesDe(post({ accroche: 'ChatGPT gets a new agent', url: 'https://techcrunch.com/x' }))).toEqual(['openai']);
    expect(entreprisesDe(post({ accroche: 'A new chip', documents: [{ titre: 'Nvidia unveils Rubin', url: 'https://example.com/a' }] }))).toEqual(['nvidia']);
    expect(entreprisesDe(post({ accroche: 'A release', titreMedia: 'Gemini 4' }))).toEqual(['google']);
    expect(entreprisesDe(post({ accroche: 'Intelligent agents and Metadata tools for Applesauce' }))).toEqual([]);
  });

  it('ne lit pas le reste du texte : une mention en passant ne rattache pas', () => {
    expect(entreprisesDe(post({ accroche: 'A new router for agents', suite: 'Compatible with the OpenAI API and Claude.', url: 'https://example.com/a' }))).toEqual([]);
  });

  it('lit l’accroche dans la langue de la source quand le post est traduit', () => {
    expect(entreprisesDe(post({ accroche: 'Un nouveau modèle', original: 'Mistral ships a new model' }))).toEqual(['mistral']);
  });

  it('peut rattacher une publication à plusieurs entreprises, dans l’ordre de la liste', () => {
    expect(entreprisesDe(post({ accroche: 'Microsoft brings Claude to Copilot', url: 'https://microsoft.com/x' }))).toEqual(['anthropic', 'microsoft']);
  });
});

describe('decompte et entrepriseDeCle', () => {
  it('compte les posts par entreprise, de la plus citée à la moins citée', () => {
    const d = decompte([post({ url: 'https://openai.com/a' }), post({ url: 'https://anthropic.com/a' }), post({ accroche: 'Claude 5 is out' }), post({ url: 'https://example.com' })]);
    expect(d.map((x) => [x.entreprise.cle, x.n])).toEqual([['anthropic', 2], ['openai', 1]]);
  });

  it('ne reconnaît que les identifiants de la liste', () => {
    expect(entrepriseDeCle('openai')?.nom).toBe('OpenAI');
    for (const v of ['OpenAI', 'inconnue', '', undefined, null, 3, ['openai']]) expect(entrepriseDeCle(v)).toBeNull();
    expect(new Set(ENTREPRISES.map((e) => e.cle)).size).toBe(ENTREPRISES.length);
    for (const e of ENTREPRISES) expect(e.cle).toMatch(/^[a-z]+$/);
  });
});

describe('topRecent', () => {
  const maintenant = new Date('2026-12-03T12:00:00.000Z');
  const p = (id: number, publie_le: string | null, sources: number, statut: Publication['statut'] = 'publie', nature: Publication['nature'] = 'actualite') =>
    ({ id, statut, nature, publie_le, sources: { documents: Array.from({ length: sources }, () => ({ titre: null, url: null, capture_le: null })) } }) as unknown as Publication;

  it('garde les 24 dernières heures, classées par nombre de sources puis par heure', () => {
    const top = topRecent([p(1, '2026-12-03T11:00:00.000Z', 1), p(2, '2026-12-03T08:00:00.000Z', 2), p(3, '2026-12-02T13:00:00.000Z', 2), p(4, '2026-12-02T11:59:59.000Z', 3)], maintenant);
    expect(top.map((x) => [x.p.id, x.sources])).toEqual([[2, 2], [3, 2], [1, 1]]);
  });

  it('écarte ce qui n’est pas publié, sans heure, illisible ou daté du futur', () => {
    expect(topRecent([p(1, null, 2), p(2, 'hier', 2), p(3, '2026-12-03T12:00:01.000Z', 2), p(4, '2026-12-03T10:00:00.000Z', 2, 'en_attente')], maintenant)).toEqual([]);
  });

  it('compte une sélection pour une source : ses documents sont les ressources rassemblées', () => {
    const top = topRecent([p(1, '2026-12-03T11:00:00.000Z', 12, 'publie', 'selection'), p(2, '2026-12-03T08:00:00.000Z', 2)], maintenant);
    expect(top.map((x) => [x.p.id, x.sources])).toEqual([[2, 2], [1, 1]]);
  });

  it('s’arrête à la taille demandée et compte au moins une source', () => {
    const top = topRecent([p(1, '2026-12-03T11:00:00.000Z', 0), p(2, '2026-12-03T10:00:00.000Z', 1), p(3, '2026-12-03T09:00:00.000Z', 1)], maintenant, 2);
    expect(top.map((x) => [x.p.id, x.sources])).toEqual([[1, 1], [2, 1]]);
  });
});

describe('avecVideo et instant', () => {
  it('ne garde que les publications qui portent une vidéo', () => {
    const video = { fournisseur: 'youtube' as const, integration: 'https://www.youtube-nocookie.com/embed/x', page: 'https://example.com', editeur: 'Example', titre: null };
    expect(avecVideo([{ id: 1, video }, { id: 2, video: null }, { id: 3 }]).map((x) => x.id)).toEqual([1]);
  });

  it('rend un instant ISO en UTC, ou null', () => {
    expect(instant('2026-12-03T11:36:02.000Z')).toBe('2026-12-03T11:36:02.000Z');
    expect(instant('2026-12-03 11:36:02')).toBe('2026-12-03T11:36:02.000Z');
    expect(instant('2026-12-03T13:36:02+02:00')).toBe('2026-12-03T11:36:02.000Z');
    for (const v of [null, undefined, '', 'bientôt', 12]) expect(instant(v)).toBeNull();
  });
});
