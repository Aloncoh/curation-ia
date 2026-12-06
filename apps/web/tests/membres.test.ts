// Connexion des membres (ADR 0022) : essais sur une base SQLite temporaire, avec les réponses de GitHub simulées.
// Ce sont des tests sur données fictives : ils prouvent que la bibliothèque fonctionne avec notre base, nos tables
// renommées et nos dates en texte ISO, et que nos garde-fous tiennent. Ils ne valident pas une vraie connexion.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createClient, type Client } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DOSSIER_MIGRATIONS_MEMBRES, TABLE_MIGRATIONS_MEMBRES } from '../../../src/membres/migrate.ts';
import { COOKIE_CONDITIONS, configurationMembres, creerAuth, estFournisseur, type AuthMembres } from '../lib/membres.ts';

const SITE = 'http://localhost:3101';
const VERSION = '2026-12-04';
const ENV = {
  CURATION_MEMBRES_SECRET: 'secret-de-test-'.repeat(3),
  CURATION_MEMBRES_URL: SITE,
  CURATION_GITHUB_ID: 'identifiant-de-test',
  CURATION_GITHUB_SECRET: 'cle-de-test',
};
const JETON_GITHUB = 'jeton-github-de-test';

describe('configuration de la connexion', () => {
  it('est absente sans secret, sans adresse ou sans fournisseur', () => {
    expect(configurationMembres({})).toBeNull();
    expect(configurationMembres({ ...ENV, CURATION_MEMBRES_SECRET: 'trop-court' })).toBeNull();
    expect(configurationMembres({ ...ENV, CURATION_MEMBRES_URL: 'http://exemple.org' })).toBeNull();
    expect(configurationMembres({ ...ENV, CURATION_GITHUB_SECRET: ' ' })).toBeNull();
  });

  it('ne retient que les fournisseurs dont les deux clés sont présentes', () => {
    const c = configurationMembres({ ...ENV, CURATION_GOOGLE_ID: 'seul' });
    expect(c?.url).toBe(SITE);
    expect(Object.keys(c?.fournisseurs ?? {})).toEqual(['github']);
    expect(configurationMembres({ ...ENV, CURATION_MEMBRES_URL: 'https://exemple.org/chemin' })?.url).toBe('https://exemple.org');
  });

  it('ne reconnaît que GitHub et Google', () => {
    expect(estFournisseur('github')).toBe(true);
    expect(estFournisseur('google')).toBe(true);
    expect(estFournisseur('apple')).toBe(false);
    expect(estFournisseur(null)).toBe(false);
  });
});

