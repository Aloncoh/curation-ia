// Approfondir (2026-11-03) : un flux qui ne donne qu'une phrase (GPT-6.1 Terra, Gemini 4 Carbon) ne suffit pas à citer
// une nouveauté. Pour une actualité « à approfondir » ou écartée faute de source, on capture la page officielle de
// l'article, sur un hôte autorisé de sa source, avec les mêmes protections que la collecte (liste blanche, IP validée,
// aucune redirection, délai et taille plafonnés). Chaque refus est tracé dans `run`. La nouvelle capture relance la
// qualification par `npm run brouillons` ; aucun appel au modèle ici.
import { randomUUID } from 'node:crypto';
import type { Database } from '../db/client.ts';
import { extrairePage, MOTS_MIN_PAGE } from '../ressources/selection/html.ts';
import { AGE_MAX_JOURS } from '../selection/consignes.ts';
import { noter } from '../selection/importance.ts';
import { attributionDe, SOURCES } from '../sources.ts';
import { lireArticleExterne } from './article-externe.ts';
import { datePublieeDe } from './date-page.ts';
import { contentHash } from './normalize.ts';
import { safeGet, SafeFetchError, type Resolver, type Transport } from './safe-fetch.ts';

/** En dessous, la capture du flux n'est qu'une accroche : la page de l'article vaut d'être lue. */
export const TEXTE_MIN_CAPTURE = 400;

export interface ResultatApprofondir {
  newsItemId: number;
  url: string;
  statut: 'capturee' | 'refusee' | 'trop_courte';
  motif: string | null;
  mots: number;
}

/** Pages capturées au plus par passage : la chaîne repasse toutes les heures, inutile de solliciter un site d'un coup. */
export const MAX_PAGES_PAR_PASSAGE = 30;
/** Une page refusée (403, délai…) n'est pas redemandée avant ce délai. */
export const REESSAI_APRES_HEURES = 24;
/**
 * Une page qui ne livre rien sans son script (Kling, DeepSeek : 10 des 30 places du cycle du 2026-12-13, chaque jour)
 * ne change pas d'un jour à l'autre : elle n'est redemandée qu'après ce délai.
 */
export const REESSAI_PAGE_VIDE_JOURS = 7;

/**
 * Ordre des pages à lire (2026-12-14). Jusque-là : les actualités déjà jugées, puis les plus récentes. Avec 2 à 3 cycles
 * par jour et 30 pages par passage, l'annonce officielle « Claude Duet is out of research preview » (flux réduit à des
 * titres, capture vide) n'a jamais eu sa page lue : sans texte, la rédaction la sautait alors que le tri par importance la
 * classait 7e. Les pages sont désormais lues dans l'ordre de la même note (selection/importance.ts) ; à note égale,
 * l'ordre d'avant est gardé.
 */
export function ordonnerPages<T extends { title: unknown; source_id: unknown; first_seen_at: unknown }>(lignes: readonly T[], maintenant: number): T[] {
  const definitions = new Map(SOURCES.map((x) => [x.id, x] as const));
  const note = (row: T) => {
    const def = definitions.get(String(row.source_id));
    return noter({
      id: 0, titre: String(row.title), sourceId: row.source_id === null ? null : String(row.source_id),
      officielle: def ? attributionDe(def) === null : false,
      plan: def?.kind === 'feed' && def.config.plan !== undefined,
      signale: def?.kind === 'feed' && def.config.lettre !== undefined,
      reference: def?.kind === 'openrouter_models',
      enRetard: maintenant - Date.parse(String(row.first_seen_at)) > 86_400_000,
    }, { sources: 1 }).score;
  };
  return lignes.map((row, i) => ({ row, i, score: note(row) })).sort((a, b) => b.score - a.score || a.i - b.i).map((x) => x.row);
}

/**
 * Adresse canonique quand une redirection ne fait qu'ajouter la barre finale sur le même hôte (openai.com/index/x →
 * /index/x/, HTTP 308 relevé le 2026-12-07 : les annonces officielles d'OpenAI n'étaient jamais lues). Seule reprise
 * permise, une fois, et revalidée par safeGet (liste blanche, IP) ; toute autre redirection reste refusée.
 */
export function barreFinale(url: string, location: string | undefined): string | null {
  if (!location) return null;
  let depart: URL;
  let cible: URL;
  try {
    depart = new URL(url);
    cible = new URL(location, url);
  } catch {
    return null;
  }
  if (cible.origin !== depart.origin || cible.search !== depart.search || depart.pathname.endsWith('/')) return null;
  return cible.pathname === `${depart.pathname}/` ? cible.toString() : null;
}

