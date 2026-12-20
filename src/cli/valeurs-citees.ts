// npm run valeurs : relève les notes d'Artificial Analysis (une à deux requêtes, quota 100 par 24 h) et met à jour la valeur
// citée des posts de modèles. Gratuit, sans modèle de rédaction. Sans clé, ne fait rien.
import { releverModeles } from '../comparaisons/artificial-analysis.ts';
import { majValeursCitees } from '../comparaisons/valeurs.ts';
import { runCommand } from './shared.ts';

await runCommand(async ({ database }) => {
  if (!process.env.ARTIFICIAL_ANALYSIS_API_KEY?.trim()) { console.log('Valeurs citées : clé ARTIFICIAL_ANALYSIS_API_KEY absente, rien à faire.'); return 0; }
  const { version, modeles } = await releverModeles(process.env.ARTIFICIAL_ANALYSIS_API_KEY);
  const bilan = await majValeursCitees(database.client, modeles, version, new Date());
  console.log(JSON.stringify({ modeles_lus: modeles.length, indice: version, ...bilan }));
  return 0;
});
