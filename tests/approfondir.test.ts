// Capture de la page des actualités dont le flux ne donne qu'un titre ou une accroche (2026-11-05). Aucun réseau :
// transport et résolveur injectés.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { approfondir, barreFinale } from '../src/collect/approfondir.ts';
import { datePublieeDe } from '../src/collect/date-page.ts';
import type { Resolver, Transport } from '../src/collect/safe-fetch.ts';
import type { FeedSource } from '../src/sources.ts';
import { runCollect } from '../src/worker/collect.ts';
import { createTestDb, routeFetcher, type TestDb } from './helpers/db.ts';

const MAINTENANT = '2026-11-05T12:00:00.000Z';
const SOURCE = 'feed:intel-press'; // hôte autorisé : www.intc.com
const PUBLIQUE: Resolver = async () => [{ address: '93.184.216.34', family: 4 }];
const ARTICLE = `<html><head><title>Intel</title></head><body><article><h1>Intel ships a new AI accelerator</h1>
<p>The accelerator runs large language models locally with lower power use, according to the announcement published today by Intel.</p>
<p>Developers can target it through the existing OpenVINO toolkit, and the first laptops that include it ship next quarter in three markets.</p>
<p>Intel says the part handles speech, image and text workloads, and that independent benchmarks will follow once partners receive samples.</p>
</article></body></html>`;

function faux(pages: Record<string, { status?: number; body: string }>): Transport & { appels: string[] } {
  const appels: string[] = [];
  const t: Transport = async (req) => {
    const url = req.url.toString();
    appels.push(url);
    const p = pages[url];
    if (!p) return { status: 404, headers: {}, body: Buffer.from('Not Found') };
    return { status: p.status ?? 200, headers: { 'content-type': 'text/html; charset=utf-8' }, body: Buffer.from(p.body) };
  };
  return Object.assign(t, { appels });
}

let t: TestDb;
beforeEach(async () => {
  t = await createTestDb();
  await t.database.client.execute(`insert into source (id, kind, name, config, allowed_hosts, created_at) values ('${SOURCE}', 'feed', 'Intel', '{}', '["www.intc.com"]', 'x')`);
});
afterEach(() => t.cleanup());

/** Une actualité avec la capture du flux (`contenu`) et, si `brouillon`, son brouillon. */
async function actualite(id: number, o: { contenu: string; annonce?: string; brouillon?: [string, string | null] }) {
  const c = t.database.client;
  const url = `https://www.intc.com/news/${id}`;
  await c.execute({ sql: `insert into news_item (id, kind, title, announced_at, first_seen_at, status) values (?, 'annonce', ?, ?, ?, 'collected')`, args: [id, `Titre ${id}`, o.annonce ?? '2026-11-04T09:00:00.000Z', '2026-11-04T10:00:00.000Z'] });
  await c.execute({ sql: `insert into source_document (id, source_id, external_id, url, normalized_url, title, first_collected_at, last_seen_at) values (?, ?, ?, ?, ?, ?, 'x', 'x')`, args: [id, SOURCE, String(id), url, url, `Titre ${id}`] });
  await c.execute({ sql: `insert into news_item_document (news_item_id, document_id, role) values (?, ?, 'primary')`, args: [id, id] });
  await c.execute({ sql: `insert into document_snapshot (id, document_id, seq, content_hash, title, content, content_format, captured_at) values (?, ?, 1, 'h', ?, ?, 'text', 'x')`, args: [id, id, `Titre ${id}`, o.contenu] });
  if (o.brouillon) {
    await c.execute(`insert or ignore into llm_run (id, started_at, status, max_items, cap_run_micro_usd, cap_total_micro_usd) values ('r', 'x', 'terminee', 1, 1, 1)`);
    await c.execute({ sql: `insert into post_draft (news_item_id, run_id, status, rejection_reason, snapshot_id, model, prompt_version, created_at) values (?, 'r', ?, ?, ?, 'm', 'p', 'x')`, args: [id, o.brouillon[0], o.brouillon[1], id] });
  }
  return url;
}

const lancer = (transport: Transport, max?: number) =>
  approfondir(t.database, { now: () => MAINTENANT, timeoutMs: 1000, maxBytes: 1_000_000, userAgent: 'test', ...(max ? { max } : {}), deps: { transport, resolve: PUBLIQUE } });

