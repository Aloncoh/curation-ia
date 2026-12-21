// Posts « collection » (2026-12-21) : découvertes publiées regroupées par thème, liens revérifiés, publication en attente
// et planifiée comme une sélection. Aucun réseau : transport et résolution injectés ; base temporaire migrée.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { synchroniserComptes } from '../src/analysis/publication.ts';
import type { Resolver, Transport } from '../src/collect/safe-fetch.ts';
import { accrocheDe, creerCollections, decouvertesPubliees, liensDejaCollectionnes } from '../src/ressources/collections-posts.ts';
import { selectionsDeLaMaquette } from '../src/maquette/selections.ts';
import { createTestDb, type TestDb } from './helpers/db.ts';

const MAINTENANT = new Date('2026-12-21T10:00:00.000Z');
const horloge = () => MAINTENANT;
const PUBLIQUE: Resolver = async () => [{ address: '140.82.112.6', family: 4 }];

/** Transport de test : 200 pour les URL connues, 404 sinon ; garde les URL appelées. */
function faux(ok: string[]): Transport & { appels: string[] } {
  const appels: string[] = [];
  const t: Transport = async (req) => {
    appels.push(req.url.toString());
    return ok.includes(req.url.toString()) ? { status: 200, headers: {}, body: Buffer.from('<html></html>') } : { status: 404, headers: {}, body: Buffer.from('Not Found') };
  };
  return Object.assign(t, { appels });
}

let t: TestDb;
let n = 0;

/** Découverte publiée : source, document du dépôt, capture, actualité, post publié et révision citée. */
async function decouverte(depot: string, nom: string, accroche: string, publieLe = '2026-12-18T08:00:00.000Z'): Promise<number> {
  const c = t.database.client;
  n++;
  const source = `github-ressource:${depot}`;
  await c.execute({ sql: `insert into source (id, kind, name, config, allowed_hosts, created_at) values (?, 'github_repo', ?, '{}', '["api.github.com"]', ?)`, args: [source, depot, publieLe] });
  const d = await c.execute({ sql: `insert into source_document (source_id, external_id, url, normalized_url, title, first_collected_at, last_seen_at) values (?, 'depot', ?, ?, ?, ?, ?) returning id`, args: [source, `https://api.github.com/repos/${depot}`, `https://api.github.com/repos/${depot}`, depot, publieLe, publieLe] });
  const documentId = Number(d.rows[0]!.id);
  const s = await c.execute({ sql: `insert into document_snapshot (document_id, seq, content_hash, title, content, content_format, captured_at) values (?, 1, ?, ?, ?, 'json', ?) returning id`, args: [documentId, `h${n}`, depot, JSON.stringify({ description: accroche }), publieLe] });
  const snapshotId = Number(s.rows[0]!.id);
  const ni = await c.execute({ sql: `insert into news_item (kind, title, first_seen_at, status) values ('decouverte', ?, ?, 'collected') returning id`, args: [nom, publieLe] });
  const newsItemId = Number(ni.rows[0]!.id);
  await c.execute({ sql: `insert into news_item_document (news_item_id, document_id, role) values (?, ?, 'primary')`, args: [newsItemId, documentId] });
  const p = await c.execute({ sql: `insert into post (account_id, news_item_id, evidence_level, status, created_at, published_at) values ('repo', ?, 'documentary_analysis', 'publie', ?, ?) returning id`, args: [newsItemId, publieLe, publieLe] });
  const postId = Number(p.rows[0]!.id);
  const contenu = { accroche: { texte: accroche, passages: [accroche] }, mots_cles: { nom, categorie: 'MCP et skills' }, captures: [{ document: 'depot', snapshot_id: snapshotId, capture_le: publieLe }] };
  const run = `run-${n}`;
  await c.execute({ sql: `insert into llm_run (id, started_at, finished_at, status, max_items, cap_run_micro_usd, cap_total_micro_usd, reason) values (?, ?, ?, 'terminee', 0, 0, 0, 'test')`, args: [run, publieLe, publieLe] });
  const dr = await c.execute({ sql: `insert into post_draft (news_item_id, run_id, status, snapshot_id, model, prompt_version, content, created_at) values (?, ?, 'controle_automatique', ?, 'test', 'test', ?, ?) returning id`, args: [newsItemId, run, snapshotId, JSON.stringify(contenu), publieLe] });
  await c.execute({ sql: `insert into post_revision (post_id, seq, draft_id, content, created_at) values (?, 1, ?, ?, ?)`, args: [postId, Number(dr.rows[0]!.id), JSON.stringify(contenu), publieLe] });
  return postId;
}

