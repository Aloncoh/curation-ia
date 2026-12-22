// Activité des membres (P9, ADR 0026) : profil, « J'aime », enregistrements, commentaires, signalements, blocages,
// posts de membres et modération. Fonctions pures sur la base : elles reçoivent l'identifiant du membre déjà
// authentifié par le site (apps/web/lib/membres-serveur.ts) et ne font aucune confiance au reste de la requête.
// Règles produit tenues ici :
//  - les compteurs partent de zéro et ne comptent que des actions réelles de membres ;
//  - un texte de membre est une donnée : stocké tel quel, affiché en texte brut, jamais interprété ;
//  - un post de membre est une contribution humaine, jamais une analyse de la plateforme ; « test » veut dire test
//    déclaré par le membre ;
//  - un contenu masqué par la modération ou écrit par un membre bloqué n'est pas rendu au lecteur.
import type { Client, InValue } from '@libsql/client';
import { z } from 'zod';
import { proposRefuses } from './propos.ts';

/** `pris` : nom d'utilisateur déjà choisi par un autre membre, ou réservé. `propos` : injure, haine ou menace (propos.ts). */
export type CodeRefus = 'invalide' | 'introuvable' | 'interdit' | 'trop_vite' | 'pris' | 'propos';

export class ActionRefusee extends Error {
  readonly code: CodeRefus;
  constructor(code: CodeRefus, message: string) {
    super(message);
    this.name = 'ActionRefusee';
    this.code = code;
  }
}

export const LIMITES = { bio: 300, commentaire: 1000, titre: 120, texte: 2000, motif: 300, commentairesParHeure: 30, postsParJour: 5, signalementsParJour: 20, motifVisiteur: 1000, signalementsVisiteurParJour: 5, signalementsVisiteursParJour: 200 } as const;
export const GENRES_DE_POST = ['decouverte', 'projet', 'test'] as const;
export type GenreDePost = (typeof GENRES_DE_POST)[number];

/** Cible d'un « J'aime », d'un enregistrement ou d'un commentaire : publication éditoriale ou post de membre. */
const CIBLE = z.string().regex(/^[pm]:[1-9]\d{0,9}$/);
/** Objet d'un signalement : commentaire ou post de membre (une publication éditoriale se corrige par un autre canal). */
const OBJET = z.string().regex(/^[cm]:[1-9]\d{0,9}$/);
/** Un membre peut aussi signaler un message privé qu'il a reçu (`d:<id>`, ADR 0028). */
const OBJET_DE_MEMBRE = z.string().regex(/^[cmd]:[1-9]\d{0,9}$/);
// Caractères de contrôle et marques de sens d'écriture retirés ; les sauts de ligne sont gardés, deux au plus de suite.
const propre = (t: string) => t.replace(/[\u0000-\u0008\u000b-\u001f\u007f\p{Bidi_Control}​-‍⁠﻿]/gu, '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
export const texte = (max: number, min = 1) => z.string().transform(propre).pipe(z.string().min(min).max(max));
const ligne = (max: number, min = 1) => z.string().transform((t) => propre(t).replace(/\s+/g, ' ')).pipe(z.string().min(min).max(max));
/** Lien public : https, sans identifiants, sans adresse locale. Il n'est jamais lu par le serveur, seulement affiché. */
const LIEN = z.string().trim().max(500).refine((v) => {
  try {
    const u = new URL(v);
    return u.protocol === 'https:' && !u.username && !u.password && u.hostname.includes('.') && !/^(localhost|\d+\.\d+\.\d+\.\d+|\[.*\])$/.test(u.hostname);
  } catch {
    return false;
  }
});

export function lire<S extends z.ZodType>(schema: S, valeur: unknown, quoi: string): z.output<S> {
  const r = schema.safeParse(valeur);
  if (!r.success) throw new ActionRefusee('invalide', `${quoi} invalide.`);
  return r.data;
}
/** Refuse un texte de membre injurieux, haineux ou menaçant, avant toute écriture. */
export function refuserPropos(...textes: string[]): void {
  if (textes.some(proposRefuses)) throw new ActionRefusee('propos', 'Ce texte contient une injure, une menace ou un propos haineux.');
}
export const un = async (client: Client, sql: string, args: InValue[] = []) => (await client.execute({ sql, args })).rows[0];
export const nombre = async (client: Client, sql: string, args: InValue[] = []) => Number((await un(client, sql, args))?.n ?? 0);

/**
 * `apercu` : le site montre aussi les publications planifiées (mode aperçu, en développement) ; elles sont alors
 * acceptées comme cibles. En mode public, seule une publication publiée l'est.
 */
async function cibleExiste(client: Client, cible: string, apercu: boolean): Promise<boolean> {
  const id = Number(cible.slice(2));
  if (cible.startsWith('m:')) return (await nombre(client, `select count(*) as n from member_post where id = ? and status = 'visible'`, [id])) > 0;
  return (await nombre(client, `select count(*) as n from post where id = ? and (status = 'publie' or (? = 1 and status = 'en_attente'))`, [id, apercu ? 1 : 0])) > 0;
}

// ─── Profil ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export async function lireBio(client: Client, membreId: string): Promise<string> {
  return String((await un(client, `select bio from member_profile where member_id = ?`, [membreId]))?.bio ?? '');
}

