// Identité publique d'un membre (2026-12-17, ADR 0026, révision) : nom d'utilisateur unique (`@nom`), page publique et
// membres bloqués. Le nom affiché (« pseudo ») reste dans `member.name` : il est libre et peut être porté par plusieurs.
import type { Client } from '@libsql/client';
import { z } from 'zod';
import { nomRefuse } from './propos.ts';
import { ActionRefusee, commeAuteur, lire, un, type Auteur } from './social.ts';

export const JOURS_ENTRE_CHANGEMENTS = 30;
/** Forme acceptée dans le champ du formulaire ; la mise en minuscules est faite ici, par `identifiantValide`. */
export const MOTIF_IDENTIFIANT = '@?[a-zA-Z][a-zA-Z0-9_]{2,19}';

/**
 * Noms refusés : les six agents, le site et ses rôles, les rubriques, et les éditeurs suivis par les agents. Un membre
 * ne doit pas pouvoir passer pour l'un d'eux. Le tiret bas est ignoré dans la comparaison (`no_di` vaut `nodi`).
 */
const RESERVES = new Set([
  'nodi', 'repo', 'pyxo', 'mova', 'pulse', 'radar',
  'orvyx', 'orbyt', 'orbit', 'curation', 'curationai', 'curationia', 'agent', 'agents', 'admin', 'administrateur', 'administrator', 'moderation', 'moderateur', 'moderator', 'support', 'aide', 'help', 'contact', 'equipe', 'team', 'staff', 'officiel', 'official', 'system', 'systeme', 'root', 'securite', 'security',
  'membre', 'membres', 'member', 'members', 'profil', 'profile', 'messages', 'notifications', 'reglages', 'settings', 'communaute', 'community', 'inscription', 'null', 'undefined', 'anonyme', 'anonymous',
  'openai', 'chatgpt', 'codex', 'sora', 'anthropic', 'claude', 'claudecode', 'google', 'gemini', 'deepmind', 'mistral', 'mistralai', 'meta', 'metaai', 'microsoft', 'copilot', 'github', 'huggingface', 'nvidia', 'xai', 'grok', 'perplexity', 'deepseek', 'qwen',
]);

const FORME = z.string().trim().transform((v) => v.replace(/^@/, '').toLowerCase()).pipe(z.string().regex(/^[a-z][a-z0-9_]{2,19}$/));

/** Nom d'utilisateur mis en forme ; refuse une forme invalide ou un nom réservé. */
export function identifiantValide(valeur: unknown): string {
  const v = lire(FORME, valeur, 'Nom d’utilisateur');
  if (RESERVES.has(v.replaceAll('_', ''))) throw new ActionRefusee('pris', 'Ce nom d’utilisateur est réservé.');
  if (nomRefuse(v)) throw new ActionRefusee('propos', 'Ce nom contient une injure ou un propos haineux.');
  return v;
}

export async function lireIdentifiant(client: Client, membreId: string): Promise<string | null> {
  const r = await un(client, `select username from member_profile where member_id = ?`, [membreId]);
  return typeof r?.username === 'string' ? r.username : null;
}

export async function identifiantLibre(client: Client, identifiant: string): Promise<boolean> {
  return (await un(client, `select 1 as n from member_profile where username = ?`, [identifiant])) === undefined;
}

/** Choisit ou change le nom d'utilisateur. Un changement est possible tous les trente jours. */
export async function choisirIdentifiant(client: Client, membreId: string, valeur: unknown, maintenant: string): Promise<string> {
  const v = identifiantValide(valeur);
  const avant = await un(client, `select username, username_at from member_profile where member_id = ?`, [membreId]);
  if (avant?.username === v) return v;
  const limite = new Date(Date.parse(maintenant) - JOURS_ENTRE_CHANGEMENTS * 86_400_000).toISOString();
  if (avant?.username && String(avant.username_at) > limite) throw new ActionRefusee('trop_vite', 'Nom d’utilisateur changé il y a moins de trente jours.');
  if (!(await identifiantLibre(client, v))) throw new ActionRefusee('pris', 'Ce nom d’utilisateur est déjà pris.');
  try {
    await client.execute({ sql: `insert into member_profile (member_id, bio, updated_at, username, username_at) values (?, '', ?, ?, ?) on conflict(member_id) do update set username = excluded.username, username_at = excluded.username_at, updated_at = excluded.updated_at`, args: [membreId, maintenant, v, maintenant] });
  } catch (e) {
    // Deux membres au même instant : l'index unique tranche.
    if (!(await identifiantLibre(client, v))) throw new ActionRefusee('pris', 'Ce nom d’utilisateur est déjà pris.');
    throw e;
  }
  return v;
}

