// Pages légales : les trois langues gardent la même structure, l'identité de l'éditeur ne vient que de l'environnement,
// et la page des cookies cite tout ce que le site enregistre réellement dans le navigateur.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { editeurDepuis } from '../apps/web/lib/editeur.ts';
import { REGLES_ROBOTS } from '../apps/web/lib/robots.ts';
import { COOKIE_LANGUE, HEBERGEUR, LANGUES, LEGAL_MIS_A_JOUR, PAGES_LEGALES, estPageLegale, legalDe, textesDe } from '../packages/textes/src/index.ts';
import type { BlocLegal, Editeur, Langue } from '../packages/textes/src/index.ts';

const pages = (langue: Langue, editeur: Editeur) =>
  legalDe(langue).pages({ site: textesDe(langue).commun.nomSite, mentionIA: textesDe(langue).post.mentionIA, editeur, hebergeur: HEBERGEUR, annee: 2026 });

const forme = (bloc: BlocLegal): string =>
  typeof bloc === 'string' ? 'texte' : 'liste' in bloc ? `liste:${bloc.liste.length}` : `tableau:${bloc.tableau.entetes.length}x${bloc.tableau.lignes.length}`;

const texteDe = (langue: Langue, editeur: Editeur, page: (typeof PAGES_LEGALES)[number]): string => JSON.stringify(pages(langue, editeur)[page]);

const vide: Editeur = { nom: null, adresse: null, contact: null, particulier: false };
const complet: Editeur = { nom: 'Nom Exemple', adresse: '1 rue Exemple, 75000 Paris', contact: 'contact@exemple.test', particulier: false };
const anonyme: Editeur = { nom: null, adresse: null, contact: null, particulier: true };
/** Particulier qui affiche son nom mais pas son adresse (choix de l'utilisateur du 2026-12-03). */
const nomme: Editeur = { nom: 'Nom Exemple', adresse: null, contact: null, particulier: true };

