// Posts « collection » (demande de l'utilisateur du 2026-12-21 : « voici les N skills pour … », un peu accrocheur).
// Une collection regroupe par thème des découvertes DÉJÀ PUBLIÉES (donc passées par la grille et les contrôles) et devient
// une publication au format « sélection » : même affichage, même planification, même plafond quotidien. Aucun appel au
// modèle : le titre est calculé (nombre réel d'éléments + thème), l'explication de chaque élément est l'accroche déjà
// vérifiée de son post (passages cités dans la capture du dépôt). Chaque lien est revérifié avant l'écriture.
// Une découverte n'entre que dans une seule collection : une nouvelle collection attend trois nouvelles découvertes du thème.
import { randomUUID } from 'node:crypto';
import type { Client, Transaction } from '@libsql/client';
import type { Resolver, Transport } from '../collect/safe-fetch.ts';
import { CATEGORIES } from '../analysis/schemas.ts';
import { NIVEAU_PREUVE_V1, synchroniserComptes } from '../analysis/publication.ts';
import type { Database } from '../db/client.ts';
import { withBusyRetry } from '../db/retry.ts';
import { indexer } from '../recherche/index.ts';
import { prioriteEditoriale } from '../selection/consignes.ts';
import { assemblerCollections, elementDePost, type Collection } from './collections.ts';
import { SOURCE_PREFIXE } from './liste.ts';
import { enregistrerMotsCles } from './mots-cles.ts';
import { ecrirePlacement, jourParis, lireReglagesPlanning, occupationParJour, placer, rangDe, renumeroter, type APlacer, type Placement } from './planification.ts';
import { MENTION_IA } from './schemas.ts';
import { verifierLienSite } from './selection/chaine.ts';
import { LONGUEUR_MAX_EXPLICATION, type BrouillonSelection, type LienVerifie } from './selection/schemas.ts';
import { motsClesSelection } from './selection/visuel.ts';

export const PREFIXE_COLLECTION = 'collection-';
export const PROMPT_COLLECTION = 'collection-c1';
export const MODELE_COLLECTION = 'aucun appel au modèle';
export const RAISON_COLLECTION = 'collection assemblée par le code, aucun appel au modèle';
export const COMPTE_COLLECTION = 'repo';
/** Fenêtre des découvertes publiées prises en compte. */
export const JOURS_COLLECTION = 30;
const MIN_ELEMENTS = 3;

type Cite = { texte: string; passages: string[] };

/** Découverte publiée, telle qu'une collection la reprend. */
export interface DecouvertePubliee {
  postId: number;
  depot: string;
  nom: string;
  publieLe: string;
  accroche: Cite;
  categorie: string | null;
  capture: { document: string; snapshot_id: number; capture_le: string } | null;
}

/** Accroche calculée, accrocheuse mais exacte : le nombre est celui des éléments listés, le thème celui du classement. */
export function accrocheDe(c: Pick<Collection, 'titre'>, n: number): string {
  const quoi = c.titre.replace(/^\d+\s+/, '').replace(/\s+pour\s+.*$/, '');
  const theme = c.titre.replace(/^.*?\s+pour\s+/, '');
  return `Les ${n} ${quoi} à garder sous la main pour ${theme}. Chaque lien mène au dépôt officiel.`;
}

