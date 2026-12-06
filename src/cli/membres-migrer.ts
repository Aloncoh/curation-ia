// npm run membres:migrate — crée ou met à jour les tables des comptes membres (drizzle-membres/, ADR 0022).
// Garde-fou : une base distante (la base en ligne) n'est migrée qu'avec l'option --base-en-ligne, donc après l'accord
// de l'utilisateur. Sans elle, la commande s'arrête sans rien écrire.
import { describeDatabaseUrl } from '../config.ts';
import { migrerMembres } from '../membres/migrate.ts';
import { runCommand } from './shared.ts';

await runCommand(
  async ({ config, database }) => {
    const cible = describeDatabaseUrl(config.databaseUrl);
    if (!config.databaseUrl.startsWith('file:') && !process.argv.includes('--base-en-ligne')) {
      console.error(`Base distante (${cible}) : rien n'est fait. Après accord, relancer avec --base-en-ligne.`);
      return 1;
    }
    await migrerMembres(database);
    console.log(`Tables des membres à jour : ${cible}`);
    return 0;
  },
  { requireSchema: false },
);