/** Date donnée à un nom attribué d'office : le membre peut le changer aussitôt, sans attendre trente jours. */
const JAMAIS_CHOISI = '1970-01-01T00:00:00.000Z';

/**
 * Nom d'utilisateur attribué à la création du compte (demande de l'utilisateur du 2026-12-22 : tout inscrit a son profil).
 * Par Google ou GitHub, un membre restait sans page tant qu'il n'en choisissait pas un. Il est tiré du nom affiché, déjà
 * public, jamais de l'e-mail ; un chiffre est ajouté si le nom est pris, réservé ou trop court. Rend `null` sans rien
 * casser si aucun essai n'aboutit : la page de profil demande alors d'en choisir un, comme avant.
 */
export async function attribuerIdentifiant(client: Client, membreId: string, nom: string): Promise<string | null> {
  const lettres = nom.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^[^a-z]+|_+$/g, '').slice(0, 15).replace(/_+$/, '');
  const racine = lettres.length >= 3 && !nomRefuse(lettres) ? lettres : 'membre';
  for (let essai = 0; essai < 8; essai++) {
    const candidat = essai === 0 ? racine : `${racine}${100 + Math.floor(Math.random() * 9900)}`;
    try {
      const v = identifiantValide(candidat);
      if (!(await identifiantLibre(client, v))) continue;
      const r = await client.execute({ sql: `insert into member_profile (member_id, bio, updated_at, username, username_at) values (?, '', ?, ?, ?) on conflict(member_id) do update set username = excluded.username, username_at = excluded.username_at where member_profile.username is null`, args: [membreId, new Date().toISOString(), v, JAMAIS_CHOISI] });
      if (r.rowsAffected > 0) return v;
      return await lireIdentifiant(client, membreId);
    } catch {
      // Nom réservé, ou pris au même instant par un autre : on essaie le suivant.
    }
  }
  return null;
}

export interface PageDeMembre { membre: Auteur; bio: string; aMoi: boolean; bloque: boolean }

/** Ce que le site montre d'un membre à tout le monde : ni e-mail, ni méthode de connexion. `null` si le nom n'existe pas. */
export async function pageDeMembre(client: Client, lecteur: string | null, identifiant: unknown): Promise<PageDeMembre | null> {
  const v = FORME.safeParse(identifiant);
  if (!v.success) return null;
  const r = await un(client, `select m.id as member_id, m.name, m.image, f.username, f.bio, exists (select 1 from member_block b where b.member_id = ? and b.blocked_member_id = m.id) as bloque from member_profile f join member m on m.id = f.member_id where f.username = ?`, [lecteur ?? '', v.data]);
  return r ? { membre: commeAuteur(r as Record<string, unknown>), bio: String(r.bio), aMoi: r.member_id === lecteur, bloque: Number(r.bloque) === 1 } : null;
}

/** Membres que le lecteur a bloqués, pour pouvoir les débloquer. */
export async function membresBloques(client: Client, membreId: string): Promise<Auteur[]> {
  return (await client.execute({ sql: `select m.id as member_id, m.name, m.image, f.username from member_block b join member m on m.id = b.blocked_member_id left join member_profile f on f.member_id = m.id where b.member_id = ? order by b.created_at desc`, args: [membreId] })).rows.map((r) => commeAuteur(r as Record<string, unknown>));
}

/** Membres désignés par leurs identifiants, sans ceux que le lecteur a bloqués ni ceux qui n'existent plus. */
export async function auteursVisibles(client: Client, lecteur: string, ids: string[]): Promise<Map<string, Auteur>> {
  if (ids.length === 0) return new Map();
  const r = await client.execute({
    sql: `select m.id as member_id, m.name, m.image, f.username from member m left join member_profile f on f.member_id = m.id
          where m.id in (${ids.map(() => '?').join(',')}) and not exists (select 1 from member_block b where b.member_id = ? and b.blocked_member_id = m.id)`,
    args: [...ids, lecteur],
  });
  return new Map(r.rows.map((x) => [String(x.member_id), commeAuteur(x as Record<string, unknown>)]));
}