describe('pages légales', () => {
  it('ont la même structure dans les trois langues, quel que soit l’éditeur', () => {
    for (const editeur of [vide, complet, anonyme, nomme]) {
      const reference = pages('fr', editeur);
      for (const langue of LANGUES) {
        const p = pages(langue, editeur);
        expect(Object.keys(p)).toEqual([...PAGES_LEGALES]);
        for (const id of PAGES_LEGALES) {
          expect(p[id].titre.trim()).not.toBe('');
          expect(p[id].sections.map((s) => s.blocs.map(forme))).toEqual(reference[id].sections.map((s) => s.blocs.map(forme)));
          for (const s of p[id].sections) expect(s.titre.trim()).not.toBe('');
        }
      }
    }
  });

  it('ont des tableaux dont chaque ligne a autant de cellules que d’en-têtes', () => {
    for (const langue of LANGUES) {
      for (const id of PAGES_LEGALES) {
        for (const s of pages(langue, complet)[id].sections) {
          for (const bloc of s.blocs) {
            if (typeof bloc === 'string' || 'liste' in bloc) continue;
            for (const ligne of bloc.tableau.lignes) expect(ligne).toHaveLength(bloc.tableau.entetes.length);
          }
        }
      }
    }
  });

  it('affichent une case à compléter quand l’éditeur n’est pas renseigné, et plus aucune quand il l’est', () => {
    for (const langue of LANGUES) {
      const marque = legalDe(langue).aCompleter('').replace(/\s*\]$/, '');
      expect(texteDe(langue, vide, 'mentions-legales')).toContain(marque);
      for (const id of PAGES_LEGALES) expect(texteDe(langue, complet, id)).not.toContain(marque);
      expect(texteDe(langue, complet, 'mentions-legales')).toContain('Nom Exemple');
      expect(texteDe(langue, complet, 'confidentialite')).toContain('contact@exemple.test');
    }
  });

  it('en mode anonyme, ne montrent que l’hébergeur et ne laissent aucune case à compléter dans les mentions', () => {
    for (const langue of LANGUES) {
      const marque = legalDe(langue).aCompleter('').replace(/\s*\]$/, '');
      const mentions = texteDe(langue, anonyme, 'mentions-legales');
      expect(mentions).not.toContain(marque);
      expect(mentions).toContain(HEBERGEUR.nom);
      expect(mentions).toContain(HEBERGEUR.adresse);
      expect(mentions).toContain('2004-575');
    }
  });

  it('pour un particulier nommé, montrent son nom et l’hébergeur, sans adresse ni case à compléter dans les mentions', () => {
    for (const langue of LANGUES) {
      const marque = legalDe(langue).aCompleter('').replace(/\s*\]$/, '');
      const mentions = texteDe(langue, nomme, 'mentions-legales');
      expect(mentions).toContain('Nom Exemple');
      expect(mentions).toContain(HEBERGEUR.adresse);
      expect(mentions).toContain('2004-575');
      expect(mentions).not.toContain(marque);
      expect(texteDe(langue, { ...nomme, adresse: '1 rue Exemple' }, 'mentions-legales')).not.toContain('1 rue Exemple');
      expect(texteDe(langue, nomme, 'confidentialite')).toContain('Nom Exemple');
    }
  });

  it('citent la mention IA du catalogue et le nom de marque centralisé', () => {
    for (const langue of LANGUES) {
      const t = textesDe(langue);
      expect(texteDe(langue, complet, 'mentions-legales')).toContain(t.post.mentionIA);
      expect(texteDe(langue, complet, 'cgu')).toContain(`© 2026 ${t.commun.nomSite}`);
      expect(legalDe(langue).droits(2026, t.commun.nomSite)).toContain(`© 2026 ${t.commun.nomSite}`);
    }
  });

  it('listent sur la page des cookies tout ce que le site enregistre dans le navigateur', () => {
    const lire = (chemin: string) => readFileSync(fileURLToPath(new URL(chemin, import.meta.url)), 'utf8');
    const source = lire('../apps/web/components/Preferences.tsx') + lire('../apps/web/app/layout.tsx') + lire('../apps/web/lib/gouts.ts');
    const cles = [...new Set(source.match(/curation-[a-z]+/g) ?? [])];
    expect(cles.length).toBeGreaterThan(0);
    for (const langue of LANGUES) {
      const cookies = texteDe(langue, complet, 'cookies');
      expect(cookies).toContain(`"${COOKIE_LANGUE}"`);
      for (const cle of cles) expect(cookies).toContain(`"${cle}"`);
    }
  });

  it('reconnaît les adresses de pages et rien d’autre', () => {
    for (const id of PAGES_LEGALES) expect(estPageLegale(id)).toBe(true);
    for (const autre of ['', 'remboursement', 'CGU', null, 3]) expect(estPageLegale(autre)).toBe(false);
    expect(LEGAL_MIS_A_JOUR).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('robots.txt', () => {
  it('refuse les robots d’entraînement des IA et laisse passer les moteurs de recherche', () => {
    const refuses = REGLES_ROBOTS.filter((r) => r.disallow === '/').flatMap((r) => r.userAgent ?? []);
    expect(refuses).toEqual(expect.arrayContaining(['GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot']));
    for (const moteur of ['*', 'Googlebot', 'Bingbot', 'OAI-SearchBot']) expect(refuses).not.toContain(moteur);
  });
});

describe('identité de l’éditeur', () => {
  it('vient de l’environnement, sans espaces, et vaut null quand elle manque', () => {
    expect(editeurDepuis({} as NodeJS.ProcessEnv)).toEqual(vide);
    expect(editeurDepuis({ CURATION_EDITEUR_NOM: '  Nom Exemple ', CURATION_EDITEUR_ADRESSE: ' ', CURATION_EDITEUR_CONTACT: 'contact@exemple.test' } as unknown as NodeJS.ProcessEnv))
      .toEqual({ nom: 'Nom Exemple', adresse: null, contact: 'contact@exemple.test', particulier: false });
  });

  it('pour un particulier, garde le nom et masque l’adresse, même si elle est renseignée', () => {
    expect(editeurDepuis({ CURATION_EDITEUR_PARTICULIER: ' Oui ', CURATION_EDITEUR_NOM: 'Nom Exemple', CURATION_EDITEUR_ADRESSE: '1 rue Exemple', CURATION_EDITEUR_CONTACT: 'contact@exemple.test' } as unknown as NodeJS.ProcessEnv))
      .toEqual({ nom: 'Nom Exemple', adresse: null, contact: 'contact@exemple.test', particulier: true });
    expect(editeurDepuis({ CURATION_EDITEUR_PARTICULIER: 'oui' } as unknown as NodeJS.ProcessEnv)).toEqual(anonyme);
    expect(editeurDepuis({ CURATION_EDITEUR_PARTICULIER: 'non', CURATION_EDITEUR_NOM: 'Nom Exemple' } as unknown as NodeJS.ProcessEnv).particulier).toBe(false);
  });
});
