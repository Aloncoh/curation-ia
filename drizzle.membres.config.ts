// Génération des migrations des tables des membres (npm run membres:generate, ADR 0022). Dossier et journal à part du
// schéma éditorial (drizzle.config.ts). L'adresse est toujours la base locale : cette configuration ne sert qu'à
// produire des fichiers SQL, jamais à écrire dans la base en ligne.
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'turso',
  schema: './src/membres/schema.ts',
  out: './drizzle-membres',
  migrations: { table: '__membres_migrations' },
  dbCredentials: { url: 'file:data/curation.db' },
});
