/**
 * Fils personnalisés, notifications et Flash (src/fil/gouts.ts) : mêmes règles que le site
 * (apps/web/lib/gouts.ts, apps/web/lib/flash.ts) et que la chaîne (src/selection/modeles.ts).
 * Publications : réponses réelles de l'API relevées le 2026-11-17 (tests/fixtures/api-v1.json),
 * avec des heures et des variantes fabriquées pour l'essai. Aucun réseau.
 */
import { describe, expect, it } from '@jest/globals';
import { PageFil, type Publication as PublicationV1 } from '@curation/contrat';
import { annonceModele as annonceDeLaChaine } from '../../../src/selection/modeles';
import { flash as flashDuSite, genreFlash as genreDuSite } from '../../web/lib/flash';
import { GOUTS_VIDES, nouveautes as nouveautesDuSite, pourVous as pourVousDuSite, themeDe as themeDuSite, type Gouts as GoutsDuSite } from '../../web/lib/gouts';
import { lireDonnees } from '../src/appareil/etat';
import { publicationDepuisApi } from '../src/donnees/source-api';
import { aChoisi, annonceModele, flash, genreFlash, nouveautes, pourVous, themeDe, type Gouts } from '../src/fil/gouts';
import { sujetDe } from '../src/sujets/sujet';
import jeu from './fixtures/api-v1.json';

const SITE = 'https://site.example';
const MAINTENANT = new Date('2026-12-09T12:00:00Z');
const ilYA = (heures: number) => new Date(MAINTENANT.getTime() - heures * 3_600_000).toISOString();
const reelles: PublicationV1[] = PageFil.parse(jeu.fil_fr).publications;
const p = (id: number) => reelles.find((x) => x.id === id)!;

/** Une publication fabriquée à partir d'une vraie : accroche, nature, bouton et titre de source changent. */
function variante(id: number, o: { accroche: string; nature?: PublicationV1['nature']; url?: string | null; depot?: boolean; titreSource?: string; compte?: string; publie_le?: string }): PublicationV1 {
  const base = p(287);
  const url = o.url ?? null;
  return {
    ...base,
    id,
    nature: o.nature ?? base.nature,
    compte: o.compte ? { ...base.compte, id: o.compte, nom: o.compte } : base.compte,
    original: null,
    contenu: base.contenu.filter((b) => b.cle === 'accroche').map((b) => ({ ...b, texte: o.accroche })),
    bouton: url ? { ...base.bouton!, url, type: o.depot ? 'depot' : 'source' } : null,
    sources: { ...base.sources, documents: o.titreSource ? [{ ...base.sources.documents[0]!, url: url ?? base.sources.documents[0]!.url, titre: o.titreSource }] : url ? [{ ...base.sources.documents[0]!, url, titre: null }] : [] },
    publie_le: o.publie_le ?? ilYA(5),
    statut: 'publie',
  };
}

const VARIANTES = [
  variante(901, { accroche: 'A new agent skill for design reviews', nature: 'ressource', url: 'https://github.com/someone/design-review-skill', depot: true }),
  variante(902, { accroche: 'A fast vector database', nature: 'ressource', url: 'https://github.com/someone/vecdb', depot: true }),
  variante(903, { accroche: 'Gemini 4 arrives', nature: 'actualite', url: 'https://blog.google/technology/gemini-4', titreSource: 'Introducing Gemini 4, our most capable model', publie_le: ilYA(10) }),
  variante(904, { accroche: 'How to use Gemini 3 well', nature: 'actualite', url: 'https://blog.google/technology/tips', titreSource: 'How to get the best from Gemini 3', publie_le: ilYA(3) }),
  variante(905, { accroche: 'Claude Opus 6 is here', nature: 'actualite', url: 'https://www.anthropic.com/news/claude-opus-6', titreSource: 'Claude Opus 6', publie_le: ilYA(80) }),
  variante(906, { accroche: 'Anthropic adds a feature', nature: 'actualite', url: 'https://www.anthropic.com/news/feature', titreSource: 'A new feature for teams', compte: 'radar', publie_le: ilYA(1) }),
];
const TOUTES = [...reelles, ...VARIANTES];
const elements = TOUTES.map((x) => publicationDepuisApi(x, SITE));

/** Les goûts de l'application, traduits pour le site (identifiants numériques, sujets des posts aimés). */
function versSite(g: Gouts, vuLe: string | null = null): GoutsDuSite {
  return {
    ...GOUTS_VIDES,
    agents: [...g.agents],
    entreprises: [...g.entreprises],
    themes: [...g.themes],
    aimes: g.jaimes.map((id) => ({ id: Number(id), compte: TOUTES.find((x) => String(x.id) === id)?.compte.id ?? 'nodi', sujet: g.sujetsAimes[id] ?? null })),
    vuLe,
  };
}

const CAS: Gouts[] = [
  { agents: [], entreprises: [], themes: [], jaimes: [], sujetsAimes: {} },
  { agents: ['repo'], entreprises: [], themes: [], jaimes: [], sujetsAimes: {} },
  { agents: [], entreprises: ['google'], themes: [], jaimes: [], sujetsAimes: {} },
  { agents: [], entreprises: [], themes: ['skills'], jaimes: [], sujetsAimes: {} },
  { agents: [], entreprises: [], themes: ['depots'], jaimes: [], sujetsAimes: {} },
  { agents: ['nodi'], entreprises: ['anthropic'], themes: ['skills', 'depots'], jaimes: ['903'], sujetsAimes: { '903': 'Google' } },
  { agents: [], entreprises: [], themes: [], jaimes: ['311'], sujetsAimes: { '311': sujetDe(p(311))!.nom } },
];