describe('approfondir : capture des pages', () => {
  it('capture la page d’une actualité récente au flux vide, avant toute analyse', async () => {
    const url = await actualite(1, { contenu: '' });
    const r = await lancer(faux({ [url]: { body: ARTICLE } }));
    expect(r).toMatchObject([{ newsItemId: 1, statut: 'capturee' }]);
    const capture = (await t.database.client.execute(`select seq, content from document_snapshot where document_id = 1 order by seq desc limit 1`)).rows[0]!;
    expect(capture.seq).toBe(2);
    expect(String(capture.content)).toContain('runs large language models locally');
  });

  it('laisse les actualités trop anciennes, déjà analysées ou au texte suffisant', async () => {
    await actualite(1, { contenu: '', annonce: '2026-10-01T00:00:00.000Z' });
    await actualite(2, { contenu: '', brouillon: ['ecartee', 'hors_perimetre'] });
    await actualite(3, { contenu: 'x'.repeat(500) });
    const transport = faux({});
    expect(await lancer(transport)).toEqual([]);
    expect(transport.appels).toEqual([]);
  });

  it('reprend toujours une actualité à approfondir, même ancienne, en premier', async () => {
    const recente = await actualite(1, { contenu: '' });
    const ancienne = await actualite(2, { contenu: 'Accroche.', annonce: '2026-10-01T00:00:00.000Z', brouillon: ['a_approfondir', 'preuve_partielle'] });
    const transport = faux({ [recente]: { body: ARTICLE }, [ancienne]: { body: ARTICLE } });
    expect((await lancer(transport, 1)).map((x) => x.newsItemId)).toEqual([2]);
  });

  it('une page refusée est tracée avec son adresse et n’est pas redemandée avant 24 heures', async () => {
    const url = await actualite(1, { contenu: '' });
    const transport = faux({ [url]: { status: 403, body: 'Forbidden' } });
    expect(await lancer(transport)).toMatchObject([{ statut: 'refusee' }]);
    const trace = (await t.database.client.execute(`select status, error_message from run where kind = 'approfondir'`)).rows[0]!;
    expect(trace.status).toBe('failed');
    expect(String(trace.error_message)).toMatch(new RegExp(`^${url} — `));
    expect(await lancer(transport)).toEqual([]);
    expect(transport.appels).toEqual([url]);
  });

  it('avec ids, seule l’actualité nommée est capturée, même refusée depuis moins de 24 heures', async () => {
    const autre = await actualite(1, { contenu: '' });
    const visee = await actualite(2, { contenu: '' });
    const refus = faux({ [visee]: { status: 403, body: 'Forbidden' } });
    expect(await lancer(refus, 1)).toMatchObject([{ url: visee, statut: 'refusee' }]);
    const transport = faux({ [visee]: { body: ARTICLE }, [autre]: { body: ARTICLE } });
    const r = await approfondir(t.database, { now: () => MAINTENANT, timeoutMs: 1000, maxBytes: 1_000_000, userAgent: 'test', ids: [2], deps: { transport, resolve: PUBLIQUE } });
    expect(r).toMatchObject([{ newsItemId: 2, statut: 'capturee' }]);
    expect(transport.appels).toEqual([visee]);
  });

  it('une page refusée ne prend pas la place d’une autre au passage suivant', async () => {
    // Même date : le plus grand identifiant passe en premier.
    const autre = await actualite(1, { contenu: '' });
    const refusee = await actualite(2, { contenu: '' });
    const transport = faux({ [refusee]: { status: 403, body: 'Forbidden' }, [autre]: { body: ARTICLE } });
    expect(await lancer(transport, 1)).toMatchObject([{ url: refusee, statut: 'refusee' }]);
    expect(await lancer(transport, 1)).toMatchObject([{ url: autre, statut: 'capturee' }]);
    expect(transport.appels).toEqual([refusee, autre]);
  });

  it('lit d’abord la page d’une annonce de produit phare, avant une actualité plus récente (2026-12-14)', async () => {
    const recente = await actualite(1, { contenu: '' });
    const duet = await actualite(2, { contenu: '', annonce: '2026-11-02T09:00:00.000Z' });
    await t.database.client.execute(`update news_item set title = 'Claude Duet is out of research preview' where id = 2`);
    const transport = faux({ [recente]: { body: ARTICLE }, [duet]: { body: ARTICLE } });
    expect((await lancer(transport, 1)).map((x) => x.newsItemId)).toEqual([2]);
    expect(transport.appels).toEqual([duet]);
  });

  it('une page qui ne livre rien sans son script n’est pas redemandée avant 7 jours ; un autre refus l’est après 24 heures', async () => {
    const vide = await actualite(1, { contenu: '' });
    const refusee = await actualite(2, { contenu: '' });
    const ilYa3Jours = '2026-11-02T12:00:00.000Z';
    for (const [id, url, genre, message] of [['a', vide, 'page_trop_courte', '2 mots : la page ne livre presque rien sans son script'], ['b', refusee, 'status', 'Réponse HTTP 403']] as const) {
      await t.database.client.execute({
        sql: `insert into run (id, kind, source_id, mode, worker_id, status, started_at, finished_at, error_kind, error_message) values (?, 'approfondir', ?, 'live', 'approfondir', 'failed', ?, ?, ?, ?)`,
        args: [id, SOURCE, ilYa3Jours, ilYa3Jours, genre, `${url} — ${message}`],
      });
    }
    const transport = faux({ [vide]: { body: ARTICLE }, [refusee]: { body: ARTICLE } });
    expect((await lancer(transport)).map((x) => x.newsItemId)).toEqual([2]);
    expect(transport.appels).toEqual([refusee]);
  });
});

