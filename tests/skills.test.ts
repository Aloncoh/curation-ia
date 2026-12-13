// Moteur de découverte des skills (skills.ts) : lecture des arbres, datation, diversité et un passage complet sans
// réseau (transport et résolveur injectés). Aucun skill n'est exécuté : le moteur ne lit que l'API de GitHub.
import { describe, expect, it } from 'vitest';
import type { Resolver, Transport } from '../src/collect/safe-fetch.ts';
import { etoilesParJour, indesirable, trierCandidats, versEntree } from '../src/ressources/decouverte.ts';
import { categorieDe, cheminsAjoutes, cheminsSkills, chercherSkills, datePremierCommit, depotsDuCode, diversifier, estNouveau, etatVide, lireEtat, DEPOTS_SUIVIS_INITIAUX, REQUETES_SKILLS } from '../src/ressources/skills.ts';

const MAINTENANT = '2026-12-11T08:00:00.000Z';
const depot = (nom: string, etoiles: number, extra: Record<string, unknown> = {}) => ({
  full_name: nom, html_url: `https://github.com/${nom}`, description: null, stargazers_count: etoiles,
  created_at: '2026-12-05T00:00:00Z', pushed_at: '2026-12-10T00:00:00Z', archived: false, fork: false, ...extra,
});
const arbre = (...chemins: string[]) => JSON.stringify({ tree: chemins.map((path) => ({ path, type: 'blob' })), truncated: false });
const commits = (...dates: string[]) => JSON.stringify(dates.map((date) => ({ commit: { author: { date }, committer: { date } } })));
const resolve: Resolver = async () => [{ address: '93.184.216.34', family: 4 }];

describe('moteur de skills : lectures', () => {
  it('ne garde que les fichiers SKILL.md, hors dépendances embarquées', () => {
    const corps = JSON.stringify({ tree: [
      { path: 'skills/a/SKILL.md', type: 'blob' }, { path: 'SKILL.md', type: 'blob' }, { path: 'README.md', type: 'blob' },
      { path: 'skills/a', type: 'tree' }, { path: 'node_modules/x/SKILL.md', type: 'blob' }, { path: 'docs/NOSKILL.md', type: 'blob' },
    ] });
    expect(cheminsSkills(corps)).toEqual({ chemins: ['SKILL.md', 'skills/a/SKILL.md'], tronque: false });
  });

  it('un premier relevé n’annonce rien ; ensuite seuls les fichiers en plus sont des ajouts', () => {
    expect(cheminsAjoutes(undefined, ['a/SKILL.md'])).toEqual([]);
    expect(cheminsAjoutes(['a/SKILL.md'], ['a/SKILL.md', 'b/SKILL.md'])).toEqual(['b/SKILL.md']);
  });

  it('distingue un skill nouveau d’un skill ancien découvert aujourd’hui ; sans date, pas « nouveau »', () => {
    expect(estNouveau('2026-12-03T10:00:00Z', MAINTENANT)).toBe(true);
    expect(estNouveau('2026-03-01T10:00:00Z', MAINTENANT)).toBe(false);
    expect(estNouveau(null, MAINTENANT)).toBe(false);
    expect(estNouveau('2027-01-01T00:00:00Z', MAINTENANT)).toBe(false);
  });

  it('date du premier commit : le plus ancien de la page ; page pleine ou vide, date non établie', () => {
    expect(datePremierCommit(commits('2026-12-09T00:00:00Z', '2026-12-02T00:00:00Z'), 100)).toBe('2026-12-02T00:00:00Z');
    expect(datePremierCommit(commits('2026-12-09T00:00:00Z', '2026-12-02T00:00:00Z'), 2)).toBeNull();
    expect(datePremierCommit('[]', 100)).toBeNull();
  });

  it('recherche de code : dépôts cités une fois, noms mal formés refusés', () => {
    const corps = JSON.stringify({ items: [{ path: 'SKILL.md', repository: { full_name: 'a/b' } }, { path: 'x/SKILL.md', repository: { full_name: 'a/b' } }, { path: 'SKILL.md', repository: { full_name: 'c/d' } }] });
    expect(depotsDuCode(corps)).toEqual(['a/b', 'c/d']);
    expect(() => depotsDuCode(JSON.stringify({ items: [{ path: 'SKILL.md', repository: { full_name: 'a/b c' } }] }))).toThrow();
  });

  it('range par thème et couvre le développement de bout en bout', () => {
    expect(categorieDe('acme/react-skill')).toBe('frontend');
    expect(categorieDe('acme/postgres-migrations skill')).toBe('backend');
    expect(categorieDe('acme/k8s-deploy')).toBe('devops');
    expect(categorieDe('acme/pentest-helper')).toBe('securite');
    expect(categorieDe('acme/swiftui-skill')).toBe('mobile');
    expect(categorieDe('acme/zzz')).toBe('autre');
    for (const theme of ['frontend', 'backend', 'testing', 'devops', 'security', 'mobile', 'data engineering', 'database', 'finance']) expect(REQUETES_SKILLS.some((q) => q.startsWith(`${theme} skill`))).toBe(true);
  });

  it('diversifie : deux par catégorie au plus, les catégories les moins vues d’abord', () => {
    const c = ['front1', 'front2', 'front3', 'back1', 'sec1'];
    const cat = (x: string) => x.replace(/\d/, '');
    expect(diversifier(c, cat, ['front', 'front', 'back'], 4)).toEqual(['sec1', 'back1', 'front1', 'front2']);
  });

  it('un état illisible repart de zéro', () => {
    expect(lireEtat('{"version":9}')).toEqual(etatVide());
    expect(lireEtat(null)).toEqual(etatVide());
  });
});

