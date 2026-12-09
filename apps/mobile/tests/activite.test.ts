/**
 * Vie du fil (src/fil/activite.ts, src/ui/format.ts) : nouveautés depuis la dernière visite, dernière
 * publication de chaque agent, âge d'une publication. Réponses réelles de l'API relevées le
 * 2026-11-17 (tests/fixtures/api-v1.json), avec des heures de mise en ligne ajoutées pour l'essai.
 */
import { describe, expect, it } from '@jest/globals';
import { PageFil } from '@curation/contrat';
import { lireDonnees } from '../src/appareil/etat';
import { compteDepuisApi, publicationDepuisApi } from '../src/donnees/source-api';
import { activiteDesAgents, compterNouvelles, dateDe, estNouvelle, plusRecente } from '../src/fil/activite';
import { fr } from '../src/textes/fr';
import { ageRelatif } from '../src/ui/format';
import jeu from './fixtures/api-v1.json';

const MAINTENANT = new Date('2026-12-06T12:00:00Z');
const ilYA = (minutes: number) => new Date(MAINTENANT.getTime() - minutes * 60_000).toISOString();
const reelles = PageFil.parse(jeu.fil_fr).publications;
const element = (id: number, publie_le: string | null) => publicationDepuisApi({ ...reelles.find((p) => p.id === id)!, publie_le }, 'https://site.example');
// 311 : Repo, il y a 20 min ; 287 : il y a 3 h ; 293 : il y a 2 jours.
const elements = [element(311, ilYA(20)), element(287, ilYA(180)), element(293, ilYA(2880))];
const comptes = jeu.comptes.comptes.map((c) => compteDepuisApi(c as Parameters<typeof compteDepuisApi>[0]));

describe('nouveautés depuis la dernière visite', () => {
  it('une première visite n’a pas de nouveautés', () => {
    expect(compterNouvelles(elements, null)).toBe(0);
    expect(estNouvelle(elements[0]!, null)).toBe(false);
  });

  it('compte les publications mises en ligne après la dernière vue', () => {
    expect(compterNouvelles(elements, ilYA(60))).toBe(1);
    expect(compterNouvelles(elements, ilYA(600))).toBe(2);
    expect(compterNouvelles(elements, ilYA(5))).toBe(0);
    expect(estNouvelle(elements[1]!, ilYA(60))).toBe(false);
  });

  it('retient la plus récente, et une date illisible ne compte pas', () => {
    expect(plusRecente(elements)).toBe(ilYA(20));
    expect(plusRecente([])).toBeNull();
    expect(compterNouvelles([element(311, 'pas une date')], ilYA(60))).toBe(0);
  });

  it('l’appareil garde la dernière publication vue, et écarte une valeur abîmée', () => {
    expect(lireDonnees(JSON.stringify({ derniereVue: ilYA(20) })).derniereVue).toBe(ilYA(20));
    expect(lireDonnees(JSON.stringify({ derniereVue: 'hier' })).derniereVue).toBeNull();
    expect(lireDonnees(null).derniereVue).toBeNull();
  });
});

describe('activité des agents', () => {
  const activites = activiteDesAgents(comptes, elements, ilYA(60));

  it('chaque agent a sa dernière publication chargée, ou aucune', () => {
    expect(activites).toHaveLength(comptes.length);
    for (const a of activites) {
      if (a.dernier) expect(a.dernier.publication.compteId).toBe(a.compte.id);
      const siennes = elements.filter((e) => e.publication.compteId === a.compte.id);
      expect(a.dernier === null).toBe(siennes.length === 0);
    }
  });

  it('ceux qui viennent de publier passent devant, et « nouveau » suit la dernière visite', () => {
    expect(activites[0]!.dernier?.publication.id).toBe('311');
    expect(activites[0]!.nouveau).toBe(true);
    const dates = activites.filter((a) => a.dernier).map((a) => Date.parse(dateDe(a.dernier!)!));
    expect(dates).toEqual([...dates].sort((x, y) => y - x));
    expect(activites.filter((a) => a.nouveau)).toHaveLength(1);
    expect(activiteDesAgents(comptes, elements, null).some((a) => a.nouveau)).toBe(false);
  });
});

describe('âge d’une publication', () => {
  it('minutes, puis heures jusqu’à 48 h, puis jours', () => {
    expect(ageRelatif(ilYA(0), MAINTENANT, fr.vie)).toBe('à l’instant');
    expect(ageRelatif(ilYA(12), MAINTENANT, fr.vie)).toBe('il y a 12 min');
    expect(ageRelatif(ilYA(180), MAINTENANT, fr.vie)).toBe('il y a 3 h');
    expect(ageRelatif(ilYA(47 * 60), MAINTENANT, fr.vie)).toBe('il y a 47 h');
    expect(ageRelatif(ilYA(2880), MAINTENANT, fr.vie)).toBe('il y a 2 j');
  });

  it('une date absente, illisible ou future n’a pas d’âge', () => {
    expect(ageRelatif(null, MAINTENANT, fr.vie)).toBeNull();
    expect(ageRelatif('pas une date', MAINTENANT, fr.vie)).toBeNull();
    expect(ageRelatif(new Date(MAINTENANT.getTime() + 60_000).toISOString(), MAINTENANT, fr.vie)).toBeNull();
  });
});
