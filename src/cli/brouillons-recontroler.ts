// npm run brouillons:recontroler — relance les contrôles du code sur les brouillons « à vérifier ». Aucun appel au modèle.
// Avec --simuler : rien n'est écrit, le bilan dit ce que le recontrôle changerait (`liberes` : actualités débloquées).
import { recontroler } from '../analysis/recontrole.ts';
import { runCommand } from './shared.ts';

await runCommand(async ({ database }) => {
  console.log(JSON.stringify(await recontroler(database, { now: new Date().toISOString(), simuler: process.argv.includes('--simuler') })));
});