export async function ecrireBio(client: Client, membreId: string, bio: unknown, maintenant: string): Promise<string> {
  const b = lire(texte(LIMITES.bio, 0), bio, 'Présentation');
  refuserPropos(b);
  await client.execute({ sql: `insert into member_profile (member_id, bio, updated_at) values (?, ?, ?) on conflict(member_id) do update set bio = excluded.bio, updated_at = excluded.updated_at`, args: [membreId, b, maintenant] });
  return b;
}

// ─── « J'aime » et enregistrements ───────────────────────────────────────────────────────────────────────────────────

export type Reaction = 'like' | 'save';
const TABLE: Record<Reaction, string> = { like: 'member_like', save: 'member_save' };

/** Pose ou retire la réaction du membre ; rend l'état après l'action. */
export async function basculer(client: Client, membreId: string, reaction: unknown, cible: unknown, maintenant: string, apercu = false): Promise<{ actif: boolean; likes: number }> {
  const c = lire(CIBLE, cible, 'Cible');
  const table = TABLE[lire(z.enum(['like', 'save']), reaction, 'Action')];
  if (!(await cibleExiste(client, c, apercu))) throw new ActionRefusee('introuvable', 'Publication introuvable.');
  const retire = await client.execute({ sql: `delete from ${table} where member_id = ? and target = ?`, args: [membreId, c] });
  if (retire.rowsAffected === 0) await client.execute({ sql: `insert into ${table} (member_id, target, created_at) values (?, ?, ?) on conflict do nothing`, args: [membreId, c, maintenant] });
  return { actif: retire.rowsAffected === 0, likes: await nombre(client, `select count(*) as n from member_like where target = ?`, [c]) };
}

export interface EtatCible { likes: number; commentaires: number; aime: boolean; enregistre: boolean }

/** Compteurs réels et état du lecteur pour une liste de cibles (50 au plus). Sans lecteur : compteurs seuls. */
export async function etats(client: Client, membreId: string | null, cibles: unknown): Promise<Record<string, EtatCible>> {
  const liste = [...new Set(lire(z.array(CIBLE).max(50), cibles, 'Liste de cibles'))];
  const sortie: Record<string, EtatCible> = Object.fromEntries(liste.map((c) => [c, { likes: 0, commentaires: 0, aime: false, enregistre: false }]));
  if (liste.length === 0) return sortie;
  const dans = liste.map(() => '?').join(',');
  for (const r of (await client.execute({ sql: `select target, count(*) as n from member_like where target in (${dans}) group by target`, args: liste })).rows) sortie[String(r.target)]!.likes = Number(r.n);
  for (const r of (await client.execute({ sql: `select target, count(*) as n from member_comment where target in (${dans}) and status = 'visible' group by target`, args: liste })).rows) sortie[String(r.target)]!.commentaires = Number(r.n);
  if (membreId) {
    for (const r of (await client.execute({ sql: `select target from member_like where member_id = ? and target in (${dans})`, args: [membreId, ...liste] })).rows) sortie[String(r.target)]!.aime = true;
    for (const r of (await client.execute({ sql: `select target from member_save where member_id = ? and target in (${dans})`, args: [membreId, ...liste] })).rows) sortie[String(r.target)]!.enregistre = true;
  }
  return sortie;
}

/** Cibles aimées par le membre, les plus récentes d'abord (onglet « J'aime » de son profil, visible de lui seul). */
export async function aimes(client: Client, membreId: string, limite = 100): Promise<string[]> {
  return (await client.execute({ sql: `select target from member_like where member_id = ? order by created_at desc, rowid desc limit ?`, args: [membreId, limite] })).rows.map((r) => String(r.target));
}

