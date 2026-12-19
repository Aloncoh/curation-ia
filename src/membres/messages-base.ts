// Base séparée des messages privés (ADR 0028, décision de l'utilisateur du 2026-12-18 : « Oui, séparée »).
// Les conversations et les messages ne sont pas dans la base du projet : la chaîne des agents, qui n'a que la clé de la
// base commune, ne peut pas les ouvrir. Seul le site reçoit l'adresse et le jeton de cette base.
//  - en local : un second fichier, data/messages.db ;
//  - en ligne : MESSAGES_DATABASE_URL et MESSAGES_DATABASE_AUTH_TOKEN, saisis par l'utilisateur dans l'hébergeur du
//    site seulement. Sans eux, la messagerie reste fermée : on ne retombe jamais sur la base commune.
// Les membres ne sont pas dans cette base : aucune clé étrangère vers eux, les identifiants sont de simples textes.
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createClient, type Client } from '@libsql/client';

type Env = Record<string, string | undefined>;
export interface AdresseMessages { url: string; authToken: string | null }

const LOCALE = 'file:data/messages.db';

/** Adresse de la base des messages, ou `null` si la messagerie doit rester fermée. */
export function adresseMessages(env: Env): AdresseMessages | null {
  const commune = env.DATABASE_URL?.trim() || 'file:data/curation.db';
  const url = env.MESSAGES_DATABASE_URL?.trim();
  if (url) return url === commune ? null : { url, authToken: env.MESSAGES_DATABASE_AUTH_TOKEN?.trim() || null };
  return commune.startsWith('file:') ? { url: LOCALE, authToken: null } : null;
}

export function ouvrirMessages(env: Env): Client | null {
  const a = adresseMessages(env);
  if (!a) return null;
  if (a.url.startsWith('file:')) mkdirSync(dirname(a.url.slice('file:'.length)) || '.', { recursive: true });
  return createClient({ url: a.url, timeout: 5_000, ...(a.authToken ? { authToken: a.authToken } : {}) });
}

/**
 * Une conversation entre deux membres, rangés par identifiant (`member_a` < `member_b`) : une seule par paire.
 * `status` : `demande`, `acceptee` ou `refusee` ; `seen_a`, `seen_b` : dernier message lu par chacun.
 * Un message : `visible`, `masque` (modération, après signalement) ou `supprime` (par son auteur, texte effacé).
 */
const TABLES = [
  `create table if not exists member_conversation (
    id integer primary key autoincrement not null, member_a text not null, member_b text not null, started_by text not null,
    status text not null, seen_a integer default 0 not null, seen_b integer default 0 not null, created_at text not null, last_at text not null)`,
  `create unique index if not exists member_conversation_uq on member_conversation (member_a, member_b)`,
  `create index if not exists member_conversation_b_idx on member_conversation (member_b)`,
  `create index if not exists member_conversation_starter_idx on member_conversation (started_by, created_at)`,
  `create table if not exists member_message (
    id integer primary key autoincrement not null, conversation_id integer not null references member_conversation(id) on delete cascade,
    member_id text not null, body text not null, status text not null, created_at text not null)`,
  `create index if not exists member_message_conversation_idx on member_message (conversation_id, id)`,
  `create index if not exists member_message_member_idx on member_message (member_id, created_at)`,
];

/** Crée les deux tables si elles manquent. Sans effet sur une base déjà prête. */
export async function migrerMessages(client: Client): Promise<void> {
  await client.batch(TABLES, 'write');
}