/** Découvertes publiées depuis `depuis`, avec leur accroche vérifiée et leur capture du dépôt. */
export async function decouvertesPubliees(client: Client | Transaction, depuis: string): Promise<DecouvertePubliee[]> {
  const r = await client.execute({
    sql: `select p.id, p.published_at, d.source_id, n.title, rv.content
          from post p join news_item n on n.id = p.news_item_id and n.kind = 'decouverte'
          join news_item_document nd on nd.news_item_id = n.id and nd.role = 'primary'
          join source_document d on d.id = nd.document_id
          join post_revision rv on rv.post_id = p.id and rv.seq = (select max(seq) from post_revision x where x.post_id = p.id)
          where p.status = 'publie' and d.source_id like ? and p.published_at >= ?
          order by p.published_at desc, p.id desc`,
    args: [`${SOURCE_PREFIXE}%`, depuis],
  });
  return r.rows.map((row) => {
    const c = JSON.parse(String(row.content)) as Record<string, any>;
    const captures = (Array.isArray(c.captures) ? c.captures : []) as NonNullable<DecouvertePubliee['capture']>[];
    const accroche = c.accroche && typeof c.accroche.texte === 'string'
      ? { texte: String(c.accroche.texte), passages: Array.isArray(c.accroche.passages) ? c.accroche.passages.map(String) : [] }
      : { texte: '', passages: [] };
    return {
      postId: Number(row.id),
      depot: String(row.source_id).slice(SOURCE_PREFIXE.length),
      nom: typeof c.mots_cles?.nom === 'string' ? c.mots_cles.nom : String(row.title),
      publieLe: String(row.published_at),
      accroche,
      categorie: typeof c.mots_cles?.categorie === 'string' ? c.mots_cles.categorie : null,
      capture: captures.find((x) => x?.document === 'depot') ?? captures[0] ?? null,
    };
  });
}

/** Liens déjà présents dans une collection (en minuscules) : une découverte n'entre que dans une seule collection. */
export async function liensDejaCollectionnes(client: Client | Transaction): Promise<Set<string>> {
  const r = await client.execute({
    sql: `select rv.content from post p join news_item n on n.id = p.news_item_id and n.kind = 'selection'
          join post_revision rv on rv.post_id = p.id where json_extract(rv.content, '$.slug') like ?`,
    args: [`${PREFIXE_COLLECTION}%`],
  });
  const liens = new Set<string>();
  for (const row of r.rows) {
    const c = JSON.parse(String(row.content)) as { ressources?: { url?: unknown }[] };
    for (const x of c.ressources ?? []) if (typeof x.url === 'string') liens.add(x.url.toLowerCase());
  }
  return liens;
}

export interface BilanCollection {
  slug: string;
  titre: string;
  elements: number;
  ecartes: { depot: string; motif: string }[];
  postId: number | null;
  placement: Placement | null;
  /** Raison de ne pas l'avoir créée ; null si créée (ou proposée en essai). */
  motif: string | null;
}

export interface OptionsCollections {
  database: Database;
  userAgent: string;
  /** Collections créées au plus par passage (une par défaut : une publication du plafond quotidien). */
  max?: number;
  jours?: number;
  /** Sans écriture ni requête réseau : propose seulement. */
  essai?: boolean;
  transport?: Transport;
  resolve?: Resolver;
  horloge?: () => Date;
}

const nomCourt = (nom: string, depot: string) => (nom.trim().length > 0 && nom.trim().length <= 40 ? nom.trim() : (depot.split('/')[1] ?? depot).slice(0, 40));

/** Catégorie de la collection : la plus fréquente parmi ses éléments, « MCP et skills » à défaut. */
function categorieDominante(elements: DecouvertePubliee[]): (typeof CATEGORIES)[number] {
  const compte = new Map<string, number>();
  for (const e of elements) if (e.categorie && (CATEGORIES as readonly string[]).includes(e.categorie)) compte.set(e.categorie, (compte.get(e.categorie) ?? 0) + 1);
  const [meilleure] = [...compte].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return (meilleure?.[0] ?? 'MCP et skills') as (typeof CATEGORIES)[number];
}

async function transaction<T>(client: Client, f: (tx: Transaction) => Promise<T>): Promise<T> {
  return withBusyRetry(client, async () => {
    const tx = await client.transaction('write');
    try {
      const r = await f(tx);
      await tx.commit();
      return r;
    } finally {
      tx.close();
    }
  });
}

/**
 * Crée jusqu'à `max` collections à partir des découvertes publiées : liens revérifiés, publication en attente, placée dans
 * le planning comme une sélection. Rien n'est publié ici : la publication suit le planning, comme pour toute ressource.
 */
