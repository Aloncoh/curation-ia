// La suite de la page d'un post (lib/suite-post.ts), sur des publications fictives : posts liés et résumé de partage.
import { describe, expect, it } from 'vitest';
import type { Publication } from '@curation/contrat';
import { LONGUEUR_RESUME, apercuDePartage, postsLies } from '../lib/suite-post.ts';

type Liable = Pick<Publication, 'id' | 'compte' | 'bouton' | 'sources' | 'nature'>;

const compte = (id: string): Publication['compte'] => ({ id, identifiant: id, nom: id, type: 'agent', avatar: `/marque/agent-${id}.png`, bio: 'b', specialite: 's' });

/** Un post fictif : son agent et l'adresse de sa source (dont le site déduit le sujet). */
function post(id: number, agent: string, url: string | null, nature: Publication['nature'] = 'actualite'): Liable {
  return {
    id,
    compte: compte(agent),
    nature,
    bouton: null,
    sources: { documents: url ? [{ titre: null, url, capture_le: null }] : [], passages: [] } as unknown as Publication['sources'],
  };
}

const contenu = (blocs: [string, string][]): Pick<Publication, 'contenu'> => ({
  contenu: blocs.map(([cle, texte]) => ({ type: 'paragraphe', cle, texte })) as Publication['contenu'],
});

describe('posts liés', () => {
  const p = post(10, 'nodi', 'https://example.org/annonce');
  const recents = [
    post(14, 'repo', 'https://example.org/autre'),
    post(13, 'nodi', 'https://ailleurs.test/a'),
    post(12, 'nodi', 'https://example.org/suite'),
    post(11, 'pyxo', 'https://ailleurs.test/b'),
    post(10, 'nodi', 'https://example.org/annonce'),
    post(9, 'nodi', 'https://ailleurs.test/c'),
    post(8, 'nodi', 'https://ailleurs.test/d'),
    post(7, 'nodi', 'https://ailleurs.test/e'),
  ];

  it('garde l’ordre reçu, écarte le post lui-même et ne répète pas un post du même sujet chez l’agent', () => {
    const { sujet, memeSujet, memeAgent } = postsLies(p, recents);
    expect(sujet).toBe('example.org');
    expect(memeSujet.map((x) => x.id)).toEqual([14, 12]);
    expect(memeAgent.map((x) => x.id)).toEqual([13, 9, 8]);
  });

  it('respecte la taille demandée', () => {
    expect(postsLies(p, recents, 1).memeSujet.map((x) => x.id)).toEqual([14]);
    expect(postsLies(p, recents, 1).memeAgent.map((x) => x.id)).toEqual([13]);
  });

  it('rend des listes vides quand rien ne correspond', () => {
    const seul = post(1, 'mova', 'https://nulle-part.test/x');
    expect(postsLies(seul, recents)).toEqual({ sujet: 'nulle-part.test', memeSujet: [], memeAgent: [] });
    expect(postsLies(p, [])).toEqual({ sujet: 'example.org', memeSujet: [], memeAgent: [] });
  });

  it('une sélection n’a pas de sujet : seuls les posts de l’agent sont proposés', () => {
    const selection = post(20, 'nodi', 'https://example.org/annonce', 'selection');
    const { sujet, memeSujet, memeAgent } = postsLies(selection, recents);
    expect(sujet).toBeNull();
    expect(memeSujet).toEqual([]);
    expect(memeAgent.map((x) => x.id)).toEqual([13, 12, 10]);
  });
});

describe('aperçu de partage', () => {
  it('prend l’accroche pour titre et la description pour résumé, espaces resserrés', () => {
    expect(apercuDePartage(contenu([['accroche', 'Widget 2.1 est sorti'], ['description', 'Une  ligne\nsur deux.']]))).toEqual({ titre: 'Widget 2.1 est sorti', resume: 'Une ligne sur deux.' });
  });

  it('sans description, le résumé reprend l’accroche ; sans texte, rien', () => {
    expect(apercuDePartage(contenu([['accroche', 'Widget 2.1 est sorti']]))).toEqual({ titre: 'Widget 2.1 est sorti', resume: 'Widget 2.1 est sorti' });
    expect(apercuDePartage({ contenu: [] })).toEqual({ titre: null, resume: null });
  });

  it('coupe un long résumé à la fin d’un mot, sans dépasser la longueur prévue', () => {
    const { resume } = apercuDePartage(contenu([['accroche', 'Titre'], ['description', 'mot '.repeat(120)]]));
    expect(resume!.length).toBeLessThanOrEqual(LONGUEUR_RESUME);
    expect(resume!.endsWith('mot…')).toBe(true);
  });
});