/** Nombre de posts visibles d'un membre, pour l'en-tête de son profil. */
export async function nombrePostsDe(client: Client, membreId: string): Promise<number> {
  return nombre(client, `select count(*) as n from member_post where member_id = ? and status = 'visible'`, [membreId]);
}

/** Cibles enregistrées par le membre, les plus récentes d'abord. */
export async function enregistres(client: Client, membreId: string, limite = 100): Promise<string[]> {
  return (await client.execute({ sql: `select target from member_save where member_id = ? order by created_at desc, rowid desc limit ?`, args: [membreId, limite] })).rows.map((r) => String(r.target));
}

// ─── Commentaires ────────────────────────────────────────────────────────────────────────────────────────────────────

/** `identifiant` : nom d'utilisateur, qui mène à la page publique du membre ; `null` s'il n'en a pas choisi. */
export interface Auteur { id: string; nom: string; image: string | null; identifiant: string | null }
export const commeAuteur = (r: Record<string, unknown>): Auteur => ({ id: String(r.member_id), nom: String(r.name), image: typeof r.image === 'string' ? r.image : null, identifiant: typeof r.username === 'string' ? r.username : null });

export interface Commentaire { id: number; cible: string; parent: number | null; texte: string; le: string; auteur: Auteur; aMoi: boolean }

const commeCommentaire = (r: Record<string, unknown>, lecteur: string | null): Commentaire => ({
  id: Number(r.id), cible: String(r.target), parent: r.parent_id === null ? null : Number(r.parent_id), texte: String(r.body), le: String(r.created_at),
  auteur: commeAuteur(r), aMoi: lecteur !== null && r.member_id === lecteur,
});

export async function commenter(client: Client, membreId: string, entree: { cible: unknown; texte: unknown; parent?: unknown }, maintenant: string, apercu = false): Promise<Commentaire> {
  const cible = lire(CIBLE, entree.cible, 'Cible');
  const corps = lire(texte(LIMITES.commentaire), entree.texte, 'Commentaire');
  refuserPropos(corps);
  const parent = entree.parent === undefined || entree.parent === null ? null : lire(z.number().int().positive(), entree.parent, 'Réponse');
  if (!(await cibleExiste(client, cible, apercu))) throw new ActionRefusee('introuvable', 'Publication introuvable.');
  if (parent !== null) {
    const p = await un(client, `select target, parent_id, status from member_comment where id = ?`, [parent]);
    if (!p || p.target !== cible || p.parent_id !== null || p.status !== 'visible') throw new ActionRefusee('introuvable', 'Commentaire introuvable.');
  }
  const ilYAUneHeure = new Date(Date.parse(maintenant) - 3_600_000).toISOString();
  if ((await nombre(client, `select count(*) as n from member_comment where member_id = ? and created_at >= ?`, [membreId, ilYAUneHeure])) >= LIMITES.commentairesParHeure) throw new ActionRefusee('trop_vite', 'Trop de commentaires en une heure.');
  const r = await client.execute({ sql: `insert into member_comment (member_id, target, parent_id, body, status, created_at) values (?, ?, ?, ?, 'visible', ?) returning id`, args: [membreId, cible, parent, corps, maintenant] });
  const cree = await un(client, `select c.*, m.name, m.image, f.username from member_comment c join member m on m.id = c.member_id left join member_profile f on f.member_id = m.id where c.id = ?`, [Number(r.rows[0]!.id)]);
  return commeCommentaire(cree as Record<string, unknown>, membreId);
}

/** Commentaires visibles d'une cible, du plus ancien au plus récent, sans ceux des membres que le lecteur a bloqués. */
export async function commentairesDe(client: Client, lecteur: string | null, cible: unknown, limite = 200): Promise<Commentaire[]> {
  const c = lire(CIBLE, cible, 'Cible');
  const r = await client.execute({
    sql: `select c.*, m.name, m.image, f.username from member_comment c join member m on m.id = c.member_id left join member_profile f on f.member_id = m.id
          where c.target = ? and c.status = 'visible'
            and (c.parent_id is null or exists (select 1 from member_comment p where p.id = c.parent_id and p.status = 'visible'))
            and not exists (select 1 from member_block b where b.member_id = ? and b.blocked_member_id = c.member_id)
          order by c.id limit ?`,
    args: [c, lecteur ?? '', limite],
  });
  return r.rows.map((x) => commeCommentaire(x as Record<string, unknown>, lecteur));
}

