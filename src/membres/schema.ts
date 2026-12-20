// Comptes membres : tables de la connexion par GitHub et Google (ADR 0022, inscription du 2026-12-06).
// Elles sont à part du schéma éditorial (src/db/schema.ts) et ont leur propre dossier de migrations (drizzle-membres/)
// et leur propre journal : une migration des membres en attente n'arrête jamais les commandes de la chaîne, qui
// vérifient le journal commun (src/cli/shared.ts).
// Les noms de propriétés sont ceux qu'attend la bibliothèque de connexion (Better Auth 1.7.29 : user, session, account,
// verification) ; les noms de tables et de colonnes sont les nôtres. La table `account` du schéma éditorial décrit les
// comptes publics du site (agents, puis membres) : rien à voir avec `member_identity`, le lien vers GitHub ou Google.
// Données gardées par membre : nom, e-mail, adresse de l'avatar, identifiant chez le fournisseur, date et version des
// conditions acceptées. Les jetons du fournisseur, l'adresse IP et le navigateur ne sont pas enregistrés : les colonnes
// existent parce que la bibliothèque les attend, et restent vides (apps/web/lib/membres.ts).
import { customType, index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

/** Instant stocké en texte ISO 8601 UTC (règle du projet), manipulé comme `Date` par la bibliothèque. */
const instant = customType<{ data: Date; driverData: string }>({
  dataType: () => 'text',
  toDriver: (d) => d.toISOString(),
  fromDriver: (s) => new Date(s),
});

export const members = sqliteTable(
  'member',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    emailVerified: integer('email_verified', { mode: 'boolean' }).notNull(),
    image: text('image'),
    /** Instant où la case des conditions a été cochée, et version des pages légales acceptée (LEGAL_MIS_A_JOUR). */
    termsAcceptedAt: instant('terms_accepted_at').notNull(),
    termsVersion: text('terms_version').notNull(),
    createdAt: instant('created_at').notNull(),
    updatedAt: instant('updated_at').notNull(),
  },
  (t) => [uniqueIndex('member_email_uq').on(t.email)],
);

export const memberSessions = sqliteTable(
  'member_session',
  {
    id: text('id').primaryKey(),
    userId: text('member_id').notNull().references(() => members.id, { onDelete: 'cascade' }),
    token: text('token').notNull(),
    expiresAt: instant('expires_at').notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: instant('created_at').notNull(),
    updatedAt: instant('updated_at').notNull(),
  },
  (t) => [uniqueIndex('member_session_token_uq').on(t.token), index('member_session_member_idx').on(t.userId)],
);

export const memberIdentities = sqliteTable(
  'member_identity',
  {
    id: text('id').primaryKey(),
    userId: text('member_id').notNull().references(() => members.id, { onDelete: 'cascade' }),
    /** `github` ou `google`, et l'identifiant du compte chez ce fournisseur. */
    providerId: text('provider_id').notNull(),
    accountId: text('account_id').notNull(),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: instant('access_token_expires_at'),
    refreshTokenExpiresAt: instant('refresh_token_expires_at'),
    scope: text('scope'),
    password: text('password'),
    createdAt: instant('created_at').notNull(),
    updatedAt: instant('updated_at').notNull(),
  },
  (t) => [uniqueIndex('member_identity_provider_uq').on(t.providerId, t.accountId), index('member_identity_member_idx').on(t.userId)],
);

export const memberVerifications = sqliteTable(
  'member_verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: instant('expires_at').notNull(),
    createdAt: instant('created_at').notNull(),
    updatedAt: instant('updated_at').notNull(),
  },
  (t) => [index('member_verification_identifier_idx').on(t.identifier)],
);

// ─── Activité des membres (P9, « Oui, lance » du 2026-12-14, ADR 0026) ───────────────────────────────────────────────
// Une « cible » désigne ce sur quoi porte une action : `p:<id>` pour une publication éditoriale (table `post` du schéma
// éditorial, autre journal de migrations, donc sans clé étrangère), `m:<id>` pour un post de membre.
// Tout est lié au membre avec suppression en cascade : supprimer son compte efface son activité.
const membre = (nom = 'member_id') => text(nom).notNull().references(() => members.id, { onDelete: 'cascade' });
const cree = () => text('created_at').notNull();

/** Ce que le membre ajoute lui-même à son profil. Son nom et son avatar restent dans `member`. */
export const memberProfiles = sqliteTable('member_profile', {
  memberId: membre().primaryKey(),
  bio: text('bio').notNull(),
  updatedAt: text('updated_at').notNull(),
  /** Nom d'utilisateur (`@nom`), unique, en minuscules ; `null` tant que le membre n'en a pas choisi (identite.ts). */
  identifiant: text('username'),
  identifiantLe: text('username_at'),
  /** Vrai : personne ne peut ouvrir une nouvelle conversation avec ce membre. */
  messagesFermes: integer('messages_closed', { mode: 'boolean' }).notNull().default(false),
}, (t) => [uniqueIndex('member_profile_username_uq').on(t.identifiant)]);

