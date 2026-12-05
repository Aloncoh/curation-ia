/**
 * Classement de l'onglet Explorer (src/recherche/classement.ts) : mêmes règles que le site.
 * Publications : réponses réelles de l'API relevées le 2026-11-17 (tests/fixtures/api-v1.json),
 * avec des heures de mise en ligne et des variantes fabriquées pour l'essai. Aucun réseau.
 */
import { describe, expect, it } from '@jest/globals';
import { PageFil, type Publication as PublicationV1 } from '@curation/contrat';
import { ENTREPRISES as ENTREPRISES_DU_SITE, entreprisesDe as entreprisesDuSite } from '../../web/lib/entreprise';
import { FENETRE_TOP_MS as FENETRE_DU_SITE, TAILLE_TOP as TAILLE_DU_SITE, topRecent as topDuSite } from '../../web/lib/explorer';
import { publicationDepuisApi } from '../src/donnees/source-api';
import { creerSourceExemples } from '../src/donnees/source-exemples';
import { ENTREPRISES, FENETRE_TOP_MS, TAILLE_TOP, deLEntreprise, entreprisesDe, nombreDeSources, repertorier, topRecent } from '../src/recherche/classement';
import jeu from './fixtures/api-v1.json';

const SITE = 'https://site.example';
const MAINTENANT = new Date('2026-12-03T12:00:00Z');
const ilYA = (heures: number) => new Date(MAINTENANT.getTime() - heures * 3_600_000).toISOString();

const reelles: PublicationV1[] = PageFil.parse(jeu.fil_fr).publications;
const p = (id: number) => reelles.find((x) => x.id === id)!;

/** Une publication fabriquée à partir d'une vraie : seule l'accroche et l'adresse changent. */
function variante(id: number, accroche: string, url: string | null): PublicationV1 {
  const base = p(311);
  return {
    ...base,
    id,
    original: null,
    contenu: base.contenu.filter((b) => b.cle === 'accroche').map((b) => ({ ...b, texte: accroche })),
    bouton: base.bouton && url ? { ...base.bouton, url } : null,
    media: null,
    sources: { ...base.sources, documents: [] },
  };
}

const VARIANTES = [
  variante(901, 'OpenAI releases GPT-5 for everyone', null),
  variante(902, 'A new agent toolkit', 'https://github.com/anthropics/claude-code'),
  variante(903, 'Research notes on world models', 'https://deepmind.google/blog/world-models'),
  variante(904, 'Meta-analysis of coding agents', null),
  variante(905, 'Runs any Llama model locally', null),
  variante(906, 'A small open model', 'https://huggingface.co/mistralai/some-model'),
  variante(907, 'Works with the OpenAI-compatible API of your choice', 'https://example.org/tool'),
  variante(908, 'Nothing about any company', 'https://example.org/else'),
];

describe('mêmes règles que le site', () => {
  it('la liste des entreprises est identique', () => {
    const resume = (liste: readonly { cle: string; nom: string; adresse: string; hotes: readonly string[]; comptes: readonly string[]; noms: RegExp }[]) =>
      liste.map((e) => ({ cle: e.cle, nom: e.nom, adresse: e.adresse, hotes: e.hotes, comptes: e.comptes, noms: e.noms.source, drapeaux: e.noms.flags }));
    expect(resume(ENTREPRISES)).toEqual(resume(ENTREPRISES_DU_SITE));
  });

  it('chaque publication reçoit les mêmes entreprises', () => {
    for (const publication of [...reelles, ...VARIANTES]) {
      expect({ id: publication.id, entreprises: entreprisesDe(publication) }).toEqual({ id: publication.id, entreprises: entreprisesDuSite(publication) });
    }
  });

  it('le top des 24 heures est le même', () => {
    const datees = [
      { ...p(311), publie_le: ilYA(1) },
      { ...p(287), publie_le: ilYA(5) },
      { ...p(293), publie_le: ilYA(30) },
      { ...VARIANTES[0]!, publie_le: ilYA(2) },
    ];
    expect(FENETRE_TOP_MS).toBe(FENETRE_DU_SITE);
    expect(TAILLE_TOP).toBe(TAILLE_DU_SITE);
    expect(topRecent(datees, MAINTENANT).map((c) => [c.p.id, c.sources])).toEqual(topDuSite(datees, MAINTENANT).map((c) => [c.p.id, c.sources]));
  });
});

