// Abonnements entre membres (demande de l'utilisateur du 2026-12-21 : « Oui, construis »).
// Règles tenues ici :
//  - on ne s'abonne ni à soi-même ni à un membre qui n'existe plus ;
//  - un blocage, dans un sens ou dans l'autre, empêche l'abonnement (et `bloquer` retire ceux qui existaient) ;
//  - les compteurs partent de zéro et ne comptent que des abonnements réels ;
//  - les listes ne montrent pas au lecteur les membres qu'il a bloqués.
import type { Client } from '@libsql/client';
import { z } from 'zod';
import { ActionRefusee, commeAuteur, lire, nombre, type Auteur } from './social.ts';

/** Abonnements nouveaux acceptés par membre et par jour : frein contre les comptes automatiques. */
export const ABONNEMENTS_PAR_JOUR = 200;
const LISTE_MAX = 200;

const ID = z.string().min(1).max(100);
const bloqueEntre = `exists (select 1 from member_block b where (b.member_id = ? and b.blocked_member_id = ?) or (b.member_id = ? and b.blocked_member_id = ?))`;

/** S'abonne (`actif`) ou se désabonne ; rend l'état obtenu et le nombre d'abonnés du membre suivi. */
export async function sAbonner(client: Client, membreId: string, autre: unknown, actif: boolean, maintenant: string): Promise<{ abonne: boolean; abonnes: number }> {
  const cible = lire(ID, autre, 'Membre');
  if (cible === membreId) throw new ActionRefusee('interdit', 'On ne s’abonne pas à soi-même.');
  if (!actif) {
    await client.execute({ sql: `delete from member_follow where member_id = ? and followed_member_id = ?`, args: [membreId, cible] });
    return { abonne: false, abonnes: await nombreAbonnes(client, cible) };
  }
  if ((await nombre(client, `select count(*) as n from member where id = ?`, [cible])) === 0) throw new ActionRefusee('introuvable', 'Membre introuvable.');
  if ((await nombre(client, `select ${bloqueEntre} as n`, [membreId, cible, cible, membreId])) > 0) throw new ActionRefusee('interdit', 'Abonnement impossible avec ce membre.');
  const hier = new Date(Date.parse(maintenant) - 86_400_000).toISOString();
  if ((await nombre(client, `select count(*) as n from member_follow where member_id = ? and created_at >= ?`, [membreId, hier])) >= ABONNEMENTS_PAR_JOUR) {
    throw new ActionRefusee('trop_vite', 'Trop d’abonnements en un jour.');
  }
  await client.execute({ sql: `insert into member_follow (member_id, followed_member_id, created_at) values (?, ?, ?) on conflict do nothing`, args: [membreId, cible, maintenant] });
  return { abonne: true, abonnes: await nombreAbonnes(client, cible) };
}

const nombreAbonnes = (client: Client, membreId: string) => nombre(client, `select count(*) as n from member_follow where followed_member_id = ?`, [membreId]);

export interface CompteursAbonnements { abonnes: number; abonnements: number; jeSuis: boolean }

/** Compteurs d'un membre et, pour un lecteur connecté, s'il y est abonné. */
export async function compteursAbonnements(client: Client, membreId: string, lecteur: string | null): Promise<CompteursAbonnements> {
  const r = (await client.execute({
    sql: `select (select count(*) from member_follow where followed_member_id = ?) as abonnes,
                 (select count(*) from member_follow where member_id = ?) as abonnements,
                 (select count(*) from member_follow where member_id = ? and followed_member_id = ?) as moi`,
    args: [membreId, membreId, lecteur ?? '', membreId],
  })).rows[0];
  return { abonnes: Number(r?.abonnes ?? 0), abonnements: Number(r?.abonnements ?? 0), jeSuis: Number(r?.moi ?? 0) > 0 };
}

export interface LigneAbonnement { membre: Auteur; le: string }

/** `abonnes` : qui suit ce membre ; `abonnements` : qui il suit. Du plus récent au plus ancien. */
export async function listeAbonnements(client: Client, membreId: string, sens: 'abonnes' | 'abonnements', lecteur: string | null, limite = LISTE_MAX): Promise<LigneAbonnement[]> {
  const [moi, autre] = sens === 'abonnes' ? ['followed_member_id', 'member_id'] : ['member_id', 'followed_member_id'];
  const r = await client.execute({
    sql: `select m.id as member_id, m.name, m.image, f.username, s.created_at from member_follow s
          join member m on m.id = s.${autre} left join member_profile f on f.member_id = m.id
          where s.${moi} = ? and not exists (select 1 from member_block b where b.member_id = ? and b.blocked_member_id = m.id)
          order by s.created_at desc limit ?`,
    args: [membreId, lecteur ?? '', Math.min(Math.max(1, limite), LISTE_MAX)],
  });
  return r.rows.map((x) => ({ membre: commeAuteur(x as Record<string, unknown>), le: String(x.created_at) }));
}

/**
 * Membres à suivre (demande de l'utilisateur du 2026-12-22 : les inscrits doivent figurer sur le site). Jusque-là, un
 * inscrit sans post n'apparaissait nulle part. Les plus récents d'abord ; ni soi-même, ni un membre sans nom
 * d'utilisateur (il n'a pas de page), ni un membre déjà suivi, ni un blocage dans un sens ou dans l'autre.
 */
export async function membresASuivre(client: Client, lecteur: string, limite = 8): Promise<Auteur[]> {
  const r = await client.execute({
    sql: `select m.id as member_id, m.name, m.image, f.username from member m join member_profile f on f.member_id = m.id
          where f.username is not null and m.id <> ?
            and not exists (select 1 from member_follow s where s.member_id = ? and s.followed_member_id = m.id)
            and not exists (select 1 from member_block b where (b.member_id = ? and b.blocked_member_id = m.id) or (b.member_id = m.id and b.blocked_member_id = ?))
          order by m.created_at desc, m.id limit ?`,
    args: [lecteur, lecteur, lecteur, lecteur, Math.min(Math.max(1, limite), 50)],
  });
  return r.rows.map((x) => commeAuteur(x as Record<string, unknown>));
}