beforeEach(async () => {
  t = await createTestDb();
  n = 0;
  await synchroniserComptes(t.database.client, MAINTENANT.toISOString());
  await decouverte('studio-a/motion-kit', 'motion-kit', 'Motion kit to animate interfaces with ready-made design presets');
  await decouverte('studio-b/figma-bridge', 'figma-bridge', 'Figma bridge that turns design files into components');
  await decouverte('studio-c/video-cuts', 'video-cuts', 'Cuts video clips and exports image sequences for design reviews');
  await decouverte('studio-d/brand-slides', 'brand-slides', 'Builds brand slides from a design system');
});
afterEach(() => t.cleanup());

describe('collections publiées', () => {
  it('lit les découvertes publiées avec leur accroche citée et leur capture du dépôt', async () => {
    const d = await decouvertesPubliees(t.database.client, '2026-11-21T00:00:00.000Z');
    expect(d).toHaveLength(4);
    expect(d[0]).toMatchObject({ depot: expect.stringMatching(/^studio-/), accroche: { passages: [expect.any(String)] }, capture: { document: 'depot' } });
  });

  it('crée une collection en attente et planifiée, liens vérifiés, élément au lien cassé écarté', async () => {
    const transport = faux(['https://github.com/studio-a/motion-kit', 'https://github.com/studio-b/figma-bridge', 'https://github.com/studio-d/brand-slides']);
    const [b] = await creerCollections({ database: t.database, userAgent: 'curation-ai-tests', horloge, transport, resolve: PUBLIQUE });
    expect(b).toMatchObject({ elements: 3, motif: null, titre: '3 skills pour le design et la vidéo', ecartes: [{ depot: 'studio-c/video-cuts', motif: expect.stringMatching(/^lien_/) }] });
    expect(transport.appels).toHaveLength(4);
    const post = await t.database.client.execute({ sql: 'select status, account_id from post where id = ?', args: [b!.postId] });
    expect(post.rows[0]).toMatchObject({ status: 'en_attente', account_id: 'repo' });
    expect(b!.placement?.etat).toBe('prevue');

    // Affichée par le même chemin qu'une sélection : nom cliquable vers le dépôt, explication = accroche citée du post.
    const { selections } = await selectionsDeLaMaquette(t.database.client, MAINTENANT.toISOString(), [b!.postId!]);
    expect(selections).toHaveLength(1);
    expect(selections[0]!.accroche.texte).toBe('Les 3 skills à garder sous la main pour le design et la vidéo. Chaque lien mène au dépôt officiel.');
    expect(selections[0]!.ressources.map((r) => r.url)).toEqual(expect.arrayContaining(['https://github.com/studio-a/motion-kit']));
    expect(selections[0]!.ressources.every((r) => r.explication.passages.length > 0)).toBe(true);
  });

  it("n'utilise une découverte que dans une seule collection", async () => {
    const tous = faux(['https://github.com/studio-a/motion-kit', 'https://github.com/studio-b/figma-bridge', 'https://github.com/studio-c/video-cuts', 'https://github.com/studio-d/brand-slides']);
    await creerCollections({ database: t.database, userAgent: 'curation-ai-tests', horloge, transport: tous, resolve: PUBLIQUE });
    expect((await liensDejaCollectionnes(t.database.client)).size).toBe(4);
    const second = await creerCollections({ database: t.database, userAgent: 'curation-ai-tests', horloge, transport: tous, resolve: PUBLIQUE });
    expect(second).toEqual([]);
  });

  it("n'écrit rien sous trois éléments retenus", async () => {
    const [b] = await creerCollections({ database: t.database, userAgent: 'curation-ai-tests', horloge, transport: faux(['https://github.com/studio-a/motion-kit']), resolve: PUBLIQUE });
    expect(b).toMatchObject({ motif: 'elements_insuffisants', postId: null });
    const r = await t.database.client.execute(`select count(*) as n from news_item where kind = 'selection'`);
    expect(Number(r.rows[0]!.n)).toBe(0);
  });

  it("l'accroche reprend le nombre réel et le thème", () => {
    expect(accrocheDe({ titre: '7 skills pour la cybersécurité' }, 7)).toBe('Les 7 skills à garder sous la main pour la cybersécurité. Chaque lien mène au dépôt officiel.');
  });
});