/** Suppression par l'auteur : le texte est effacé de la base, la ligne reste comme trace sans contenu. */
export async function supprimerCommentaire(client: Client, membreId: string, id: unknown): Promise<void> {
  const n = lire(z.number().int().positive(), id, 'Commentaire');
  const r = await client.execute({ sql: `update member_comment set status = 'supprime', body = '' where id = ? and member_id = ? and status != 'supprime'`, args: [n, membreId] });
  if (r.rowsAffected === 0) throw new ActionRefusee('introuvable', 'Commentaire introuvable.');
}

// ─── Posts de membres ────────────────────────────────────────────────────────────────────────────────────────────────

export interface PostDeMembre { id: number; cible: string; genre: GenreDePost; titre: string; texte: string; lien: string; le: string; auteur: Auteur; aMoi: boolean }

const commePost = (r: Record<string, unknown>, lecteur: string | null): PostDeMembre => ({
  id: Number(r.id), cible: `m:${Number(r.id)}`, genre: String(r.kind) as GenreDePost, titre: String(r.title), texte: String(r.body), lien: String(r.url), le: String(r.created_at),
  auteur: commeAuteur(r), aMoi: lecteur !== null && r.member_id === lecteur,
});

const SELECTION_POST = `select p.*, m.name, m.image, f.username from member_post p join member m on m.id = p.member_id left join member_profile f on f.member_id = m.id`;

export async function postDeMembre(client: Client, lecteur: string | null, id: number): Promise<PostDeMembre | null> {
  const r = await un(client, `${SELECTION_POST} where p.id = ? and p.status = 'visible'`, [id]);
  return r ? commePost(r as Record<string, unknown>, lecteur) : null;
}

export async function publierPost(client: Client, membreId: string, entree: { genre: unknown; titre: unknown; texte: unknown; lien: unknown }, maintenant: string): Promise<PostDeMembre> {
  const genre = lire(z.enum(GENRES_DE_POST), entree.genre, 'Type de post');
  const titre = lire(ligne(LIMITES.titre, 4), entree.titre, 'Titre');
  const corps = lire(texte(LIMITES.texte, 20), entree.texte, 'Texte');
  const lien = lire(LIEN, entree.lien, 'Lien');
  refuserPropos(titre, corps);
  const hier = new Date(Date.parse(maintenant) - 86_400_000).toISOString();
  if ((await nombre(client, `select count(*) as n from member_post where member_id = ? and created_at >= ?`, [membreId, hier])) >= LIMITES.postsParJour) throw new ActionRefusee('trop_vite', 'Trop de posts en un jour.');
  const r = await client.execute({ sql: `insert into member_post (member_id, kind, title, body, url, status, created_at) values (?, ?, ?, ?, ?, 'visible', ?) returning id`, args: [membreId, genre, titre, corps, lien, maintenant] });
  return (await postDeMembre(client, membreId, Number(r.rows[0]!.id)))!;
}

/** Posts visibles, les plus récents d'abord ; `auteur` restreint à un membre ; `avant` pagine par identifiant. */
export async function postsDeMembres(client: Client, lecteur: string | null, o: { auteur?: string; avant?: number; limite?: number } = {}): Promise<PostDeMembre[]> {
  const r = await client.execute({
    sql: `${SELECTION_POST} where p.status = 'visible' and (? is null or p.member_id = ?) and (? is null or p.id < ?)
          and not exists (select 1 from member_block b where b.member_id = ? and b.blocked_member_id = p.member_id)
          order by p.id desc limit ?`,
    args: [o.auteur ?? null, o.auteur ?? null, o.avant ?? null, o.avant ?? null, lecteur ?? '', Math.min(Math.max(o.limite ?? 20, 1), 50)],
  });
  return r.rows.map((x) => commePost(x as Record<string, unknown>, lecteur));
}

export async function supprimerPost(client: Client, membreId: string, id: unknown): Promise<void> {
  const n = lire(z.number().int().positive(), id, 'Post');
  const r = await client.execute({ sql: `update member_post set status = 'supprime', title = '', body = '', url = '' where id = ? and member_id = ? and status != 'supprime'`, args: [n, membreId] });
  if (r.rowsAffected === 0) throw new ActionRefusee('introuvable', 'Post introuvable.');
}

