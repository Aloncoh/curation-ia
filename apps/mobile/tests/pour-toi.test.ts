import { describe, expect, test } from '@jest/globals';
import jeu from '../fixtures/exemples.json';
import type { JeuExemples } from '../src/donnees/types';
import { interetsCorrespondants, ordonnerPourToi } from '../src/fil/pour-toi';
import { INTERETS } from '../src/interets';

const elements = (jeu as JeuExemples).publications.map((publication) => ({ publication }));
const ids = (liste: { publication: { id: string } }[]) => liste.map((e) => e.publication.id);

describe('« Pour toi » : ordre selon les centres d’intérêt', () => {
  test('sans centre d’intérêt, l’ordre de la source est conservé tel quel', () => {
    expect(ids(ordonnerPourToi(elements, []))).toEqual(ids(elements));
  });

  test('rien n’est jamais retiré du fil', () => {
    for (const { id } of INTERETS) {
      const ordre = ordonnerPourToi(elements, [id]);
      expect([...ids(ordre)].sort()).toEqual([...ids(elements)].sort());
    }
  });

  test('design et motion : la publication de Mova sur les images passe en tête', () => {
    expect(ids(ordonnerPourToi(elements, ['design-motion']))[0]).toBe('exemple-copilot-images');
  });

  test('le score compte les centres d’intérêt qui correspondent ; à égalité, l’ordre de la source', () => {
    const earshot = elements.find((e) => e.publication.id === 'projet-earshot')!.publication;
    expect(interetsCorrespondants(earshot, ['construire', 'apprendre', 'design-motion'])).toEqual(['construire', 'apprendre']);
    const ordre = ids(ordonnerPourToi(elements, ['design-motion', 'nouveautes-ia']));
    // Plusieurs publications ont un score de 1 (Nodi, assistants de code, Mova) : elles gardent l'ordre de la source.
    const enTete = ordre.slice(0, 3);
    expect(enTete).toEqual(ids(elements).filter((id) => enTete.includes(id)));
  });

  test('chaque centre d’intérêt correspond à au moins un exemple', () => {
    for (const { id } of INTERETS) {
      expect(elements.some((e) => interetsCorrespondants(e.publication, [id]).length > 0)).toBe(true);
    }
  });
});