describe('découverte : vitesse et indésirables', () => {
  it('classe par étoiles gagnées par jour, pas par total', () => {
    const jeune = depot('a/jeune', 300, { created_at: '2026-12-01T08:00:00Z' });
    const vieux = depot('b/vieux', 5000, { created_at: '2023-12-01T08:00:00Z' });
    expect(etoilesParJour(jeune, MAINTENANT)).toBe(30);
    const { candidats } = trierCandidats([{ depot: vieux, sujet: 's' }, { depot: jeune, sujet: 's' }], { seuil: 100, connus: new Set(), max: 5, releveLe: MAINTENANT });
    expect(candidats.map((c) => c.depot.full_name)).toEqual(['a/jeune', 'b/vieux']);
  });

  it('écarte les dépôts indésirables, comptés avec leur motif', () => {
    expect(indesirable(depot('x/virtual-card-usdt-ai', 900))).toBe(true);
    expect(indesirable(depot('x/ai--manus', 900))).toBe(true);
    expect(indesirable(depot('x/agent-skills', 900))).toBe(false);
    const { candidats, ecartes } = trierCandidats([{ depot: depot('x/virtual-card-usdt-ai', 900), sujet: 's' }], { seuil: 100, connus: new Set(), max: 5, releveLe: MAINTENANT });
    expect(candidats).toEqual([]);
    expect(ecartes).toEqual([{ depot: 'x/virtual-card-usdt-ai', motif: 'indesirable' }]);
  });
});

