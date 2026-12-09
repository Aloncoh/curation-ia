/**
 * Sujets et logos (src/sujets/sujet.ts) : mêmes règles que le site (apps/web/lib/sujet.ts).
 * Le site donne ses couleurs sans marque en `hsl(…)` ; l'application les garde en hexadécimal.
 * Publications : réponses réelles de l'API relevées le 2026-11-17 (tests/fixtures/api-v1.json).
 */
import { describe, expect, it, jest } from '@jest/globals';
import { PageFil } from '@curation/contrat';
import { sujetDe as sujetDuSite, sujetDeLAdresse as sujetDuSiteParAdresse, titreAnnonce as titreDuSite, type Sujet as SujetDuSite } from '../../web/lib/sujet';
import { ENTREPRISES } from '../src/recherche/classement';
import donnees from '../src/sujets/donnees.json';
import { sujetDe, sujetDeLAdresse, teinteVersHex, titreAnnonce } from '../src/sujets/sujet';
import jeu from './fixtures/api-v1.json';

/** Le sujet du site, sa couleur `hsl(h 62% 46%)` convertie comme le fait l'application. */
function attendu(s: SujetDuSite | null) {
  if (!s) return null;
  const hsl = /^hsl\((\d+) 62% 46%\)$/.exec(s.couleur);
  return { ...s, couleur: hsl ? teinteVersHex(Number(hsl[1])) : s.couleur };
}

const ADRESSES = [
  ...Object.keys(donnees.editeurs).map((h) => `https://${h}/blog/une-annonce`),
  ...Object.keys(donnees.editeurs).map((h) => `https://www.${h}/`),
  ...Object.keys(donnees.proprietaires).map((p) => `https://github.com/${p}/un-depot`),
  ...ENTREPRISES.map((e) => e.adresse),
  'https://github.com/reason-machines/reason-network',
  'https://github.com/anthropics/skills/tree/main/skills/frontend-design',
  'https://github.com/quelquun/design-tokens',
  'https://github.com/',
  'https://docs.anthropic.com/en/docs',
  'https://aws.amazon.com/blogs/aws/x',
  'https://blog.cloudflare.com/x',
  'https://www.bleepingcomputer.com/news/x',
  'https://blog.comfy.org/p/x',
  'https://exemple.inconnu.dev/x',
  'pas une adresse',
];

describe('mêmes sujets que le site', () => {
  it('chaque adresse donne le même nom, le même logo, la même couleur et le même domaine', () => {
    for (const url of ADRESSES) {
      expect({ url, sujet: sujetDeLAdresse(url) }).toEqual({ url, sujet: attendu(sujetDuSiteParAdresse(url)) });
    }
    expect(sujetDeLAdresse(null)).toBeNull();
  });

  it('chaque publication du jeu d’essai donne le même sujet et le même titre d’annonce', () => {
    const publications = PageFil.parse(jeu.fil_fr).publications;
    for (const p of [...publications, { ...publications[0]!, nature: 'selection' as const }]) {
      const sujet = sujetDe(p);
      expect({ id: p.id, sujet }).toEqual({ id: p.id, sujet: attendu(sujetDuSite(p)) });
      expect(titreAnnonce(p, sujet)).toBe(titreDuSite(p, sujetDuSite(p)));
    }
  });
});

describe('logos du site', () => {
  // Fichiers du site, lus depuis le dossier de l'application (là où Jest est lancé) ; le projet n'a pas les types de Node.
  const { existsSync, readFileSync, readdirSync } = jest.requireActual<{
    existsSync(chemin: string): boolean;
    readFileSync(chemin: string, encodage: 'utf8'): string;
    readdirSync(chemin: string): string[];
  }>('fs');
  const dossier = '../web/public/logos';
  const join = (a: string, b: string) => `${a}/${b}`;

  it('chaque logo cité par la table existe sur le site', () => {
    const cites = [...Object.values(donnees.editeurs), ...Object.values(donnees.proprietaires)].flatMap((e) => {
      const logo = e.logo as { type: string; src?: string };
      return logo.type === 'image' && logo.src ? [logo.src] : [];
    });
    for (const src of new Set(cites)) expect({ src, present: existsSync(join(dossier, src.replace('/logos/', ''))) }).toEqual({ src, present: true });
  });

  it('les logos dont la taille est écrite en « em » sont tracés par l’application, à l’identique du fichier', () => {
    const enEm = readdirSync(dossier)
      .filter((f) => f.endsWith('.svg') && /<svg[^>]*(width|height)="1em"/.test(readFileSync(join(dossier, f), 'utf8')))
      .map((f) => `/logos/${f}`);
    expect(Object.keys(donnees.traces).sort()).toEqual(enEm.sort());
    for (const [src, traces] of Object.entries(donnees.traces)) {
      const fichier = readFileSync(join(dossier, src.replace('/logos/', '')), 'utf8');
      expect(traces).toEqual([...fichier.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]));
    }
  });

  it('un logo que le décodeur natif dessine mal est remplacé par le tracé de la même marque, celui du site', () => {
    const g = sujetDuSiteParAdresse('https://deepmind.google/x')!;
    expect(donnees.remplacements['/logos/google.svg']).toEqual({ chemin: g.logo.type === 'svg' ? g.logo.chemin : null, couleur: g.couleur });
  });
});

describe('sujets', () => {
  it('un éditeur connu donne son logo ; un dépôt inconnu, le logo de GitHub et le nom du dépôt, sans visage', () => {
    expect(sujetDeLAdresse('https://www.anthropic.com/news/x')).toMatchObject({ nom: 'Anthropic', logo: { type: 'image', src: '/logos/anthropic.svg' }, domaine: 'modele' });
    expect(sujetDeLAdresse('https://github.com/reason-machines/reason-network')).toMatchObject({
      nom: 'reason-network',
      detail: 'reason-machines · GitHub',
      logo: { type: 'image', src: '/logos/github.svg' },
      domaine: 'code',
    });
  });

  it('un hôte inconnu reçoit un monogramme et une couleur stable, en hexadécimal', () => {
    const a = sujetDeLAdresse('https://blog.comfy.org/p/x');
    expect(a).toMatchObject({ nom: 'blog.comfy.org', logo: { type: 'monogramme', lettres: 'BC' } });
    expect(a!.couleur).toMatch(/^#[0-9a-f]{6}$/);
    expect(sujetDeLAdresse('https://blog.comfy.org/autre')!.couleur).toBe(a!.couleur);
  });

  it('chaque entreprise des pilules a un sujet à son nom', () => {
    for (const e of ENTREPRISES) expect(sujetDeLAdresse(e.adresse)).not.toBeNull();
  });
});
