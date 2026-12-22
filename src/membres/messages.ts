// Messages privés entre deux membres (P10, ADR 0028). Comme social.ts : fonctions pures sur la base, qui reçoivent
// l'identifiant du membre déjà authentifié par le site et vérifient elles-mêmes qu'il est dans la conversation.
// Règles tenues ici :
//  - un premier message est une demande : un seul message tant que le destinataire n'a ni répondu ni accepté ;
//  - un refus et un blocage ne sont pas annoncés à l'expéditeur ; il voit seulement qu'il ne peut pas écrire ;
//  - un texte est une donnée, affichée en texte brut ;
//  - conversations et messages sont dans une base à part (messages-base.ts), que la chaîne des agents ne peut pas
//    ouvrir ; les membres, leurs noms et leurs blocages restent dans la base du projet. Aucune requête ne joint les deux.
// Les messages ne sont pas chiffrés de bout en bout : la page le dit. La modération ne voit qu'un message signalé.
import type { Client } from '@libsql/client';
import { z } from 'zod';
import { auteursVisibles, lireIdentifiant, pageDeMembre } from './identite.ts';
import { ActionRefusee, lire, nombre, texte, un, type Auteur, refuserPropos } from './social.ts';

/** `membres` : la base du projet (comptes, profils, blocages) ; `prive` : la base des messages. */
export interface Bases { membres: Client; prive: Client }

export const LIMITES_MESSAGES = { texte: 2000, parHeure: 60, demandesParJour: 10, liste: 100, fil: 200 } as const;

/** `recue` : demande reçue, à accepter ou refuser ; `envoyee` : demande envoyée, sans réponse ; `ouverte` : acceptée. */
export type EtatConversation = 'recue' | 'envoyee' | 'ouverte';
export interface Conversation { id: number; avec: Auteur; etat: EtatConversation; extrait: string; deMoi: boolean; le: string; nonLus: number }
export interface MessagePrive { id: number; texte: string; etat: 'visible' | 'masque' | 'supprime'; le: string; deMoi: boolean }
export interface FilPrive { id: number | null; avec: Auteur; etat: EtatConversation | null; peutEcrire: boolean; messages: MessagePrive[] }

const ID = z.number().int().positive();
/** Vrai si l'un des deux a bloqué l'autre. */
const bloques = async (membres: Client, a: string, b: string) =>
  (await nombre(membres, `select count(*) as n from member_block where (member_id = ? and blocked_member_id = ?) or (member_id = ? and blocked_member_id = ?)`, [a, b, b, a])) > 0;

interface Ligne { id: number; status: string; ouvertePar: string; jeSuisA: boolean }
async function conversationAvec(prive: Client, moi: string, autre: string): Promise<Ligne | null> {
  const [a, b] = moi < autre ? [moi, autre] : [autre, moi];
  const r = await un(prive, `select id, status, started_by from member_conversation where member_a = ? and member_b = ?`, [a, b]);
  return r ? { id: Number(r.id), status: String(r.status), ouvertePar: String(r.started_by), jeSuisA: a === moi } : null;
}
const etatPour = (status: string, deMoi: boolean): EtatConversation => (status === 'acceptee' ? 'ouverte' : deMoi ? 'envoyee' : 'recue');
const AUTRE = `case when v.member_a = ? then v.member_b else v.member_a end`;
const NON_LU = `x.conversation_id = v.id and x.member_id != ? and x.status = 'visible' and x.id > case when v.member_a = ? then v.seen_a else v.seen_b end`;
const A_MOI = `(v.member_a = ? or v.member_b = ?) and not (v.status = 'refusee' and v.started_by != ?)`;

export async function messagesFermes(membres: Client, membreId: string): Promise<boolean> {
  return Number((await un(membres, `select messages_closed from member_profile where member_id = ?`, [membreId]))?.messages_closed ?? 0) === 1;
}

/** Réglage du membre : refuser les nouvelles conversations. Celles qui existent déjà continuent. */
export async function reglerMessages(membres: Client, membreId: string, fermes: boolean, maintenant: string): Promise<void> {
  await membres.execute({ sql: `insert into member_profile (member_id, bio, updated_at, messages_closed) values (?, '', ?, ?) on conflict(member_id) do update set messages_closed = excluded.messages_closed, updated_at = excluded.updated_at`, args: [membreId, maintenant, fermes ? 1 : 0] });
}