describe('moteur de skills : un passage', () => {
  const transportDe = (arbres: Record<string, string[]>, appels: string[]): Transport => async (req) => {
    const url = decodeURIComponent(req.url.toString());
    appels.push(url);
    const ok = (corps: string) => ({ status: 200, headers: {}, body: Buffer.from(corps) });
    const a = /\/repos\/([^/]+\/[^/]+)\/git\/trees\//.exec(url);
    if (a) return ok(arbre(...(arbres[a[1]!] ?? [])));
    if (url.includes('/commits?path=')) return ok(commits('2026-12-08T00:00:00Z'));
    if (url.includes('/search/repositories')) return ok(JSON.stringify({ items: [depot('neo/react-skill', 3, { description: 'A React skill' }), depot('neo/sans-skill', 2), depot('spam/free-credits-skill', 50), depot('deja/connu', 9)] }));
    if (url.includes('/users/')) return ok('[]');
    return { status: 404, headers: {}, body: Buffer.from('{}') };
  };

  it('garde un dépôt à 3 étoiles dont le SKILL.md est vérifié, écarte le reste, sans recherche de code sans jeton', async () => {
    const appels: string[] = [];
    const arbres = { 'neo/react-skill': ['skills/react/SKILL.md'], 'neo/sans-skill': ['README.md'] };
    const r = await chercherSkills({ userAgent: 'test', maintenant: MAINTENANT, etat: etatVide(), connus: new Set(['deja/connu']), jeton: false, transport: transportDe(arbres, appels), resolve, attendre: async () => {}, plafonds: { recherches: 1, depotsSuivis: 7, createurs: 0 } });
    expect(r.trouves.map((t) => t.depot.full_name)).toEqual(['neo/react-skill']);
    expect(r.trouves[0]!.sujet).toBe('skills:recherche « topic:claude-skills »');
    expect(r.skills).toEqual([{ depot: 'neo/react-skill', chemin: 'skills/react/SKILL.md', premierVu: MAINTENANT, creeLe: '2026-12-08T00:00:00Z', nouveau: true, categorie: 'frontend' }]);
    expect(r.etat.sansSkill).toEqual(['neo/sans-skill']);
    expect(Object.keys(r.etat.createurs)).toContain('neo');
    expect(r.etat.curseur).toBe(1);
    expect(r.reportees).toContain('recherche de code (jeton absent)');
    expect(appels.some((u) => u.includes('/search/code'))).toBe(false);
    expect(appels.some((u) => u.includes('spam/') || u.includes('deja/connu/'))).toBe(false);
    // Tout passe par l'API : aucun fichier de skill n'est téléchargé, encore moins exécuté.
    expect(appels.every((u) => u.startsWith('https://api.github.com/'))).toBe(true);
    const entree = versEntree({ ...r.trouves[0]!, releveLe: MAINTENANT });
    expect(entree.decouverteVia).toContain('moteur de skills');
    expect(entree.decouverteVia).toContain('jamais exécuté');
    const { candidats } = trierCandidats(r.trouves, { seuil: 0, connus: new Set(), max: 4, releveLe: MAINTENANT });
    expect(candidats).toHaveLength(1);
  });

  it('dans un dépôt suivi, un SKILL.md de plus qu’au relevé précédent est un skill ajouté par un commit', async () => {
    const appels: string[] = [];
    const etat = etatVide();
    for (const d of DEPOTS_SUIVIS_INITIAUX) etat.depots[d] = { chemins: d === 'anthropics/skills' ? ['skills/pdf/SKILL.md'] : [], releveLe: '2026-12-10T08:00:00.000Z', depuis: '2026-12-01T00:00:00.000Z' };
    const arbres = { 'anthropics/skills': ['skills/pdf/SKILL.md', 'skills/sql-review/SKILL.md'] };
    const r = await chercherSkills({ userAgent: 'test', maintenant: MAINTENANT, etat, connus: new Set(), jeton: false, transport: transportDe(arbres, appels), resolve, attendre: async () => {}, plafonds: { recherches: 0, depotsSuivis: 7, createurs: 0 } });
    expect(r.skills.map((s) => `${s.depot}/${s.chemin}`)).toEqual(['anthropics/skills/skills/sql-review/SKILL.md']);
    expect(r.skills[0]).toMatchObject({ nouveau: true, categorie: 'backend' });
    expect(r.trouves).toEqual([]);
    expect(r.etat.depots['anthropics/skills']!.chemins).toHaveLength(2);
    expect(etat.depots['anthropics/skills']!.chemins).toHaveLength(1);
  });

  it('s’arrête sans insister quand l’API répond 403', async () => {
    const appels: string[] = [];
    const transport: Transport = async (req) => { appels.push(req.url.toString()); return { status: 403, headers: {}, body: Buffer.from('{}') }; };
    const r = await chercherSkills({ userAgent: 'test', maintenant: MAINTENANT, etat: etatVide(), connus: new Set(), jeton: false, transport, resolve, attendre: async () => {} });
    expect(appels).toHaveLength(1);
    expect(r.erreurs).toHaveLength(1);
    expect(r.trouves).toEqual([]);
  });
});