// ─── Signalements, blocages, modération ──────────────────────────────────────────────────────────────────────────────

const tableDe = (objet: string) => (objet.startsWith('c:') ? 'member_comment' : 'member_post');
// Les messages privés (`d:<id>`) sont dans une base à part (messages-base.ts) : `prive` la désigne. Sans elle, un
// message n'existe pas pour ces fonctions.

export async function signaler(client: Client, membreId: string, entree: { objet: unknown; motif: unknown }, maintenant: string, prive: Client | null = null): Promise<void> {
  const objet = lire(OBJET_DE_MEMBRE, entree.objet, 'Objet du signalement');
  const motif = lire(texte(LIMITES.motif, 3), entree.motif, 'Motif');
  // Un message privé n'existe que pour les deux membres de sa conversation.
  const vise = objet.startsWith('d:')
    ? prive && await un(prive, `select x.member_id from member_message x join member_conversation v on v.id = x.conversation_id where x.id = ? and x.status = 'visible' and (v.member_a = ? or v.member_b = ?)`, [Number(objet.slice(2)), membreId, membreId])
    : await un(client, `select member_id from ${tableDe(objet)} where id = ? and status = 'visible'`, [Number(objet.slice(2))]);
  if (!vise) throw new ActionRefusee('introuvable', 'Contenu introuvable.');
  if (vise.member_id === membreId) throw new ActionRefusee('interdit', 'On ne signale pas son propre contenu.');
  const hier = new Date(Date.parse(maintenant) - 86_400_000).toISOString();
  if ((await nombre(client, `select count(*) as n from member_report where member_id = ? and created_at >= ?`, [membreId, hier])) >= LIMITES.signalementsParJour) throw new ActionRefusee('trop_vite', 'Trop de signalements en un jour.');
  await client.execute({ sql: `insert into member_report (member_id, subject, reason, status, created_at) values (?, ?, ?, 'ouvert', ?) on conflict do nothing`, args: [membreId, objet, motif, maintenant] });
}

export async function bloquer(client: Client, membreId: string, autre: unknown, bloque: boolean, maintenant: string): Promise<void> {
  const cible = lire(z.string().min(1).max(100), autre, 'Membre');
  if (cible === membreId) throw new ActionRefusee('interdit', 'On ne se bloque pas soi-même.');
  if (!bloque) {
    await client.execute({ sql: `delete from member_block where member_id = ? and blocked_member_id = ?`, args: [membreId, cible] });
    return;
  }
  if ((await nombre(client, `select count(*) as n from member where id = ?`, [cible])) === 0) throw new ActionRefusee('introuvable', 'Membre introuvable.');
  // Un blocage retire les abonnements entre les deux membres, dans les deux sens.
  await client.batch([
    { sql: `insert into member_block (member_id, blocked_member_id, created_at) values (?, ?, ?) on conflict do nothing`, args: [membreId, cible, maintenant] },
    { sql: `delete from member_follow where (member_id = ? and followed_member_id = ?) or (member_id = ? and followed_member_id = ?)`, args: [membreId, cible, cible, membreId] },
  ], 'write');
}