async function peutEcrire(membres: Client, moi: string, autre: string, c: Ligne | null): Promise<boolean> {
  if (await bloques(membres, moi, autre)) return false;
  if (c?.status === 'acceptee') return true;
  if (c) return c.ouvertePar !== moi; // répondre à une demande l'accepte ; la sienne attend une réponse
  return !(await messagesFermes(membres, autre));
}

async function destinataire(membres: Client, moi: string, identifiant: unknown): Promise<Auteur> {
  const p = await pageDeMembre(membres, moi, identifiant);
  if (!p) throw new ActionRefusee('introuvable', 'Membre introuvable.');
  if (p.aMoi) throw new ActionRefusee('interdit', 'On ne s’écrit pas à soi-même.');
  return p.membre;
}

/** Envoie un message à `@a`. Le premier crée une demande ; répondre à une demande reçue l'accepte. */
export async function envoyerMessage({ membres, prive }: Bases, moi: string, entree: { a: unknown; texte: unknown }, maintenant: string): Promise<MessagePrive> {
  const corps = lire(texte(LIMITES_MESSAGES.texte), entree.texte, 'Message');
  refuserPropos(corps);
  if (!(await lireIdentifiant(membres, moi))) throw new ActionRefusee('interdit', 'Choisissez d’abord un nom d’utilisateur.');
  const autre = (await destinataire(membres, moi, entree.a)).id;
  let c = await conversationAvec(prive, moi, autre);
  if (!(await peutEcrire(membres, moi, autre, c))) throw new ActionRefusee('interdit', 'Ce message ne peut pas être envoyé.');
  const depuis = (ms: number) => new Date(Date.parse(maintenant) - ms).toISOString();
  if ((await nombre(prive, `select count(*) as n from member_message where member_id = ? and created_at >= ?`, [moi, depuis(3_600_000)])) >= LIMITES_MESSAGES.parHeure) throw new ActionRefusee('trop_vite', 'Trop de messages en une heure.');
  if (!c) {
    if ((await nombre(prive, `select count(*) as n from member_conversation where started_by = ? and created_at >= ?`, [moi, depuis(86_400_000)])) >= LIMITES_MESSAGES.demandesParJour) throw new ActionRefusee('trop_vite', 'Trop de nouvelles conversations en un jour.');
    const [a, b] = moi < autre ? [moi, autre] : [autre, moi];
    await prive.execute({ sql: `insert into member_conversation (member_a, member_b, started_by, status, created_at, last_at) values (?, ?, ?, 'demande', ?, ?) on conflict do nothing`, args: [a, b, moi, maintenant, maintenant] });
    c = (await conversationAvec(prive, moi, autre))!;
  }
  // La condition est dans l'écriture elle-même : deux envois simultanés ne contournent pas « un seul message par demande ».
  const ajout = await prive.execute({
    sql: `insert into member_message (conversation_id, member_id, body, status, created_at)
          select v.id, ?, ?, 'visible', ? from member_conversation v where v.id = ?
          and (v.status = 'acceptee' or v.started_by != ? or not exists (select 1 from member_message x where x.conversation_id = v.id)) returning id`,
    args: [moi, corps, maintenant, c.id, moi],
  });
  const id = Number(ajout.rows[0]?.id ?? 0);
  if (!id) throw new ActionRefusee('interdit', 'Demande déjà envoyée.');
  await prive.execute({
    sql: `update member_conversation set last_at = ?, status = case when started_by != ? then 'acceptee' else status end, ${c.jeSuisA ? 'seen_a' : 'seen_b'} = ? where id = ?`,
    args: [maintenant, moi, id, c.id],
  });
  return { id, texte: corps, etat: 'visible', le: maintenant, deMoi: true };
}

/** Nombre de conversations qui ont un message non lu, pour la pastille du menu. */
export async function conversationsNonLues({ membres, prive }: Bases, moi: string): Promise<number> {
  const r = await prive.execute({ sql: `select ${AUTRE} as autre from member_conversation v where ${A_MOI} and exists (select 1 from member_message x where ${NON_LU})`, args: [moi, moi, moi, moi, moi, moi] });
  if (r.rows.length === 0) return 0;
  return (await auteursVisibles(membres, moi, r.rows.map((x) => String(x.autre)))).size;
}

