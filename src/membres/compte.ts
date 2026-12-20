// Suites de l'activité des membres (2026-12-16, ADR 0026, révision) : notifications d'activité et export des données.
// Mêmes règles que social.ts : l'identifiant reçu est celui du membre déjà authentifié par le site. Les notifications
// ne sont copiées nulle part : elles sont relues dans les tables d'activité, donc un contenu retiré n'en laisse aucune.
import type { Client } from '@libsql/client';
import { lireIdentifiant } from './identite.ts';
import { messagesFermes } from './messages.ts';
import { ActionRefusee, lireBio } from './social.ts';

/**
 * `commentaire` : sous un post du membre ; `reponse` : à l'un de ses commentaires ; `jaime` : nombre de « J'aime » d'un
 * de ses posts ; `masque` : un de ses contenus masqué, avec le motif. `cible` est `null` quand il n'y a plus rien à ouvrir.
 */
export interface NotificationMembre { cle: string; type: 'commentaire' | 'reponse' | 'jaime' | 'masque' | 'abonne'; le: string; lue: boolean; nom: string | null; nombre: number; extrait: string; motif: string | null; cible: string | null }

const LIMITE = 50;
const extrait = (t: unknown) => {
  const x = String(t ?? '').replace(/\s+/g, ' ').trim();
  return x.length > 140 ? `${x.slice(0, 139)}…` : x;
};
const pasBloque = (colonne: string) => `not exists (select 1 from member_block b where b.member_id = ? and b.blocked_member_id = ${colonne})`;

async function vuesLe(client: Client, membreId: string): Promise<string> {
  return String((await client.execute({ sql: `select seen_at from member_seen where member_id = ?`, args: [membreId] })).rows[0]?.seen_at ?? '');
}

/** Ce que d'autres ont fait sur les contenus du membre, du plus récent au plus ancien. */
export async function notificationsDe(client: Client, membreId: string, limite = LIMITE, prive: Client | null = null): Promise<{ nonLues: number; notifications: NotificationMembre[] }> {
  const vue = await vuesLe(client, membreId);
  const [reponses, sousPosts, jaimes, masques, abonnes] = await client.batch([
    {
      sql: `select r.id, r.created_at, r.body, r.target, m.name from member_comment mien
            join member_comment r on r.target = mien.target and r.parent_id = mien.id join member m on m.id = r.member_id
            where mien.member_id = ? and mien.status = 'visible' and r.status = 'visible' and r.member_id != ? and ${pasBloque('r.member_id')}
            and (r.target not like 'm:%' or exists (select 1 from member_post p where p.id = cast(substr(r.target, 3) as integer) and p.status = 'visible'))
            order by r.id desc limit ?`,
      args: [membreId, membreId, membreId, limite],
    },
    {
      sql: `select c.id, c.created_at, c.body, c.target, m.name from member_post p
            join member_comment c on c.target = 'm:' || p.id join member m on m.id = c.member_id
            where p.member_id = ? and p.status = 'visible' and c.status = 'visible' and c.member_id != ? and ${pasBloque('c.member_id')}
            and (c.parent_id is null or exists (select 1 from member_comment pa where pa.id = c.parent_id and pa.status = 'visible'))
            order by c.id desc limit ?`,
      args: [membreId, membreId, membreId, limite],
    },
    {
      sql: `select p.id, p.title, count(*) as n, max(l.created_at) as le from member_post p join member_like l on l.target = 'm:' || p.id
            where p.member_id = ? and p.status = 'visible' and l.member_id != ? and ${pasBloque('l.member_id')}
            group by p.id order by le desc limit ?`,
      args: [membreId, membreId, membreId, limite],
    },
    {
      sql: `select d.id, d.created_at, d.reason, d.subject,
              case when d.subject like 'c:%' then (select body from member_comment where id = cast(substr(d.subject, 3) as integer))
              when d.subject like 'm:%' then (select title from member_post where id = cast(substr(d.subject, 3) as integer)) end as contenu
            from member_moderation d where d.member_id = ? order by d.id desc limit ?`,
      args: [membreId, limite],
    },
    {
      sql: `select s.member_id, s.created_at, m.name, f.username from member_follow s join member m on m.id = s.member_id
            left join member_profile f on f.member_id = m.id where s.followed_member_id = ? and ${pasBloque('s.member_id')}
            order by s.created_at desc limit ?`,
      args: [membreId, membreId, limite],
    },
  ], 'read');
  // Un message privé masqué : son texte est relu dans la base des messages, pour son auteur seulement.
  const prives = masques!.rows.filter((r) => String(r.subject).startsWith('d:')).map((r) => Number(String(r.subject).slice(2)));
  const textes = new Map<number, unknown>();
  if (prive && prives.length > 0) for (const r of (await prive.execute({ sql: `select id, body from member_message where member_id = ? and id in (${prives.map(() => '?').join(',')})`, args: [membreId, ...prives] })).rows) textes.set(Number(r.id), r.body);
  const liste: Omit<NotificationMembre, 'lue'>[] = [];
  const base = { nom: null, nombre: 1, motif: null };
  for (const r of reponses!.rows) liste.push({ ...base, cle: `c:${r.id}`, type: 'reponse', le: String(r.created_at), nom: String(r.name), extrait: extrait(r.body), cible: String(r.target) });
  // Une réponse à son commentaire sous son propre post n'est annoncée qu'une fois.
  const dites = new Set(liste.map((x) => x.cle));
  for (const r of sousPosts!.rows) if (!dites.has(`c:${r.id}`)) liste.push({ ...base, cle: `c:${r.id}`, type: 'commentaire', le: String(r.created_at), nom: String(r.name), extrait: extrait(r.body), cible: String(r.target) });
  for (const r of jaimes!.rows) liste.push({ ...base, cle: `j:${r.id}`, type: 'jaime', le: String(r.le), nombre: Number(r.n), extrait: extrait(r.title), cible: `m:${r.id}` });
  for (const r of masques!.rows) liste.push({ ...base, cle: `x:${r.id}`, type: 'masque', le: String(r.created_at), motif: String(r.reason), extrait: extrait(String(r.subject).startsWith('d:') ? textes.get(Number(String(r.subject).slice(2))) : r.contenu), cible: null });
  // Nouvel abonné : lien vers sa page quand il a un nom d'utilisateur (`u:<nom>`).
  for (const r of abonnes!.rows) liste.push({ ...base, cle: `a:${r.member_id}`, type: 'abonne', le: String(r.created_at), nom: String(r.name), extrait: '', cible: r.username ? `u:${r.username}` : null });
  const notifications = liste.sort((a, b) => b.le.localeCompare(a.le)).slice(0, limite).map((x) => ({ ...x, lue: x.le <= vue }));
  return { nonLues: notifications.filter((x) => !x.lue).length, notifications };
}

