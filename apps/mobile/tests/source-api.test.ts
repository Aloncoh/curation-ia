/**
 * Source « api-v1 » sur des réponses réelles de l'API, relevées le 2026-11-17
 * (tests/fixtures/api-v1.json). Aucun réseau : `fetch` est remplacé par une table de routes.
 */
import { describe, expect, it } from '@jest/globals';
import { adresseCourte, creerSourceApi, ErreurApi, urlAbsolue } from '../src/donnees/source-api';
import jeu from './fixtures/api-v1.json';

const SITE = 'https://site.example';

type Route = { statut?: number; corps: unknown } | ((url: URL) => { statut?: number; corps: unknown });

function fauxFetch(routes: Record<string, Route>) {
  const appels: URL[] = [];
  const f = (async (adresse: string) => {
    const url = new URL(adresse);
    appels.push(url);
    const route = routes[url.pathname.replace('/api/v1', '')];
    const reponse = typeof route === 'function' ? route(url) : route;
    const statut = reponse ? (reponse.statut ?? 200) : 404;
    return { ok: statut < 400, status: statut, json: async () => (reponse ? reponse.corps : jeu.erreur_404) };
  }) as unknown as typeof fetch;
  return { f, appels };
}

const source = (routes: Record<string, Route>, langue: 'en' | 'fr' | 'he' = 'fr') => {
  const { f, appels } = fauxFetch(routes);
  return { source: creerSourceApi({ api: 'https://api.example/', site: SITE, langue, fetch: f }), appels };
};

describe('fil réel', () => {
  it('lit une page validée par le contrat, dans la langue demandée', async () => {
    const { source: s, appels } = source({ '/fil': { corps: jeu.fil_fr } });
    const page = await s.fil();
    expect(page.elements.map((e) => e.publication.id)).toEqual(jeu.fil_fr.publications.map((p) => String(p.id)));
    expect(page.total).toBeNull();
    expect(page.curseurSuivant).toBe(jeu.fil_fr.curseur_suivant);
    expect(appels[0]?.searchParams.get('langue')).toBe('fr');
    expect(appels[0]?.origin).toBe('https://api.example');
    for (const e of page.elements) {
      expect(e.publication.estExemple).toBe(false);
      expect(e.publication.api).toBeDefined();
      expect(e.publication.titre.length).toBeGreaterThan(0);
      expect(e.auteur?.id).toBe(e.publication.compteId);
    }
  });

  it('garde le titre, les passages et les liens de la source, sans rien ajouter', async () => {
    const { source: s } = source({ '/fil': { corps: jeu.fil_fr } });
    const { elements } = await s.fil();
    const p311 = elements.find((e) => e.publication.id === '311')!.publication;
    const brut = jeu.fil_fr.publications.find((p) => p.id === 311)!;
    expect(p311.titre).toBe(brut.contenu.find((b) => b.cle === 'accroche')!.texte);
    expect(p311.titrePassages).toEqual(brut.sources.passages.map((x) => ({ texte: x.texte, retrouve: x.trouve })));
    expect(p311.source?.url).toBe(brut.sources.documents[0]!.url);
    expect(p311.source?.libelle).toBe('github.com/reason-machines/reason-network');
    expect(p311.nature).toBe('projet');
    expect(elements.find((e) => e.auteur?.id === 'repo')?.auteur?.avatar).toBe('agent-repo');
  });

  it('rattache le montage au site et garde le carrousel', async () => {
    const { source: s } = source({ '/fil': { corps: jeu.fil_fr } });
    const { elements } = await s.fil();
    const image = elements.find((e) => e.publication.id === '293')!.publication.visuel;
    expect(image).toMatchObject({ type: 'image', uri: `${SITE}/medias/montages/ressources/gh-helixdb-helix-foundry.jpg` });
    const carrousel = elements.find((e) => e.publication.id === '287')!.publication.visuel;
    // Sans montage, une couverture est dessinée : fond de l'agent servi par le site et nom du sujet.
    expect(carrousel).toMatchObject({ type: 'couverture', titre: 'Gemini Intelligence', fond: `${SITE}/marque/fond-nodi-3.webp`, compteId: 'nodi' });
    expect(elements.find((e) => e.publication.id === '311')!.publication.visuel).toMatchObject({ type: 'couverture', titre: 'reason-network', compteId: 'repo' });
  });

  it('fil « Actualités » : ne garde que les actualités et lit la page suivante s’il en manque', async () => {
    const actualite = jeu.fil_fr.publications.find((p) => p.nature === 'actualite')!;
    const { source: s, appels } = source({
      '/fil': (url) =>
        url.searchParams.get('curseur') === 'suite'
          ? { corps: { langue: 'fr', publications: [{ ...actualite, id: 9001 }], curseur_suivant: null } }
          : { corps: { ...jeu.fil_fr, curseur_suivant: 'suite' } },
    });
    const page = await s.fil({ natures: ['actualite'] });
    expect(page.elements.map((e) => e.publication.id)).toEqual([String(actualite.id), '9001']);
    expect(page.elements.every((e) => e.publication.nature === 'actualite')).toBe(true);
    expect(appels).toHaveLength(2);
    expect(page.curseurSuivant).toBeNull();
  });

  it('hébreu : la traduction servie est gardée avec son original', async () => {
    const { source: s, appels } = source({ '/fil': { corps: jeu.fil_he } }, 'he');
    const { elements } = await s.fil();
    const api = elements[0]!.publication.api!;
    expect(appels[0]?.searchParams.get('langue')).toBe('he');
    expect(api.langue).toBe('he');
    expect(api.original).not.toBeNull();
    expect(elements[0]!.publication.titre).toMatch(/[֐-׿]/);
  });

  it('pourLangue : la même source, dans une autre langue', async () => {
    const { source: s, appels } = source({ '/fil': { corps: jeu.fil_he } });
    expect(s.pourLangue?.('fr')).toBe(s);
    await s.pourLangue?.('he').fil();
    expect(appels[0]?.searchParams.get('langue')).toBe('he');
  });
});