/** Modérateurs : adresses listées dans `CURATION_MODERATEURS` (séparées par des virgules), dont l'adresse est vérifiée. */
export function estModerateur(env: Record<string, string | undefined>, membre: { email: string; emailVerifie: boolean }): boolean {
  const liste = (env.CURATION_MODERATEURS ?? '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
  return membre.emailVerifie && liste.includes(membre.email.toLowerCase());
}

const texteDe = (objet: string) => (objet.startsWith('c:')
  ? `select x.body as texte, m.name from member_comment x join member m on m.id = x.member_id where x.id = ?`
  : `select x.title || ' — ' || x.body || ' — ' || x.url as texte, m.name from member_post x join member m on m.id = x.member_id where x.id = ?`);

/** Contenu de membre encore visible, pour le montrer à qui le signale ; `null` s'il n'existe pas ou plus. */
export async function contenuSignalable(client: Client, objet: unknown): Promise<{ objet: string; texte: string; auteur: string } | null> {
  const o = OBJET.safeParse(objet);
  if (!o.success) return null;
  const r = await un(client, `${texteDe(o.data)} and x.status = 'visible'`, [Number(o.data.slice(2))]);
  return r ? { objet: o.data, texte: String(r.texte), auteur: String(r.name) } : null;
}

/**
 * Signalement sans compte : motif, nom et e-mail exigés, pour pouvoir répondre. Rend le numéro du signalement ; le même
 * e-mail qui signale deux fois le même contenu garde son premier numéro.
 */
export async function signalerSansCompte(client: Client, entree: { objet: unknown; motif: unknown; nom: unknown; email: unknown }, maintenant: string): Promise<number> {
  const objet = lire(OBJET, entree.objet, 'Objet du signalement');
  const motif = lire(texte(LIMITES.motifVisiteur, 10), entree.motif, 'Motif');
  const nom = lire(ligne(100, 2), entree.nom, 'Nom');
  const email = lire(z.string().trim().toLowerCase().max(254).pipe(z.email()), entree.email, 'E-mail');
  if (!(await contenuSignalable(client, objet))) throw new ActionRefusee('introuvable', 'Contenu introuvable.');
  const deja = await un(client, `select id from visitor_report where email = ? and subject = ?`, [email, objet]);
  if (deja) return Number(deja.id);
  const hier = new Date(Date.parse(maintenant) - 86_400_000).toISOString();
  const recents = await un(client, `select count(*) as n, coalesce(sum(email = ?), 0) as siens from visitor_report where created_at >= ?`, [email, hier]);
  if (Number(recents!.siens) >= LIMITES.signalementsVisiteurParJour || Number(recents!.n) >= LIMITES.signalementsVisiteursParJour) throw new ActionRefusee('trop_vite', 'Trop de signalements en un jour.');
  const r = await client.execute({ sql: `insert into visitor_report (subject, reason, name, email, status, created_at) values (?, ?, ?, ?, 'ouvert', ?) returning id`, args: [objet, motif, nom, email, maintenant] });
  return Number(r.rows[0]!.id);
}

export type SourceSignalement = 'membre' | 'visiteur';
/** `email` : seulement pour un signalement fait sans compte, afin de communiquer la décision à la personne. */
export interface Signalement { id: number; source: SourceSignalement; objet: string; motif: string; le: string; texte: string; auteur: string; signalePar: string; email: string | null }

/** File de modération : signalements ouverts, avec le contenu visé. Réservée aux modérateurs (contrôle fait par l'appelant). */
export async function signalementsOuverts(client: Client, prive: Client | null = null, limite = 100): Promise<Signalement[]> {
  const r = await client.execute({
    sql: `select r.id, 'membre' as source, r.subject, r.reason, r.created_at, s.name as signale_par, null as email from member_report r join member s on s.id = r.member_id where r.status = 'ouvert'
          union all select v.id, 'visiteur', v.subject, v.reason, v.created_at, v.name, v.email from visitor_report v where v.status = 'ouvert'
          order by 5, 1 limit ?`,
    args: [limite],
  });
  const sortie: Signalement[] = [];
  for (const x of r.rows) {
    const objet = String(x.subject);
    let vise: Record<string, unknown> | undefined;
    if (objet.startsWith('d:')) {
      // Le seul message privé que la modération lit : celui qui a été signalé.
      const m = prive ? await un(prive, `select body, member_id from member_message where id = ?`, [Number(objet.slice(2))]) : undefined;
      if (m) vise = { texte: m.body, name: (await un(client, `select name from member where id = ?`, [String(m.member_id)]))?.name };
    } else vise = await un(client, texteDe(objet), [Number(objet.slice(2))]);
    sortie.push({ id: Number(x.id), source: String(x.source) as SourceSignalement, objet, motif: String(x.reason), le: String(x.created_at), texte: String(vise?.texte ?? ''), auteur: String(vise?.name ?? ''), signalePar: String(x.signale_par), email: x.email === null ? null : String(x.email) });
  }
  return sortie;
}

/**
 * Décision du modérateur : `masquer` retire le contenu de l'affichage, clôt tous ses signalements et communique le
 * motif à son auteur (motif exigé, notifications de compte.ts) ; `ecarter` clôt ce signalement seulement.
 */
export async function deciderSignalement(client: Client, entree: { id: unknown; source?: unknown; decision: unknown; motif?: unknown }, maintenant: string, prive: Client | null = null): Promise<void> {
  const n = lire(z.number().int().positive(), entree.id, 'Signalement');
  const table = lire(z.enum(['membre', 'visiteur']), entree.source ?? 'membre', 'Signalement') === 'membre' ? 'member_report' : 'visitor_report';
  const d = lire(z.enum(['masquer', 'ecarter']), entree.decision, 'Décision');
  const s = await un(client, `select subject from ${table} where id = ? and status = 'ouvert'`, [n]);
  if (!s) throw new ActionRefusee('introuvable', 'Signalement introuvable.');
  const objet = String(s.subject);
  if (d === 'ecarter') {
    await client.execute({ sql: `update ${table} set status = 'ecarte', decided_at = ? where id = ?`, args: [maintenant, n] });
    return;
  }
  const motif = lire(texte(LIMITES.motif, 3), entree.motif, 'Motif');
  const id = Number(objet.slice(2));
  const clore = ['member_report', 'visitor_report'].map((t) => ({ sql: `update ${t} set status = 'retenu', decided_at = ? where subject = ? and status = 'ouvert'`, args: [maintenant, objet] }));
  if (objet.startsWith('d:')) {
    if (!prive) throw new ActionRefusee('introuvable', 'Signalement introuvable.');
    const masque = await prive.execute({ sql: `update member_message set status = 'masque' where id = ? and status = 'visible' returning member_id`, args: [id] });
    const auteur = masque.rows[0]?.member_id;
    await client.batch([
      ...(auteur ? [{ sql: `insert into member_moderation (member_id, subject, reason, created_at) values (?, ?, ?, ?)`, args: [String(auteur), objet, motif, maintenant] }] : []),
      ...clore,
    ], 'write');
    return;
  }
  await client.batch([
    // La décision n'est écrite que si le contenu était encore visible : son auteur a pu le retirer entre-temps.
    { sql: `insert into member_moderation (member_id, subject, reason, created_at) select member_id, ?, ?, ? from ${tableDe(objet)} where id = ? and status = 'visible'`, args: [objet, motif, maintenant, id] },
    { sql: `update ${tableDe(objet)} set status = 'masque' where id = ? and status = 'visible'`, args: [id] },
    ...clore,
  ], 'write');
}

/**
 * Efface toute l'activité d'un membre (appelée à la suppression du compte, en plus des suppressions en cascade), ainsi
 * que ce qui ne tenait qu'à ses contenus : signalements qui les visaient, réactions et commentaires sous ses posts.
 */
export async function effacerActivite(client: Client, membreId: string, prive: Client | null = null): Promise<void> {
  const sesPosts = `select 'm:' || id from member_post where member_id = ?`;
  const sesCommentaires = `select 'c:' || id from member_comment where member_id = ?`;
  // Une conversation ne tient qu'à deux : elle part entière avec l'un d'eux, messages et signalements compris.
  if (prive) {
    const ids = (await prive.execute({ sql: `select x.id from member_message x join member_conversation v on v.id = x.conversation_id where v.member_a = ? or v.member_b = ?`, args: [membreId, membreId] })).rows.map((r) => `d:${Number(r.id)}`);
    for (let i = 0; i < ids.length; i += 500) {
      const lot = ids.slice(i, i + 500);
      await client.execute({ sql: `delete from member_report where subject in (${lot.map(() => '?').join(',')})`, args: lot });
    }
    await prive.batch([
      { sql: `delete from member_message where conversation_id in (select id from member_conversation where member_a = ? or member_b = ?)`, args: [membreId, membreId] },
      { sql: `delete from member_conversation where member_a = ? or member_b = ?`, args: [membreId, membreId] },
    ], 'write');
  }
  const tables = ['member_like', 'member_save', 'member_comment', 'member_post', 'member_report', 'member_profile', 'member_moderation', 'member_seen'];
  await client.batch([
    ...['member_report', 'visitor_report'].map((t) => ({ sql: `delete from ${t} where subject in (${sesPosts}) or subject in (${sesCommentaires})`, args: [membreId, membreId] })),
    ...['member_like', 'member_save', 'member_comment'].map((t) => ({ sql: `delete from ${t} where target in (${sesPosts})`, args: [membreId] })),
    ...tables.map((t) => ({ sql: `delete from ${t} where member_id = ?`, args: [membreId] })),
    { sql: `delete from member_block where member_id = ? or blocked_member_id = ?`, args: [membreId, membreId] },
    { sql: `delete from member_follow where member_id = ? or followed_member_id = ?`, args: [membreId, membreId] },
  ], 'write');
}
