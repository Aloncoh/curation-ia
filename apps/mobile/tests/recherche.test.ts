import { describe, expect, test } from '@jest/globals';
import { creerSourceExemples } from '../src/donnees/source-exemples';
import type { Publication } from '../src/donnees/types';
import { GROUPES_DE_TERMES_PROCHES } from '../src/recherche/lexique';
import { decouperMots, normaliser, normaliserAvecPositions, singulier } from '../src/recherche/normaliser';
import { analyserRequete, indexer, LONGUEUR_MAX_REQUETE, rechercherDansIndex } from '../src/recherche/rechercher';

const source = creerSourceExemples();
const ids = async (requete: string) => (await source.rechercher(requete)).resultats.map((r) => r.publication.id);

// Jeu synthétique, écrit pour les tests : il n'est jamais affiché.
function publicationTest(id: string, titre: string, extra: Partial<Publication> = {}): Publication {
  return {
    id,
    nature: 'actualite',
    estExemple: true,
    compteId: 'test',
    titre,
    titrePassages: [],
    description: null,
    ressource: null,
    version: null,
    categories: [],
    date: null,
    libelleDate: 'Annoncé le',
    sections: [],
    attributions: [],
    questionsATester: [],
    mesures: [],
    source: null,
    liens: [],
    visuel: null,
    ...extra,
  };
}

describe('normalisation', () => {
  test('retire majuscules, accents et ligatures, remplace la ponctuation', () => {
    expect(normaliser('Sécurité')).toBe('securite');
    expect(normaliser('ŒUVRE')).toBe('oeuvre');
    expect(normaliser('l’IA, déjà !')).toBe('l ia  deja  ');
    expect(decouperMots(normaliser('Copilot CLI 0.166.0')).map((m) => m.mot)).toEqual(['copilot', 'cli', '0', '166', '0']);
  });

  test('garde les positions du texte d’origine pour le surlignage', () => {
    const t = normaliserAvecPositions('Élan');
    expect(t.norme).toBe('elan');
    expect(t.debut).toEqual([0, 1, 2, 3]);
    const emoji = normaliserAvecPositions('a🙂b');
    expect(emoji.norme).toBe('a b');
    expect(emoji.fin[1]).toBe(3);
  });

  test('pluriel prudent', () => {
    expect(singulier('images')).toBe('image');
    expect(singulier('jeux')).toBe('jeu');
    expect(singulier('codex')).toBe('codex');
    expect(singulier('plus')).toBe('plus');
    expect(singulier('process')).toBe('process');
    expect(singulier('ia')).toBe('ia');
  });
});

describe('recherche sur les exemples', () => {
  test('majuscules et accents sans effet', async () => {
    const attendu = ['exemple-extension-securite-copilot'];
    expect(await ids('sécurité')).toEqual(attendu);
    expect(await ids('SECURITE')).toEqual(attendu);
    expect(await ids('Securite')).toEqual(attendu);
  });

  test('début de mot dès 3 lettres, mot entier en dessous', async () => {
    expect(await ids('secur')).toEqual(['exemple-extension-securite-copilot']);
    expect(await ids('earsh')).toEqual(['projet-earshot']);
    // « ia » ne doit pas trouver « initial » ni « aide » : mot entier exigé.
    const r = await source.rechercher('ia');
    for (const resultat of r.resultats) {
      const surligne = [...resultat.titre, ...(resultat.extrait?.segments ?? [])]
        .filter((s) => s.surligne)
        .map((s) => normaliser(s.texte).trim());
      expect(surligne.every((m) => ['ia', 'ai', 'intelligence artificielle', 'artificial intelligence'].includes(m))).toBe(true);
    }
  });

  test('fragment au milieu d’un nom de ressource', async () => {
    expect(await ids('arsho')).toEqual(['projet-earshot']);
  });

  test('pluriel et singulier', async () => {
    expect(await ids('extensions')).toEqual(['exemple-extension-securite-copilot']);
    expect(await ids('images')).toEqual(['exemple-copilot-images']);
    expect(await ids('codex')).toEqual(['exemple-codex-cli-0-166-0']);
  });

  test('tous les termes doivent être trouvés ; mots vides ignorés', async () => {
    expect(await ids('copilot gemini')).toEqual([]);
    expect(await ids('le copilot')).toEqual(await ids('copilot'));
    expect((await ids('copilot')).length).toBe(5);
  });

  test('termes proches : signalés et appliqués', async () => {
    const r = await source.rechercher('ligne de commande');
    expect(r.termesProches).toEqual([{ saisie: 'ligne de commande', equivalents: ['command line', 'CLI'] }]);
    expect(r.resultats[0]?.publication.id).toBe('exemple-codex-cli-0-166-0');
    expect(r.resultats[0]?.viaTermesProches).toBe(true);

    const s = await source.rechercher('SÉCURISER');
    expect(s.resultats.map((x) => x.publication.id)).toEqual(['exemple-extension-securite-copilot']);
    expect(s.resultats[0]?.viaTermesProches).toBe(true);
  });

  test('aucune prétention sémantique : un besoin reformulé ne trouve rien', async () => {
    expect(await ids('repo pour un Jarvis')).toEqual([]);
    expect(await ids('Impeccable')).toEqual([]);
  });

  test('surlignage sur le texte affiché, accents compris', async () => {
    const r = await source.rechercher('securite');
    const titre = r.resultats[0]!.titre;
    expect(titre.filter((s) => s.surligne).map((s) => s.texte)).toEqual(['sécurité']);
    expect(titre.map((s) => s.texte).join('')).toBe(r.resultats[0]!.publication.titre);
  });

  test('l’extrait indique le champ où le terme a été trouvé', async () => {
    const r = await source.rechercher('sécuriser');
    expect(r.resultats[0]?.extrait?.champ).toBe('Ce que ça permet');
    expect(r.resultats[0]?.extrait?.segments.some((s) => s.surligne && s.texte === 'security')).toBe(true);
  });

  test('chaque résultat est une publication d’exemple avec son auteur', async () => {
    const r = await source.rechercher('github');
    expect(r.total).toBeGreaterThan(0);
    for (const x of r.resultats) {
      expect(x.publication.estExemple).toBe(true);
      expect(x.auteur?.id).toBe(x.publication.compteId);
    }
  });
});

