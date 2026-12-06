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