export async function approfondir(
  database: Database,
  o: { now: () => string; timeoutMs: number; maxBytes: number; userAgent: string; ageMaxJours?: number; max?: number; ids?: number[]; deps?: { resolve?: Resolver; transport?: Transport } },
): Promise<ResultatApprofondir[]> {
  const { client } = database;
  const maintenant = Date.parse(o.now());
  const depuis = new Date(maintenant - (o.ageMaxJours ?? AGE_MAX_JOURS) * 86_400_000).toISOString();
  const reessai = new Date(maintenant - REESSAI_APRES_HEURES * 3_600_000).toISOString();
  const reessaiPageVide = new Date(maintenant - REESSAI_PAGE_VIDE_JOURS * 86_400_000).toISOString();
  // Deux cas (demande de l'utilisateur du 2026-11-05, « capture les pages ») : une actualité déjà jugée « à approfondir »,
  // et, avant toute analyse, une actualité récente dont le flux ne donne qu'un titre ou une accroche (Intel, AMD, Hugging
  // Face, Higgsfield, Notion, résumés de TechCrunch ou d'Apple) : sans page, elle ne serait jamais analysée.
  // Pages refusées depuis moins de REESSAI_APRES_HEURES : lues une seule fois, puis écartées en mémoire. Écrit dans la
  // requête ci-dessous, ce contrôle relisait toute la table `run` pour chaque actualité (docs/lectures-turso.md, 2026-11-19).
  const refus = await client.execute({
    sql: `select error_message from run where kind = 'approfondir' and status = 'failed'
            and (started_at >= ? or (error_kind = 'page_trop_courte' and started_at >= ?))`,
    args: [reessai, reessaiPageVide],
  });
  const refusees = new Set<string>();
  for (const row of refus.rows) {
    const message = row.error_message === null ? '' : String(row.error_message);
    const fin = message.indexOf(' — ');
    if (fin > 0) refusees.add(message.slice(0, fin));
  }
  // Le brouillon est lu juste après l'actualité : le tri sur l'état et la date précède ainsi la lecture des documents.
  const r = await client.execute({
    sql: `
    select n.id, n.title as titre_actualite, n.first_seen_at, n.announced_at, doc.id as document_id, doc.url, doc.source_id, c.title, c.content, c.seq
    from news_item n
    left join post_draft d on d.news_item_id = n.id
    cross join news_item_document nd on nd.news_item_id = n.id and nd.role = 'primary'
    join source_document doc on doc.id = nd.document_id
    join document_snapshot c on c.document_id = doc.id and c.seq = (select max(seq) from document_snapshot x where x.document_id = doc.id)
    where n.kind in ('annonce', 'version')
      and (d.status = 'a_approfondir' or (d.status = 'ecartee' and d.rejection_reason = 'source_insuffisante')
           or (d.id is null and coalesce(n.announced_at, n.first_seen_at) >= ?))
      and length(c.content) < ${TEXTE_MIN_CAPTURE}
    order by d.id is not null desc, coalesce(n.announced_at, n.first_seen_at) desc, n.id desc`,
    args: [depuis],
  });
  // `ids` (npm run approfondir -- --id N, à la main) : seulement ces actualités, sans la pause qui suit un refus.
  const voulues = o.ids?.length ? new Set(o.ids) : null;
  // Entrée d'une page suivie (page-suivie.ts) : son texte est déjà la capture ; relire l'adresse donnerait la page entière.
  const pagesSuivies = new Set(SOURCES.filter((s) => s.kind === 'feed' && s.config.page).map((s) => s.id));
  const candidates = r.rows
    .filter((row) => !pagesSuivies.has(String(row.source_id)))
    .filter((row) => (voulues ? voulues.has(Number(row.id)) : !refusees.has(String(row.url))));
  const aCapturer = ordonnerPages(candidates.map((row) => ({ row, title: row.titre_actualite, source_id: row.source_id, first_seen_at: row.first_seen_at })), maintenant)
    .map((x) => x.row)
    .slice(0, o.max ?? MAX_PAGES_PAR_PASSAGE);
  const resultats: ResultatApprofondir[] = [];
  for (const row of aCapturer) {
    const newsItemId = Number(row.id);
    const url = String(row.url);
    const source = SOURCES.find((s) => s.id === row.source_id);
    const runId = randomUUID();
    const debut = o.now();
    const tracer = async (statut: 'succeeded' | 'failed', erreur: { kind: string; message: string } | null) =>
      client.execute({
        sql: `insert into run (id, kind, source_id, mode, worker_id, status, started_at, finished_at, error_kind, error_message) values (?, 'approfondir', ?, 'live', 'approfondir', ?, ?, ?, ?, ?)`,
        // L'adresse en tête du message : une page refusée n'est pas redemandée avant REESSAI_APRES_HEURES.
        args: [runId, String(row.source_id), statut, debut, o.now(), erreur?.kind ?? null, erreur ? `${url} — ${erreur.message}` : null],
      });
    if (!source) {
      await tracer('failed', { kind: 'source_inconnue', message: 'source absente du registre' });
      resultats.push({ newsItemId, url, statut: 'refusee', motif: 'source absente du registre', mots: 0 });
      continue;
    }
    let html: string;
    if (source.kind === 'hackernews' || (source.kind === 'feed' && source.config.lettre)) {
      // Article signalé par Hacker News ou par une lettre (lettre.ts) : hôte quelconque, d'où des garde-fous propres (destination, robots.txt,
      // redirections revalidées) ; un échec ne laisse aucun texte, et rien n'est analysé.
      const article = await lireArticleExterne(url, { userAgent: o.userAgent, timeoutMs: o.timeoutMs, maxBytes: o.maxBytes, ...(o.deps ? { deps: o.deps } : {}) });
      if (!article.ok) {
        await tracer('failed', { kind: 'article_externe', message: article.motif.slice(0, 300) });
        resultats.push({ newsItemId, url, statut: 'refusee', motif: article.motif, mots: 0 });
        continue;
      }
      html = article.html;
    } else {
      try {
        const lire = (adresse: string) => safeGet(adresse, { allowedHosts: source.allowedHosts, timeoutMs: o.timeoutMs, maxBytes: o.maxBytes }, { 'user-agent': o.userAgent, accept: 'text/html' }, o.deps);
        let reponse;
        try {
          reponse = await lire(url);
        } catch (e) {
          const suite = e instanceof SafeFetchError && e.kind === 'redirect' ? barreFinale(url, e.location) : null;
          if (!suite) throw e;
          reponse = await lire(suite);
        }
        html = reponse.body.toString('utf8');
      } catch (e) {
        const motif = e instanceof Error ? e.message : String(e);
        await tracer('failed', { kind: e instanceof SafeFetchError ? e.kind : 'erreur', message: motif.slice(0, 300) });
        resultats.push({ newsItemId, url, statut: 'refusee', motif, mots: 0 });
        continue;
      }
    }
    // Une actualité sans date d'annonce (plan de site) prend celle que sa page déclare (date-page.ts) : une ancienne
    // page est alors écartée pour son âge, comme une entrée ancienne d'un flux. Notée même si le texte est trop court.
    const publiee = row.announced_at === null ? datePublieeDe(html, o.now()) : null;
    if (publiee) await client.execute({ sql: 'update news_item set announced_at = ? where id = ? and announced_at is null', args: [publiee, newsItemId] });
    const page = extrairePage(html);
    if (page.mots < MOTS_MIN_PAGE) {
      await tracer('failed', { kind: 'page_trop_courte', message: `${page.mots} mots : la page ne livre presque rien sans son script` });
      resultats.push({ newsItemId, url, statut: 'trop_courte', motif: `${page.mots} mots`, mots: page.mots });
      continue;
    }
    // Le titre du flux reste celui de la capture : le contrôle mot pour mot lit le titre puis le texte de l'article.
    const titre = String(row.title);
    const contenu = page.texte;
    await tracer('succeeded', null);
    await client.batch([
      {
        sql: `insert into document_snapshot (document_id, seq, content_hash, title, content, content_format, captured_at, run_id) values (?, ?, ?, ?, ?, 'text', ?, ?)`,
        args: [Number(row.document_id), Number(row.seq) + 1, contentHash({ title: titre, version: null, content: contenu }), titre, contenu, o.now(), runId],
      },
      // Une actualité écartée faute de source redevient « à approfondir » : la chaîne la requalifie sur la nouvelle capture.
      { sql: `update post_draft set status = 'a_approfondir' where news_item_id = ? and status = 'ecartee' and rejection_reason = 'source_insuffisante'`, args: [newsItemId] },
    ], 'write');
    resultats.push({ newsItemId, url, statut: 'capturee', motif: null, mots: page.mots });
  }
  return resultats;
}