export async function marquerNotificationsVues(client: Client, membreId: string, maintenant: string): Promise<void> {
  await client.execute({ sql: `insert into member_seen (member_id, seen_at) values (?, ?) on conflict(member_id) do update set seen_at = excluded.seen_at`, args: [membreId, maintenant] });
}

/**
 * Tout ce que le site garde sur un membre, pour sa demande d'accès ou de portabilité. Ni empreinte de mot de passe, ni
 * session, ni donnée d'un autre membre : un signalement reçu n'y est pas, mais la décision qui l'a suivi y est.
 */
export async function exporterMembre(client: Client, membreId: string, maintenant: string, prive: Client | null = null): Promise<Record<string, unknown>> {
  const lignes = async (sql: string) => (await client.execute({ sql, args: [membreId] })).rows.map((r) => Object.fromEntries(Object.entries(r)));
  const [compte] = await lignes(`select id, name as nom, email, email_verified as email_verifie, image, terms_accepted_at as conditions_acceptees_le, terms_version as version_des_conditions, created_at as cree_le, updated_at as modifie_le from member where id = ?`);
  if (!compte) throw new ActionRefusee('introuvable', 'Membre introuvable.');
  return {
    format: 'curation-ai/export-membre/1',
    exporte_le: maintenant,
    compte: { ...compte, email_verifie: Number(compte.email_verifie) === 1 },
    connexions: await lignes(`select provider_id as methode, created_at as ajoutee_le from member_identity where member_id = ? order by created_at`),
    nom_utilisateur: await lireIdentifiant(client, membreId),
    presentation: await lireBio(client, membreId),
    nouveaux_messages_refuses: await messagesFermes(client, membreId),
    jaime: await lignes(`select target as cible, created_at as le from member_like where member_id = ? order by created_at`),
    enregistres: await lignes(`select target as cible, created_at as le from member_save where member_id = ? order by created_at`),
    commentaires: await lignes(`select id, target as cible, parent_id as reponse_a, body as texte, status as etat, created_at as le from member_comment where member_id = ? order by id`),
    posts: await lignes(`select id, kind as type, title as titre, body as texte, url as lien, status as etat, created_at as le from member_post where member_id = ? order by id`),
    signalements_faits: await lignes(`select subject as objet, reason as motif, status as etat, created_at as le, decided_at as decide_le from member_report where member_id = ? order by id`),
    abonnements: await lignes(`select followed_member_id as membre, created_at as le from member_follow where member_id = ? order by created_at`),
    membres_bloques: await lignes(`select blocked_member_id as membre, created_at as le from member_block where member_id = ? order by created_at`),
    decisions_de_moderation: await lignes(`select subject as objet, reason as motif, created_at as le from member_moderation where member_id = ? order by id`),
    messages_prives_envoyes: prive ? (await prive.execute({ sql: `select conversation_id as conversation, body as texte, status as etat, created_at as le from member_message where member_id = ? order by id`, args: [membreId] })).rows.map((r) => Object.fromEntries(Object.entries(r))) : [],
    notifications_vues_le: (await vuesLe(client, membreId)) || null,
  };
}
