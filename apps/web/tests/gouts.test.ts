// Goûts du visiteur (lib/gouts.ts), sur des publications fictives : lecture tolérante de ce que le navigateur a gardé,
// « Suivre », « J'aime », « Enregistrer », et composition du fil « Pour vous » avec la raison affichée.
import { describe, expect, it } from 'vitest';
import type { Publication } from '@curation/contrat';
import { GOUTS_VIDES, MAX_AIMES, MAX_GARDES, aChoisi, aimer, choisirOnglet, garder, lireGouts, marquerVu, nouveautes, pourVous, themeDe, sontVides, suivre, type Gouts } from '../lib/gouts.ts';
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
      themes: [],
      aimes: [{ id: 12, compte: 'nodi', sujet: 'Claude' }, { id: 13, compte: 'repo', sujet: null }],
      gardes: [5, 8],
      onglet: null,
      vuLe: null,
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

describe('notifications sans compte', () => {
  const date = (p: Lisible, jour: string, publie_le: string | null = null) => ({ ...p, date: jour, publie_le });
  const recents = [
    date(post(50, 'nodi', 'Un modèle sort', 'https://example.org/a'), '2026-12-06', '2026-12-06T10:00:00.000Z'),
    date(post(49, 'repo', 'Un dépôt', 'https://example.org/b'), '2026-12-06', '2026-12-06T09:00:00.000Z'),
    date(post(48, 'nodi', 'Un assistant', 'https://example.org/c'), '2026-12-05'),
    date(post(47, 'nodi', 'Une annonce', 'https://example.org/d'), '2026-12-03', '2026-12-03T08:00:00.000Z'),
  ];
  const ids = (g: Gouts) => nouveautes(recents, g).map((x) => x.p.id);

  it('compte tous les posts suivis tant que la page n’a jamais été ouverte, et aucun si rien n’est suivi', () => {
    expect(ids(gouts({ agents: ['nodi'] }))).toEqual([50, 48, 47]);
    expect(ids(GOUTS_VIDES)).toEqual([]);
  });

  it('ne garde que les posts parus après la dernière ouverture ; sans heure connue, le début du jour', () => {
    expect(ids(gouts({ agents: ['nodi'], vuLe: '2026-12-05T12:00:00.000Z' }))).toEqual([50]);
    expect(ids(gouts({ agents: ['nodi'], vuLe: '2026-12-04T00:00:00.000Z' }))).toEqual([50, 48]);
    expect(ids(gouts({ agents: ['nodi'], vuLe: '2026-12-06T10:00:00.000Z' }))).toEqual([]);
  });

  it('ne note la visite que si le visiteur suit quelque chose, et écarte une date illisible', () => {
    const maintenant = new Date('2026-12-06T12:00:00.000Z');
    expect(marquerVu(GOUTS_VIDES, maintenant)).toBe(GOUTS_VIDES);
    expect(marquerVu(gouts({ agents: ['nodi'] }), maintenant).vuLe).toBe('2026-12-06T12:00:00.000Z');
    expect(lireGouts(JSON.stringify({ agents: ['nodi'], vuLe: 'hier' })).vuLe).toBeNull();
    expect(lireGouts(JSON.stringify({ agents: ['nodi'], vuLe: '2026-12-06T12:00:00Z' })).vuLe).toBe('2026-12-06T12:00:00.000Z');
  });
});

describe('thèmes à suivre : skills et dépôts GitHub', () => {
  const depot = (id: number, agent: string, accroche: string, url: string): Lisible => ({ ...post(id, agent, accroche, url), nature: 'ressource', bouton: { type: 'depot', url, cible: null } as unknown as Publication['bouton'] });
  const recents = [
    depot(60, 'repo', 'find-skills : votre agent trouve le skill qui lui manque', 'https://github.com/acme/find-skills'),
    depot(59, 'pulse', 'Un moteur d’inférence local pour Mac', 'https://github.com/acme/moteur'),
    post(58, 'nodi', 'Un modèle apprend un nouveau skill', 'https://example.org/modele'),
    depot(57, 'mova', 'Un outil de montage vidéo piloté par un agent', 'https://github.com/acme/agent-skills-video'),
  ];

  it('reconnaît un dépôt à son bouton, et un skill au mot « skill » dans l’accroche ou l’adresse', () => {
    expect(recents.map(themeDe)).toEqual(['skills', 'depots', null, 'skills']);
  });

  it('compose « Pour vous » avec le thème suivi, quel que soit l’agent, et garde le choix lisible', () => {
    expect(pourVous(recents, gouts({ themes: ['skills'] })).map((x) => [x.p.id, x.raison])).toEqual([[60, { type: 'theme', nom: 'skills' }], [57, { type: 'theme', nom: 'skills' }]]);
    expect(pourVous(recents, gouts({ themes: ['depots'] })).map((x) => x.p.id)).toEqual([59]);
    expect(aChoisi(gouts({ themes: ['depots'] }))).toBe(true);
    expect(sontVides(gouts({ themes: ['depots'] }))).toBe(false);
    expect(lireGouts(JSON.stringify({ themes: ['skills', 'skills', 'autre', 3] })).themes).toEqual(['skills']);
    expect(suivre(suivre(GOUTS_VIDES, 'themes', 'skills'), 'themes', 'skills').themes).toEqual([]);
  });
});
