// Migrations SQL versionnées des tables des membres (dossier drizzle-membres/, ADR 0022).
// Journal à part (`__membres_migrations`) : le journal commun (`__drizzle_migrations`), que les commandes de la chaîne
// contrôlent avant de travailler, n'en dépend pas.
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/libsql/migrator';
import type { Database } from '../db/client.ts';
import { withBusyRetry } from '../db/retry.ts';

export const DOSSIER_MIGRATIONS_MEMBRES = fileURLToPath(new URL('../../drizzle-membres', import.meta.url));
export const TABLE_MIGRATIONS_MEMBRES = '__membres_migrations';

export async function migrerMembres(database: Database): Promise<void> {
  await withBusyRetry(database.client, () =>
    migrate(database.db, { migrationsFolder: DOSSIER_MIGRATIONS_MEMBRES, migrationsTable: TABLE_MIGRATIONS_MEMBRES }),
  );
}