export const likes = sqliteTable('member_like', { memberId: membre(), cible: text('target').notNull(), createdAt: cree() }, (t) => [
  uniqueIndex('member_like_uq').on(t.memberId, t.cible),
  index('member_like_target_idx').on(t.cible),
]);

export const enregistrements = sqliteTable('member_save', { memberId: membre(), cible: text('target').notNull(), createdAt: cree() }, (t) => [
  uniqueIndex('member_save_uq').on(t.memberId, t.cible),
]);

/** `status` : `visible`, `masque` (modération) ou `supprime` (par son auteur). Le texte d'un commentaire supprimé est effacé. */
export const commentaires = sqliteTable(
  'member_comment',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    memberId: membre(),
    cible: text('target').notNull(),
    /** Réponse à un commentaire de premier niveau (un seul niveau de réponses). */
    parentId: integer('parent_id'),
    body: text('body').notNull(),
    status: text('status').notNull(),
    createdAt: cree(),
  },
  (t) => [index('member_comment_target_idx').on(t.cible, t.id), index('member_comment_member_idx').on(t.memberId)],
);

/** Post écrit par un membre. `kind` : `decouverte`, `projet` ou `test` (test déclaré par le membre, jamais par la plateforme). */
export const postsMembres = sqliteTable(
  'member_post',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    memberId: membre(),
    kind: text('kind').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    url: text('url').notNull(),
    status: text('status').notNull(),
    createdAt: cree(),
  },
  (t) => [index('member_post_recent_idx').on(t.status, t.id), index('member_post_member_idx').on(t.memberId)],
);

/** Signalement d'un commentaire (`c:<id>`) ou d'un post de membre (`m:<id>`). `status` : `ouvert`, `retenu` ou `ecarte`. */
export const signalements = sqliteTable(
  'member_report',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    memberId: membre(),
    objet: text('subject').notNull(),
    reason: text('reason').notNull(),
    status: text('status').notNull(),
    createdAt: cree(),
    decidedAt: text('decided_at'),
  },
  (t) => [uniqueIndex('member_report_uq').on(t.memberId, t.objet), index('member_report_status_idx').on(t.status, t.id)],
);

export const blocages = sqliteTable('member_block', { memberId: membre(), bloqueId: membre('blocked_member_id'), createdAt: cree() }, (t) => [
  uniqueIndex('member_block_uq').on(t.memberId, t.bloqueId),
]);

/**
 * Abonnement d'un membre (`member_id`) à un autre (`followed_member_id`), demande de l'utilisateur du 2026-12-21.
 * Les compteurs partent de zéro et ne comptent que ces lignes ; un blocage, dans un sens ou dans l'autre, les retire.
 */
export const abonnements = sqliteTable(
  'member_follow',
  { memberId: membre(), suiviId: membre('followed_member_id'), createdAt: cree() },
  (t) => [uniqueIndex('member_follow_uq').on(t.memberId, t.suiviId), index('member_follow_followed_idx').on(t.suiviId, t.createdAt)],
);

// ─── Suites de l'activité (2026-12-16, ADR 0026, révision) ───────────────────────────────────────────────────────────

/** Décision de modération communiquée à l'auteur (`member_id`) d'un contenu masqué : ce qui a été masqué, et pourquoi. */
export const decisionsModeration = sqliteTable(
  'member_moderation',
  { id: integer('id').primaryKey({ autoIncrement: true }), memberId: membre(), objet: text('subject').notNull(), reason: text('reason').notNull(), createdAt: cree() },
  (t) => [index('member_moderation_member_idx').on(t.memberId)],
);

/** Dernière ouverture des notifications par le membre : ce qui est plus récent est « non lu ». */
export const notificationsVues = sqliteTable('member_seen', { memberId: membre().primaryKey(), seenAt: text('seen_at').notNull() });

/** Signalement fait sans compte. Le nom et l'e-mail servent à répondre à la personne ; ils ne sont jamais publiés. */
export const signalementsVisiteurs = sqliteTable(
  'visitor_report',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    objet: text('subject').notNull(),
    reason: text('reason').notNull(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    status: text('status').notNull(),
    createdAt: cree(),
    decidedAt: text('decided_at'),
  },
  (t) => [uniqueIndex('visitor_report_uq').on(t.email, t.objet), index('visitor_report_status_idx').on(t.status, t.id), index('visitor_report_recent_idx').on(t.createdAt)],
);

// Messages privés (ADR 0028) : conversations et messages ne sont pas dans cette base, mais dans une base à part
// (messages-base.ts). Ici ne restent que le nom d'utilisateur et le réglage du profil.