/** Conversations du membre, la plus récente d'abord. Une demande qu'il a refusée et un membre qu'il a bloqué n'y sont pas. */
export async function conversationsDe({ membres, prive }: Bases, moi: string): Promise<Conversation[]> {
  const r = await prive.execute({
    sql: `select v.id, v.status, v.started_by, v.last_at, ${AUTRE} as autre, d.body, d.status as d_status, d.member_id as d_de,
            (select count(*) from member_message x where ${NON_LU}) as non_lus
          from member_conversation v
          join member_message d on d.id = (select max(id) from member_message where conversation_id = v.id)
          where ${A_MOI} order by v.last_at desc, v.id desc limit ?`,
    args: [moi, moi, moi, moi, moi, moi, LIMITES_MESSAGES.liste],
  });
  const auteurs = await auteursVisibles(membres, moi, r.rows.map((x) => String(x.autre)));
  return r.rows.flatMap((x) => {
    const avec = auteurs.get(String(x.autre));
    if (!avec) return [];
    const corps = x.d_status === 'visible' ? String(x.body).replace(/\s+/g, ' ') : '';
    return [{
      id: Number(x.id), avec, etat: etatPour(String(x.status), x.started_by === moi),
      extrait: corps.length > 90 ? `${corps.slice(0, 89)}…` : corps, deMoi: x.d_de === moi, le: String(x.last_at), nonLus: Number(x.non_lus),
    }];
  });
}

/** Le fil avec `@identifiant`, du plus ancien au plus récent. `marquer` note ses messages comme lus. */
export async function filAvec({ membres, prive }: Bases, moi: string, identifiant: unknown, marquer = true): Promise<FilPrive> {
  const avec = await destinataire(membres, moi, identifiant);
  const c = await conversationAvec(prive, moi, avec.id);
  const ecrire = await peutEcrire(membres, moi, avec.id, c);
  if (!c) return { id: null, avec, etat: null, peutEcrire: ecrire, messages: [] };
  const lignes = (await prive.execute({ sql: `select id, member_id, body, status, created_at from member_message where conversation_id = ? order by id desc limit ?`, args: [c.id, LIMITES_MESSAGES.fil] })).rows.reverse();
  const dernier = Number(lignes.at(-1)?.id ?? 0);
  const colonne = c.jeSuisA ? 'seen_a' : 'seen_b';
  if (marquer) await prive.execute({ sql: `update member_conversation set ${colonne} = ? where id = ? and ${colonne} < ?`, args: [dernier, c.id, dernier] });
  return {
    id: c.id, avec, etat: etatPour(c.status, c.ouvertePar === moi), peutEcrire: ecrire,
    messages: lignes.map((x) => ({ id: Number(x.id), texte: x.status === 'visible' ? String(x.body) : '', etat: String(x.status) as MessagePrive['etat'], le: String(x.created_at), deMoi: x.member_id === moi })),
  };
}

/** Réponse du destinataire à une demande. Un refus n'est pas annoncé à l'expéditeur, et peut être changé en accord. */
export async function repondreDemande({ prive }: Bases, moi: string, entree: { conversation: unknown; decision: unknown }): Promise<void> {
  const id = lire(ID, entree.conversation, 'Conversation');
  const d = lire(z.enum(['accepter', 'refuser']), entree.decision, 'Décision');
  const r = await prive.execute({ sql: `update member_conversation set status = ? where id = ? and (member_a = ? or member_b = ?) and started_by != ? and status != 'acceptee'`, args: [d === 'accepter' ? 'acceptee' : 'refusee', id, moi, moi, moi] });
  if (r.rowsAffected === 0) throw new ActionRefusee('introuvable', 'Demande introuvable.');
}

/** Suppression par l'auteur : le texte est effacé de la base, pour les deux membres. */
export async function supprimerMessage({ prive }: Bases, moi: string, id: unknown): Promise<void> {
  const r = await prive.execute({ sql: `update member_message set status = 'supprime', body = '' where id = ? and member_id = ? and status != 'supprime'`, args: [lire(ID, id, 'Message'), moi] });
  if (r.rowsAffected === 0) throw new ActionRefusee('introuvable', 'Message introuvable.');
}