describe('parcours de connexion (GitHub simulé)', () => {
  let dossier: string;
  let client: Client;
  let auth: AuthMembres;
  let appels: string[];

  beforeEach(async () => {
    dossier = mkdtempSync(join(tmpdir(), 'curation-membres-'));
    client = createClient({ url: `file:${join(dossier, 'essai.db')}` });
    await migrate(drizzle(client), { migrationsFolder: DOSSIER_MIGRATIONS_MEMBRES, migrationsTable: TABLE_MIGRATIONS_MEMBRES });
    auth = creerAuth(client, configurationMembres(ENV)!, VERSION);
    appels = [];
    vi.stubGlobal('fetch', async (entree: string | URL | Request) => {
      const url = String(entree instanceof Request ? entree.url : entree);
      appels.push(url);
      if (url.startsWith('https://github.com/login/oauth/access_token')) return Response.json({ access_token: JETON_GITHUB, token_type: 'bearer', scope: 'read:user,user:email' });
      if (url === 'https://api.github.com/user') return Response.json({ id: 4242, login: 'ada', name: 'Ada Test', email: 'ada@example.org', avatar_url: 'https://avatars.example.org/u/4242' });
      if (url.startsWith('https://api.github.com/user/emails')) return Response.json([{ email: 'ada@example.org', primary: true, verified: true, visibility: 'public' }]);
      throw new Error(`appel réseau inattendu : ${url}`);
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    client.close();
    rmSync(dossier, { recursive: true, force: true });
  });

  /** Cookies d'un visiteur : ceux que le site pose sont renvoyés à la requête suivante. */
  function visiteur() {
    const pot = new Map<string, string>();
    const envoyer = async (chemin: string, init: RequestInit = {}) => {
      const reponse = await auth.handler(
        new Request(`${SITE}/api/auth${chemin}`, {
          ...init,
          headers: { origin: SITE, cookie: [...pot].map(([n, v]) => `${n}=${v}`).join('; '), ...(init.body ? { 'content-type': 'application/json' } : {}) },
        }),
      );
      for (const c of reponse.headers.getSetCookie()) {
        const [paire = ''] = c.split(';');
        const i = paire.indexOf('=');
        if (/max-age=0/i.test(c)) pot.delete(paire.slice(0, i));
        else pot.set(paire.slice(0, i), paire.slice(i + 1));
      }
      return reponse;
    };
    return { pot, envoyer };
  }

  /** Clic sur « Continuer avec GitHub », puis retour de GitHub ; rend l'adresse où le visiteur est renvoyé. */
  async function seConnecter(v: ReturnType<typeof visiteur>, conditions: boolean): Promise<string> {
    const depart = await v.envoyer('/sign-in/social', { method: 'POST', body: JSON.stringify({ provider: 'github', callbackURL: '/profil', errorCallbackURL: '/inscription?erreur=1' }) });
    expect(depart.status).toBe(200);
    const chezGitHub = new URL(((await depart.json()) as { url: string }).url);
    expect(chezGitHub.origin + chezGitHub.pathname).toBe('https://github.com/login/oauth/authorize');
    expect(chezGitHub.searchParams.get('redirect_uri')).toBe(`${SITE}/api/auth/callback/github`);
    expect(chezGitHub.searchParams.get('scope')).toContain('user:email');
    if (conditions) v.pot.set(COOKIE_CONDITIONS, VERSION);
    const retour = await v.envoyer(`/callback/github?code=code-de-test&state=${encodeURIComponent(chezGitHub.searchParams.get('state') ?? '')}`);
    expect(retour.status).toBe(302);
    return retour.headers.get('location') ?? '';
  }

  const lignes = async (table: string) => (await client.execute(`select * from ${table}`)).rows;

  it('crée le membre, ouvre la session et ne garde que le nécessaire', async () => {
    const v = visiteur();
    expect(await seConnecter(v, true)).toBe('/profil');

    const [membre] = await lignes('member');
    expect(membre).toMatchObject({ name: 'Ada Test', email: 'ada@example.org', email_verified: 1, image: 'https://avatars.example.org/u/4242', terms_version: VERSION });
    // Dates en texte ISO 8601 UTC, comme le reste de la base.
    for (const colonne of ['terms_accepted_at', 'created_at', 'updated_at']) expect(String(membre?.[colonne])).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);

    const [lien] = await lignes('member_identity');
    expect(lien).toMatchObject({ provider_id: 'github', account_id: '4242', access_token: null, refresh_token: null, id_token: null });
    const [session] = await lignes('member_session');
    expect(session).toMatchObject({ member_id: membre?.id, ip_address: null, user_agent: null });
    // Le jeton de GitHub n'est écrit nulle part, et un clic n'a rien laissé dans la table des vérifications.
    expect(JSON.stringify([await lignes('member'), await lignes('member_identity'), await lignes('member_session')])).not.toContain(JETON_GITHUB);
    expect(await lignes('member_verification')).toHaveLength(0);

    const lue = (await (await v.envoyer('/get-session')).json()) as { user: { email: string; termsVersion: string } } | null;
    expect(lue?.user).toMatchObject({ email: 'ada@example.org', termsVersion: VERSION });
  });

  it('ne crée pas de compte si la case des conditions n’a pas été cochée', async () => {
    const v = visiteur();
    const ou = await seConnecter(v, false);
    expect(ou.startsWith('/inscription?erreur=1')).toBe(true);
    expect(await lignes('member')).toHaveLength(0);
    expect(await lignes('member_session')).toHaveLength(0);
    expect(await (await v.envoyer('/get-session')).json()).toBeNull();
  });

  it('reconnecte un membre existant sans redemander les conditions ni créer de doublon', async () => {
    await seConnecter(visiteur(), true);
    const v = visiteur();
    expect(await seConnecter(v, false)).toBe('/profil');
    expect(await lignes('member')).toHaveLength(1);
    expect(await lignes('member_identity')).toHaveLength(1);
    expect((await lignes('member_identity'))[0]).toMatchObject({ access_token: null });
  });

  it('déconnecte, puis supprime le compte et tout ce qui s’y rattache', async () => {
    const v = visiteur();
    await seConnecter(v, true);
    const autre = visiteur();
    await seConnecter(autre, false);

    expect((await autre.envoyer('/sign-out', { method: 'POST', body: '{}' })).status).toBe(200);
    expect(await (await autre.envoyer('/get-session')).json()).toBeNull();
    expect(await lignes('member_session')).toHaveLength(1);

    expect((await v.envoyer('/delete-user', { method: 'POST', body: '{}' })).status).toBe(200);
    for (const table of ['member', 'member_identity', 'member_session']) expect(await lignes(table)).toHaveLength(0);
    expect(await (await v.envoyer('/get-session')).json()).toBeNull();
  });

  it('n’appelle que GitHub', async () => {
    await seConnecter(visiteur(), true);
    expect(appels.every((u) => u.startsWith('https://github.com/') || u.startsWith('https://api.github.com/'))).toBe(true);
  });
});
