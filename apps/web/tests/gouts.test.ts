// Goûts du visiteur (lib/gouts.ts), sur des publications fictives : lecture tolérante de ce que le navigateur a gardé,
// « Suivre », « J'aime », « Enregistrer », et composition du fil « Pour vous » avec la raison affichée.
import { describe, expect, it } from 'vitest';
import type { Publication } from '@curation/contrat';
import { GOUTS_VIDES, MAX_AIMES, MAX_GARDES, aChoisi, aimer, choisirOnglet, garder, lireGouts, pourVous, sontVides, suivre, type Gouts } from '../lib/gouts.ts';
import { sujetDe } from '../lib/sujet.ts';

type Lisible = Parameters<typeof pourVous>[0][number];

const compte = (id: string): Publication['compte'] => ({ id, identifiant: id, nom: id[0]!.toUpperCase() + id.slice(1), type: 'agent', avatar: `/marque/agent-${id}.png`, bio: 'b', specialite: 's' });

/** Un post fictif : son agent, son accroche et l'adresse de sa source. */
function post(id: number, agent: string, accroche: string, url: string): Lisible {
  return {
    id,
    compte: compte(agent),
    nature: 'actualite',
    contenu: [{ type: 'paragraphe', cle: 'accroche', texte: accroche }] as Publication['contenu'],
    original: null,
    bouton: null,
    media: null,
    sources: { documents: [{ titre: null, url, capture_le: null }], passages: [] } as unknown as Publication['sources'],
  };
}

const gouts = (o: Partial<Gouts>): Gouts => ({ ...GOUTS_VIDES, ...o });

describe('lecture des goûts gardés par le navigateur', () => {
  it('rend des goûts vides quand rien n’est gardé ou que le contenu est illisible', () => {
    for (const brut of [null, undefined, '', 'pas du JSON', '42', 'null', '[]']) expect(lireGouts(brut)).toEqual(GOUTS_VIDES);
  });

  it('écarte ce qui est mal formé ou inconnu, sans erreur, et garde le reste', () => {
    const lu = lireGouts(JSON.stringify({
      agents: ['nodi', 'nodi', 'Pas Un Identifiant', 7],
      entreprises: ['openai', 'entreprise-inconnue'],
      aimes: [{ id: 12, compte: 'nodi', sujet: 'Claude' }, { id: 12, compte: 'nodi', sujet: 'Doublon' }, { id: -1, compte: 'nodi' }, { id: 13, compte: 'repo', sujet: 9 }, 'x'],
      gardes: [5, 5, 0, '6', 2.5, 8],
      onglet: 'ailleurs',
      autre: '<script>',
    }));
    expect(lu).toEqual({
      agents: ['nodi'],
      entreprises: ['openai'],
      aimes: [{ id: 12, compte: 'nodi', sujet: 'Claude' }, { id: 13, compte: 'repo', sujet: null }],
      gardes: [5, 8],
      onglet: null,
    });
    expect(lireGouts(JSON.stringify({ onglet: 'pour-vous' })).onglet).toBe('pour-vous');
  });
});