export async function creerCollections(o: OptionsCollections): Promise<BilanCollection[]> {
  const { client, db } = o.database;
  const maintenant = (o.horloge ?? (() => new Date()))();
  const now = maintenant.toISOString();
  const depuis = new Date(maintenant.getTime() - (o.jours ?? JOURS_COLLECTION) * 86_400_000).toISOString();
  const publiees = await decouvertesPubliees(client, depuis);
  const parLien = new Map(publiees.map((p) => [`https://github.com/${p.depot}`.toLowerCase(), p]));
  const propositions = assemblerCollections(
    publiees.map((p) => elementDePost({ id: p.postId, titre: p.nom, depot: p.depot, publieLe: p.publieLe, description: p.accroche.texte })),
    { depuis, dejaCollectionnes: await liensDejaCollectionnes(client) },
  );
  const bilans: BilanCollection[] = [];
  const max = o.max ?? 1;
  for (const c of propositions) {
    if (bilans.filter((b) => b.motif === null).length >= max) break;
    const slug = `${PREFIXE_COLLECTION}${c.categorie}-${jourParis(maintenant)}`;
    const bilan: BilanCollection = { slug, titre: c.titre, elements: 0, ecartes: [], postId: null, placement: null, motif: null };
    bilans.push(bilan);
    const retenus: { d: DecouvertePubliee; lien: LienVerifie }[] = [];
    for (const e of c.elements) {
      const d = parLien.get(e.lien.toLowerCase());
      if (!d) continue;
      if (d.accroche.texte.length === 0 || d.accroche.passages.length === 0) { bilan.ecartes.push({ depot: d.depot, motif: 'accroche_non_citee' }); continue; }
      if (d.accroche.texte.length > LONGUEUR_MAX_EXPLICATION) { bilan.ecartes.push({ depot: d.depot, motif: 'accroche_trop_longue' }); continue; }
      if (!d.capture) { bilan.ecartes.push({ depot: d.depot, motif: 'capture_absente' }); continue; }
      const url = `https://github.com/${d.depot}`;
      const lien: LienVerifie = o.essai
        ? { url, hote: 'github.com', resultat: 'verifie', motif: 'essai_sans_requete', statut_http: null, snapshot_id: null, verifie_le: now }
        : await verifierLienSite(url, { slug: d.depot, nom: d.nom, url, hote: 'github.com', verifiee_a_la_main: null }, null, { userAgent: o.userAgent, maintenant, ...(o.transport ? { transport: o.transport } : {}), ...(o.resolve ? { resolve: o.resolve } : {}) });
      if (lien.resultat !== 'verifie') { bilan.ecartes.push({ depot: d.depot, motif: `lien_${lien.motif}` }); continue; }
      retenus.push({ d, lien });
    }
    bilan.elements = retenus.length;
    if (retenus.length < MIN_ELEMENTS) { bilan.motif = 'elements_insuffisants'; continue; }
    // « skills » quand chaque élément retenu est classé « MCP et skills » par son post ; sinon le titre du thème.
    const skills = retenus.filter((x) => x.d.categorie === 'MCP et skills').length;
    const quoi = skills === retenus.length ? 'skills' : skills === 0 ? 'dépôts' : 'skills et dépôts';
    const titre = c.titre.replace(/^\d+\s+(?:skills et dépôts|skills|dépôts)/, `${retenus.length} ${quoi}`);
    bilan.titre = titre;
    if (o.essai) continue;

    const categorie = categorieDominante(retenus.map((x) => x.d));
    const brouillon: BrouillonSelection = {
      format: 'selection',
      slug,
      consignes: PROMPT_COLLECTION,
      accroche: { texte: accrocheDe({ titre }, retenus.length), passages: [] },
      ressources: retenus.map(({ d, lien }) => ({
        site: d.depot,
        nom: nomCourt(d.nom, d.depot),
        url: lien.url,
        libelle_lien: nomCourt(d.nom, d.depot),
        explication: d.accroche,
        categorie: c.categorie,
        usages: [{ texte: c.categorie, passages: [] }],
        termes_proches: [],
      })),
      mots_cles: { nom: titre, categorie, termes_proches: [] },
    };
    const captures = retenus.map(({ d }) => ({ document: `${d.depot}:${d.capture!.document}`, snapshot_id: d.capture!.snapshot_id, capture_le: d.capture!.capture_le }));
    const contenu = {
      ...brouillon,
      nature: 'selection',
      compte: COMPTE_COLLECTION,
      origine: 'agent_site',
      niveau_preuve: NIVEAU_PREUVE_V1,
      mention: MENTION_IA,
      categories: [categorie],
      statut_sortie: 'ressource_existante',
      decouverte_via: `Collection assemblée par le code à partir de ${retenus.length} découvertes déjà publiées (posts n° ${retenus.map((x) => x.d.postId).join(', ')}) ; liens vérifiés le ${now.slice(0, 10)}`,
      captures,
      exclus: bilan.ecartes.map((x) => ({ site: x.depot, nom: x.depot, url: `https://github.com/${x.depot}`, motif: x.motif })),
      liens: retenus.map((x) => x.lien),
    };
    const planning = await lireReglagesPlanning(db);
    await synchroniserComptes(client, now);
    const r = await transaction(client, async (tx) => {
      const runId = randomUUID();
      await tx.execute({ sql: `insert into llm_run (id, started_at, finished_at, status, lease_expires_at, max_items, cap_run_micro_usd, cap_total_micro_usd, reason) values (?, ?, ?, 'terminee', null, 0, 0, 0, ?)`, args: [runId, now, now, RAISON_COLLECTION] });
      const ni = await tx.execute({ sql: `insert into news_item (kind, title, announced_at, first_seen_at, status, created_by_run_id) values ('selection', ?, null, ?, 'collected', null) returning id`, args: [titre, now] });
      const newsItemId = Number(ni.rows[0]!.id);
      const snapshots = captures.map((x) => x.snapshot_id);
      const docs = await tx.execute({ sql: `select id, document_id from document_snapshot where id in (${snapshots.map(() => '?').join(', ')})`, args: snapshots });
      const docDe = new Map(docs.rows.map((row) => [Number(row.id), Number(row.document_id)]));
      for (const s of snapshots) if (docDe.has(s)) await tx.execute({ sql: `insert into news_item_document (news_item_id, document_id, role) values (?, ?, 'supporting') on conflict do nothing`, args: [newsItemId, docDe.get(s)!] });
      const draft = await tx.execute({
        sql: `insert into post_draft (news_item_id, run_id, status, account, rejection_reason, information_type, snapshot_id, model, prompt_version, content, checks, origine, created_at)
              values (?, ?, 'controle_automatique', ?, null, 'selection', ?, ?, ?, ?, '[]', 'agent_site', ?) returning id`,
        args: [newsItemId, runId, COMPTE_COLLECTION, snapshots[0]!, MODELE_COLLECTION, PROMPT_COLLECTION, JSON.stringify(contenu), now],
      });
      const p = await tx.execute({ sql: `insert into post (account_id, news_item_id, evidence_level, status, created_at) values (?, ?, ?, 'en_attente', ?) returning id`, args: [COMPTE_COLLECTION, newsItemId, NIVEAU_PREUVE_V1, now] });
      const postId = Number(p.rows[0]!.id);
      const rv = await tx.execute({ sql: 'insert into post_revision (post_id, seq, draft_id, content, created_at) values (?, 1, ?, ?, ?) returning id', args: [postId, Number(draft.rows[0]!.id), JSON.stringify(contenu), now] });
      const revisionId = Number(rv.rows[0]!.id);
      for (const s of snapshots) if (docDe.has(s)) await tx.execute({ sql: 'insert into post_source (revision_id, document_id, snapshot_id) values (?, ?, ?) on conflict do nothing', args: [revisionId, docDe.get(s)!, s] });
      await enregistrerMotsCles(tx, postId, revisionId, motsClesSelection(brouillon), now);
      const a: APlacer = { postId, priorite: prioriteEditoriale('ressource', [categorie]), statutSortie: 'ressource_existante', ordre: Number.MAX_SAFE_INTEGER };
      let placement = placer([a], await occupationParJour(tx, new Set([postId])), jourParis(maintenant), planning)[0]!;
      await ecrirePlacement(tx, placement, a, now);
      await renumeroter(tx, [placement.jour]);
      if (placement.etat === 'prevue') placement = { ...placement, rang: await rangDe(tx, postId) };
      await indexer(tx, postId, revisionId);
      return { postId, placement };
    });
    bilan.postId = r.postId;
    bilan.placement = r.placement;
  }
  return bilans;
}