describe('mêmes règles que le site', () => {
  it('thème de chaque publication', () => {
    for (const x of TOUTES) expect({ id: x.id, theme: themeDe(x) }).toEqual({ id: x.id, theme: themeDuSite(x) });
  });

  it('« Pour vous » : mêmes posts, même ordre, mêmes raisons', () => {
    for (const g of CAS) {
      const app = pourVous(elements, g).map(({ element, raison }) => [element.publication.id, raison]);
      const site = pourVousDuSite(TOUTES, versSite(g)).map(({ p: x, raison }) => [String(x.id), raison]);
      expect(app).toEqual(site);
    }
  });

  it('nouveautés : mêmes posts depuis la dernière ouverture, et tous avant la première', () => {
    for (const g of CAS) {
      for (const vuLe of [null, ilYA(6), ilYA(2)]) {
        const app = nouveautes(elements, g, vuLe).map(({ element }) => element.publication.id);
        const site = nouveautesDuSite(TOUTES, versSite(g, vuLe)).map(({ p: x }) => String(x.id));
        expect({ vuLe, app }).toEqual({ vuLe, app: site });
      }
    }
  });

  it('Flash : même genre pour chaque publication, mêmes cartes dans le même ordre', () => {
    for (const x of TOUTES) expect({ id: x.id, genre: genreFlash(x) }).toEqual({ id: x.id, genre: genreDuSite(x) });
    expect(flash(elements, MAINTENANT).map(({ element, genre }) => [element.publication.id, genre])).toEqual(
      flashDuSite(TOUTES, MAINTENANT).map(({ p: x, genre }) => [String(x.id), genre]),
    );
  });

  it('annonce de modèle : même verdict que la chaîne', () => {
    const titres = [
      'Introducing Gemini 4, our most capable model',
      'Claude Opus 6',
      'NVIDIA Nemotron 4 Super',
      'Qwen/Qwen4-35B-A3B',
      'Meta releases Llama 5',
      'Introducing Arcus, a new frontier model',
      'How to get the best from Gemini 3',
      'Elevated errors for Claude Opus 6',
      'GPT-6 vs Gemini 4',
      'A new feature for teams',
      'Our business model in 2027',
      'Mistral launches Magistral 2',
      'We distilled GPT-5 into a small model',
    ];
    for (const t of titres) expect({ t, oui: annonceModele(t) }).toEqual({ t, oui: annonceDeLaChaine(t) });
  });
});

describe('fils personnalisés', () => {
  it('rien de suivi : rien à proposer', () => {
    expect(aChoisi(CAS[0]!)).toBe(false);
    expect(pourVous(elements, CAS[0]!)).toEqual([]);
    // Un « j'aime » sans sujet ne suffit pas à composer un fil.
    expect(aChoisi({ ...CAS[0]!, jaimes: ['287'] })).toBe(false);
  });

  it('chaque post dit pourquoi il est là, la première raison qui vaut', () => {
    const g = CAS[5]!;
    const raisons = new Map(pourVous(elements, g).map(({ element, raison }) => [element.publication.id, raison]));
    // L'entreprise passe avant l'agent, l'agent avant le thème : les variantes sont signées par Nodi, suivi.
    expect(raisons.get('906')).toEqual({ type: 'entreprise', nom: 'Anthropic' });
    expect(raisons.get('901')).toEqual({ type: 'agent', nom: 'Nodi' });
    const themes = new Map(pourVous(elements, { ...g, agents: [] }).map(({ element, raison }) => [element.publication.id, raison]));
    expect(themes.get('901')).toEqual({ type: 'theme', nom: 'skills' });
    expect(themes.get('902')).toEqual({ type: 'theme', nom: 'depots' });
    // Un post déjà aimé n'est pas reproposé pour son seul sujet.
    expect(raisons.has('903') ? raisons.get('903')!.type : null).not.toBe('sujet');
  });

  it('les exemples de la maquette ne sont jamais proposés', () => {
    const exemple = { ...elements[0]!, publication: { ...elements[0]!.publication, api: undefined } };
    expect(pourVous([exemple], { ...CAS[5]!, agents: [exemple.publication.compteId] })).toEqual([]);
  });
});

describe('gardé sur l’appareil', () => {
  it('lit les suivis, les enregistrés et le fil choisi, et écarte ce qui est inconnu ou abîmé', () => {
    const d = lireDonnees(
      JSON.stringify({
        jaimes: ['903', '311'],
        sujetsAimes: { '903': 'Google', '311': 7, '999': 'Inconnu' },
        suivis: { agents: ['nodi', 'Pas Valide', 'nodi'], entreprises: ['google', 'inconnue'], themes: ['skills', 'autre'] },
        gardes: ['12', 12, ''],
        fil: 'pour-vous',
        notifsVuesLe: ilYA(2),
      }),
    );
    expect(d.suivis).toEqual({ agents: ['nodi'], entreprises: ['google'], themes: ['skills'] });
    expect(d.sujetsAimes).toEqual({ '903': 'Google' });
    expect(d.gardes).toEqual(['12']);
    expect(d.fil).toBe('pour-vous');
    expect(d.notifsVuesLe).toBe(ilYA(2));
    expect(lireDonnees(JSON.stringify({ fil: 'autre', notifsVuesLe: 'hier' }))).toMatchObject({ fil: 'tout', notifsVuesLe: null });
  });
});