describe('suivre, aimer, enregistrer', () => {
  it('suit puis ne suit plus, sans toucher au reste', () => {
    const suivi = suivre(suivre(GOUTS_VIDES, 'agents', 'nodi'), 'entreprises', 'openai');
    expect(suivi).toMatchObject({ agents: ['nodi'], entreprises: ['openai'] });
    expect(suivre(suivi, 'agents', 'nodi')).toMatchObject({ agents: [], entreprises: ['openai'] });
    expect(GOUTS_VIDES.agents).toEqual([]);
  });

  it('aime et enregistre du plus récent au plus ancien, et retire au second appui', () => {
    let g = aimer(aimer(GOUTS_VIDES, { id: 1, compte: 'nodi', sujet: 'Claude' }), { id: 2, compte: 'repo', sujet: null });
    g = garder(garder(g, 1), 2);
    expect(g.aimes.map((a) => a.id)).toEqual([2, 1]);
    expect(g.gardes).toEqual([2, 1]);
    g = garder(aimer(g, { id: 1, compte: 'nodi', sujet: 'Claude' }), 2);
    expect(g.aimes.map((a) => a.id)).toEqual([2]);
    expect(g.gardes).toEqual([1]);
  });

  it('borne ce qui est gardé', () => {
    let g = GOUTS_VIDES;
    for (let id = 1; id <= MAX_AIMES + 5; id++) g = garder(aimer(g, { id, compte: 'nodi', sujet: null }), id);
    expect(g.aimes).toHaveLength(MAX_AIMES);
    expect(g.aimes[0]!.id).toBe(MAX_AIMES + 5);
    expect(g.gardes).toHaveLength(MAX_GARDES);
    expect(g.gardes[0]).toBe(MAX_AIMES + 5);
  });

  it('ne garde rien pour l’onglet « Tout », qui est le fil par défaut', () => {
    const pourVousChoisi = choisirOnglet(GOUTS_VIDES, 'pour-vous');
    expect(pourVousChoisi.onglet).toBe('pour-vous');
    expect(sontVides(pourVousChoisi)).toBe(false);
    expect(sontVides(choisirOnglet(pourVousChoisi, 'tout'))).toBe(true);
  });

  it('considère le fil composable dès un agent, une entreprise ou un post aimé dont le sujet est connu', () => {
    expect(aChoisi(GOUTS_VIDES)).toBe(false);
    expect(aChoisi(gouts({ gardes: [3] }))).toBe(false);
    expect(aChoisi(gouts({ aimes: [{ id: 1, compte: 'nodi', sujet: null }] }))).toBe(false);
    expect(aChoisi(gouts({ aimes: [{ id: 1, compte: 'nodi', sujet: 'Claude' }] }))).toBe(true);
    expect(aChoisi(gouts({ agents: ['mova'] }))).toBe(true);
    expect(aChoisi(gouts({ entreprises: ['google'] }))).toBe(true);
  });
});

describe('fil « Pour vous »', () => {
  const recents = [
    post(40, 'radar', 'OpenAI lance un nouveau modèle', 'https://openai.com/blog/modele'),
    post(39, 'nodi', 'Un assistant apprend à planifier', 'https://example.org/assistant'),
    post(38, 'repo', 'Un dépôt pour tester des agents', 'https://example.org/depot'),
    post(37, 'pyxo', 'Une bibliothèque change de version', 'https://example.org/version'),
    post(36, 'nodi', 'OpenAI ouvre une API', 'https://openai.com/blog/api'),
  ];

  it('est vide tant que rien n’est choisi', () => {
    expect(pourVous(recents, GOUTS_VIDES)).toEqual([]);
  });

  it('garde l’ordre du fil et donne la raison : entreprise suivie d’abord, puis agent suivi', () => {
    const liste = pourVous(recents, gouts({ agents: ['nodi'], entreprises: ['openai'] }));
    expect(liste.map((x) => x.p.id)).toEqual([40, 39, 36]);
    expect(liste.map((x) => x.raison)).toEqual([
      { type: 'entreprise', nom: 'OpenAI' },
      { type: 'agent', nom: 'Nodi' },
      { type: 'entreprise', nom: 'OpenAI' },
    ]);
  });

  it('propose les posts du sujet d’un post aimé, mais pas ce post lui-même', () => {
    const sujet = sujetDe(recents[2]!)!.nom;
    expect(sujetDe(recents[3]!)!.nom).toBe(sujet);
    const liste = pourVous(recents, gouts({ aimes: [{ id: 38, compte: 'repo', sujet }] }));
    expect(liste.map((x) => x.p.id)).toEqual([39, 37]);
    expect(liste[0]!.raison).toEqual({ type: 'sujet', nom: sujet });
  });
});