describe('collecte après la capture d’une page', () => {
  const url = 'https://www.intc.com/news/accelerator';
  const flux = (texte: string) => `<?xml version="1.0"?><rss version="2.0"><channel><title>t</title><item><title>Intel ships a new AI accelerator</title><link>${url}</link><pubDate>Wed, 04 Nov 2026 10:00:00 +0000</pubDate><description>${texte}</description></item></channel></rss>`;
  const source: FeedSource = { id: SOURCE, kind: 'feed', name: 'Intel', config: { url: 'https://www.intc.com/feed', maxItems: 20, linkHosts: ['www.intc.com'] }, allowedHosts: ['www.intc.com'], fetchIntervalMinutes: 60 };
  const collecte = async (texte: string) =>
    (await runCollect({ database: t.database, fetcher: routeFetcher({ 'https://www.intc.com/feed': flux(texte) }), mode: 'live', workerId: 'w', leaseMs: 60_000, maxAttempts: 3, retryBackoffMs: 60_000, definitions: [source] })).runs[0];
  const captures = async () => Number((await t.database.client.execute('select count(*) as n from document_snapshot')).rows[0]!.n);

  it('le flux inchangé ne remplace pas la page capturée, et la page n’est pas redemandée', async () => {
    expect(await collecte('Accroche.')).toMatchObject({ status: 'succeeded', newDocuments: 1 });
    const transport = faux({ [url]: { body: ARTICLE } });
    expect(await lancer(transport)).toMatchObject([{ url, statut: 'capturee' }]);
    // Sans ce contrôle, la collecte voyait « modifié », réenregistrait l'accroche, et la page était relue à chaque passage.
    expect(await collecte('Accroche.')).toMatchObject({ unchangedDocuments: 1, changedDocuments: 0 });
    expect(await captures()).toBe(2);
    expect(await lancer(transport)).toEqual([]);
    expect(transport.appels).toEqual([url]);
  });

  it('un flux réellement modifié donne toujours une nouvelle capture', async () => {
    await collecte('Accroche.');
    await lancer(faux({ [url]: { body: ARTICLE } }));
    expect(await collecte('Accroche corrigée par Intel.')).toMatchObject({ unchangedDocuments: 0, changedDocuments: 1 });
    expect(await captures()).toBe(3);
    // La même accroche corrigée, revue ensuite, ne crée plus rien.
    expect(await collecte('Accroche corrigée par Intel.')).toMatchObject({ unchangedDocuments: 1, changedDocuments: 0 });
  });
});