describe('saisie maîtrisée, tri et pagination', () => {
  const pubs = [
    publicationTest('a', 'Alpha outil', { date: '2026-10-01T00:00:00.000Z' }),
    publicationTest('b', 'Beta outil outil', { date: '2026-10-03T00:00:00.000Z', categories: ['outil'] }),
    publicationTest('c', 'Gamma outil', { date: '2026-10-02T00:00:00.000Z' }),
  ];
  const index = indexer(pubs, []);

  test('requête vide ou faite d’espaces : aucun résultat, pas d’erreur', () => {
    expect(rechercherDansIndex(index, '   ').total).toBe(0);
    expect(rechercherDansIndex(index, '').requete).toBe('');
  });

  test('longueur maximale appliquée', () => {
    expect(analyserRequete('x'.repeat(500)).requete.length).toBe(LONGUEUR_MAX_REQUETE);
  });

  test('syntaxe brute sans effet', () => {
    expect(() => rechercherDansIndex(index, 'outil" OR 1=1 --')).not.toThrow();
  });

  test('tri par pertinence puis par date ; tri « plus récents »', () => {
    expect(rechercherDansIndex(index, 'outil').resultats.map((r) => r.publication.id)).toEqual(['b', 'c', 'a']);
    expect(rechercherDansIndex(index, 'outil', { tri: 'recents' }).resultats.map((r) => r.publication.id)).toEqual(['b', 'c', 'a']);
    expect(rechercherDansIndex(index, 'alpha outil', { tri: 'recents' }).resultats.map((r) => r.publication.id)).toEqual(['a']);
  });

  test('pagination par curseur ; curseur invalide refusé', () => {
    const p1 = rechercherDansIndex(index, 'outil', { limite: 2 });
    expect(p1.resultats).toHaveLength(2);
    expect(p1.curseurSuivant).toBe('2');
    const p2 = rechercherDansIndex(index, 'outil', { limite: 2, curseur: p1.curseurSuivant });
    expect(p2.resultats.map((r) => r.publication.id)).toEqual(['a']);
    expect(p2.curseurSuivant).toBeNull();
    expect(() => rechercherDansIndex(index, 'outil', { curseur: 'abc' })).toThrow('Curseur de recherche invalide');
  });
});

describe('lexique', () => {
  test('aucun terme n’appartient à deux groupes', () => {
    const vus = new Set<string>();
    for (const groupe of GROUPES_DE_TERMES_PROCHES) {
      for (const terme of groupe) {
        const cle = normaliser(terme).trim();
        expect(vus.has(cle)).toBe(false);
        vus.add(cle);
      }
    }
  });

  test('« plugin » et « extension » restent distincts', async () => {
    expect(await ids('plugin')).toEqual(['exemple-plugins-copilot']);
  });
});