describe('entreprises', () => {
  it('rattache par l’adresse officielle, par le compte GitHub ou Hugging Face, ou par le nom dans l’accroche', () => {
    expect(entreprisesDe(p(287))).toContain('google'); // blog.google
    expect(entreprisesDe(VARIANTES[0]!)).toEqual(['openai']);
    expect(entreprisesDe(VARIANTES[1]!)).toEqual(['anthropic']);
    expect(entreprisesDe(VARIANTES[2]!)).toEqual(['google']);
    expect(entreprisesDe(VARIANTES[4]!)).toEqual(['meta']);
    expect(entreprisesDe(VARIANTES[5]!)).toEqual(['mistral']);
  });

  it('ne rattache pas sur un mot voisin ni sans indice', () => {
    expect(entreprisesDe(VARIANTES[3]!)).toEqual([]); // « Meta-analysis »
    expect(entreprisesDe(VARIANTES[7]!)).toEqual([]);
  });
});

describe('top des dernières 24 heures', () => {
  it('classe par nombre de sources, puis du plus récent au plus ancien, sans les posts de plus de 24 heures', () => {
    const datees = [
      { ...p(311), publie_le: ilYA(1) }, // 2 sources
      { ...p(287), publie_le: ilYA(5) }, // 3 sources
      { ...p(293), publie_le: ilYA(30) }, // trop ancien
      { ...VARIANTES[0]!, publie_le: ilYA(2) }, // aucun document : 1 source
      { ...VARIANTES[1]!, publie_le: null }, // heure inconnue
      { ...VARIANTES[2]!, publie_le: new Date(MAINTENANT.getTime() + 60_000).toISOString() }, // dans le futur
    ];
    expect(topRecent(datees, MAINTENANT).map((c) => [c.p.id, c.sources])).toEqual([
      [287, 3],
      [311, 2],
      [901, 1],
    ]);
  });

  it('une sélection compte pour une source', () => {
    expect(nombreDeSources({ ...p(287), nature: 'selection' })).toBe(1);
    expect(nombreDeSources(p(287))).toBe(3);
  });
});

describe('répertoire', () => {
  const elements = [{ ...p(287), publie_le: ilYA(3) }, p(311), p(293), ...VARIANTES].map((x) => publicationDepuisApi(x, SITE));
  const repertoire = repertorier(elements, MAINTENANT);

  it('garde l’ordre reçu, classe le top et compte les entreprises de la plus citée à la moins citée', () => {
    expect(repertoire.elements.map((e) => e.publication.id)).toEqual(elements.map((e) => e.publication.id));
    expect(repertoire.top.map((c) => c.element.publication.id)).toEqual(['287']);
    const nombres = repertoire.entreprises.map((e) => e.n);
    expect(nombres).toEqual([...nombres].sort((a, b) => b - a));
    for (const e of repertoire.entreprises) {
      expect(deLEntreprise(repertoire, e.cle)).toHaveLength(e.n);
    }
    expect(repertoire.entreprises.find((e) => e.cle === 'google')!.n).toBeGreaterThanOrEqual(2); // 287 et la variante DeepMind
  });

  it('filtre par entreprise sans changer l’ordre ; sans choix, tout', () => {
    expect(deLEntreprise(repertoire, null)).toBe(repertoire.elements);
    const google = deLEntreprise(repertoire, 'google').map((e) => e.publication.id);
    expect(google).toEqual(repertoire.elements.map((e) => e.publication.id).filter((id) => google.includes(id)));
    expect(google).toEqual(expect.arrayContaining(['287', '903']));
    expect(google).not.toContain('908');
  });

  it('ne classe pas les exemples de la maquette', async () => {
    const exemples = (await creerSourceExemples().fil({ limite: 5 })).elements;
    expect(repertorier(exemples, MAINTENANT)).toEqual({ elements: [], top: [], entreprises: [] });
  });
});