describe('date de publication déclarée par la page (2026-12-07)', () => {
  const dateDe = async (id: number) => (await t.database.client.execute({ sql: 'select announced_at from news_item where id = ?', args: [id] })).rows[0]!.announced_at;

  it('lit la balise de l’article, sinon les données structurées, et rien d’autre', () => {
    expect(datePublieeDe('<meta property="article:published_time" content="2025-11-24T00:00:00.000Z"/><meta property="article:modified_time" content="2026-12-02T03:00:59.133Z"/>', MAINTENANT)).toBe('2025-11-24T00:00:00.000Z');
    expect(datePublieeDe('<script type="application/ld+json">{"dateModified":"2026-09-20T00:00:00Z","datePublished":"2026-09-18T00:00:00Z"}</script>', MAINTENANT)).toBe('2026-09-18T00:00:00.000Z');
    expect(datePublieeDe('<p>Published on November 24, 2025</p><meta property="article:modified_time" content="2026-11-02T00:00:00Z">', MAINTENANT)).toBeNull();
  });

  it('ignore une date illisible, future ou d’avant 2000', () => {
    for (const d of ['bientôt', '2027-01-01T00:00:00Z', '1999-12-31T00:00:00Z']) expect(datePublieeDe(`<meta property="article:published_time" content="${d}">`, MAINTENANT)).toBeNull();
  });

  it('une actualité sans date d’annonce prend celle de sa page ; une date déjà connue n’est pas remplacée', async () => {
    const tete = '<head><meta property="article:published_time" content="2025-11-24T00:00:00.000Z"/></head>';
    const [a, b] = [await actualite(1, { contenu: '' }), await actualite(2, { contenu: '' })];
    await t.database.client.execute('update news_item set announced_at = null where id = 1');
    await lancer(faux({ [a]: { body: ARTICLE.replace('<head>', tete.slice(0, -7)) }, [b]: { body: ARTICLE.replace('<head>', tete.slice(0, -7)) } }));
    expect(await dateDe(1)).toBe('2025-11-24T00:00:00.000Z');
    expect(await dateDe(2)).toBe('2026-11-04T09:00:00.000Z');
  });

  it('une page qui ne déclare aucune date laisse la date d’annonce inconnue', async () => {
    const a = await actualite(1, { contenu: '' });
    await t.database.client.execute('update news_item set announced_at = null where id = 1');
    expect(await lancer(faux({ [a]: { body: ARTICLE } }))).toMatchObject([{ statut: 'capturee' }]);
    expect(await dateDe(1)).toBeNull();
  });
});

// 2026-12-07 : openai.com/index/x répond 308 vers /index/x/ ; les annonces officielles (Dots dans ChatGPT) n'étaient jamais lues.
describe('approfondir : redirection vers la barre finale', () => {
  const redirige = (de: string, vers: string, pages: Record<string, string>): Transport & { appels: string[] } => {
    const appels: string[] = [];
    const tr: Transport = async (req) => {
      const u = req.url.toString();
      appels.push(u);
      if (u === de) return { status: 308, headers: { location: vers }, body: Buffer.from('') };
      const p = pages[u];
      return p ? { status: 200, headers: { 'content-type': 'text/html' }, body: Buffer.from(p) } : { status: 404, headers: {}, body: Buffer.from('') };
    };
    return Object.assign(tr, { appels });
  };

  it('reprend une seule fois l’adresse avec la barre finale, sur le même hôte', async () => {
    const url = await actualite(1, { contenu: '' });
    const transport = redirige(url, '/news/1/', { [`${url}/`]: ARTICLE });
    expect(await lancer(transport)).toMatchObject([{ newsItemId: 1, statut: 'capturee' }]);
    expect(transport.appels).toEqual([url, `${url}/`]);
  });

  it('refuse toute autre redirection', async () => {
    const url = await actualite(1, { contenu: '' });
    const transport = redirige(url, '/autre-page', { 'https://www.intc.com/autre-page': ARTICLE });
    expect(await lancer(transport)).toMatchObject([{ newsItemId: 1, statut: 'refusee' }]);
    expect(transport.appels).toEqual([url]);
  });

  it('barreFinale : même origine, même requête, seule la barre finale ajoutée', () => {
    const u = 'https://openai.com/index/bringing-dots-to-more-people-in-chatgpt';
    expect(barreFinale(u, '/index/bringing-dots-to-more-people-in-chatgpt/')).toBe(`${u}/`);
    expect(barreFinale(u, `${u}/`)).toBe(`${u}/`);
    expect(barreFinale(u, 'https://evil.example/index/bringing-dots-to-more-people-in-chatgpt/')).toBeNull();
    expect(barreFinale(u, 'http://openai.com/index/bringing-dots-to-more-people-in-chatgpt/')).toBeNull();
    expect(barreFinale(u, '/index/autre/')).toBeNull();
    expect(barreFinale(u, '/index/bringing-dots-to-more-people-in-chatgpt/?x=1')).toBeNull();
    expect(barreFinale(`${u}/`, `${u}//`)).toBeNull();
    expect(barreFinale(u, undefined)).toBeNull();
  });
});