describe('publication, comptes, recherche', () => {
  it('publication : trouvée, introuvable (404), identifiant refusé sans appel', async () => {
    const { source: s, appels } = source({ '/publications/293': { corps: jeu.publication_293 } });
    expect((await s.publication('293'))?.publication.id).toBe('293');
    expect(await s.publication('99999999')).toBeNull();
    expect(appels).toHaveLength(2);
    expect(await s.publication('../comptes')).toBeNull();
    expect(appels).toHaveLength(2);
  });

  it('profil : le compte et ses publications en un seul appel', async () => {
    const { source: s, appels } = source({ '/comptes/nodi': { corps: jeu.compte_nodi }, '/comptes': { corps: jeu.comptes } });
    const [compte, publications] = await Promise.all([s.compte('nodi'), s.publicationsDuCompte('nodi')]);
    expect(compte).toMatchObject({ id: 'nodi', type: 'agent', avatar: 'agent-nodi' });
    expect(compte?.biographie).toBe(jeu.compte_nodi.compte.bio);
    expect(publications).toHaveLength(jeu.compte_nodi.publications.length);
    expect(appels).toHaveLength(1);
    expect((await s.comptes()).map((c) => c.id)).toEqual(jeu.comptes.comptes.map((c) => c.id));
  });

  it('recherche : total, résultats et raison affichée dans la langue', async () => {
    const { source: s, appels } = source({ '/recherche': { corps: jeu.recherche_mcp } });
    const r = await s.rechercher('mcp');
    expect(appels[0]?.searchParams.get('q')).toBe('mcp');
    expect(r.total).toBe(jeu.recherche_mcp.total);
    expect(r.resultats).toHaveLength(jeu.recherche_mcp.resultats.length);
    const premier = r.resultats[0]!;
    const raison = jeu.recherche_mcp.resultats[0]!.correspondances.find((c) => c.extrait)!;
    expect(premier.extrait?.segments[0]?.texte).toBe(raison.extrait);
    expect(premier.extrait?.champ).toBe('usage');
    expect(await s.suggestions()).toEqual([]);
  });

  it('recherche refusée par le serveur (400) : message du catalogue partagé', async () => {
    const { source: s } = source({ '/recherche': { statut: 400, corps: jeu.erreur_400 } });
    await expect(s.rechercher('mcp')).rejects.toThrow('Cette recherche n’a pas pu être traitée');
  });
});

describe('erreurs et adresses', () => {
  it('une réponse hors contrat est une erreur, jamais un affichage partiel', async () => {
    const { source: s } = source({ '/fil': { corps: { langue: 'fr', publications: [{ id: 'x' }], curseur_suivant: null } } });
    await expect(s.fil()).rejects.toBeInstanceOf(ErreurApi);
  });

  it('erreur du serveur et panne de réseau', async () => {
    const { source: s } = source({ '/fil': { statut: 500, corps: { erreur: { code: 'interne', message: 'x' } } } });
    await expect(s.fil()).rejects.toThrow('HTTP 500 · interne');
    const panne = creerSourceApi({ api: 'https://api.example', site: SITE, langue: 'fr', fetch: (async () => { throw new Error('Network request failed'); }) as unknown as typeof fetch });
    await expect(panne.fil()).rejects.toThrow('Network request failed');
  });

  it('urlAbsolue : https ou chemin du site, rien d’autre', () => {
    expect(urlAbsolue(SITE, '/medias/a.jpg')).toBe(`${SITE}/medias/a.jpg`);
    expect(urlAbsolue(`${SITE}/`, '/marque/b.png')).toBe(`${SITE}/marque/b.png`);
    expect(urlAbsolue(SITE, 'https://cdn.example/c.png')).toBe('https://cdn.example/c.png');
    expect(urlAbsolue(SITE, '//evil.example/x.png')).toBeNull();
    expect(urlAbsolue(SITE, 'javascript:alert(1)')).toBeNull();
    expect(urlAbsolue(SITE, 'http://insecure.example/x.png')).toBeNull();
  });

  it('adresseCourte : hôte et chemin, sans paramètres', () => {
    expect(adresseCourte('https://www.github.com/a/b/?x=1#y')).toBe('github.com/a/b');
  });
});
