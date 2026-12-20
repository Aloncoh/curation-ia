// Essai réel des comparaisons : `npm run comparaisons -- <dossier> [modèle A] [modèle B]`. Une à deux requêtes à l'API
// d'Artificial Analysis (quota : 100 par 24 h). Rend les images dans le dossier donné ; n'écrit ni base ni réponse brute, ne publie rien.
import { existsSync } from 'node:fs';
import { ATTRIBUTION_AA, montageClassement, montageDuel, releverModeles } from '../comparaisons/artificial-analysis.ts';
import { imageLocale, rendreMontages } from '../media/rendu.ts';
import type { Montage } from '../media/montage.ts';

try { process.loadEnvFile('.env.local'); } catch { /* fichier absent : la clé peut venir de l'environnement */ }
const [dossier, nomA, nomB] = process.argv.slice(2);
if (!dossier) { console.error('Usage : npm run comparaisons -- <dossier> [modèle A] [modèle B]'); process.exit(1); }

const logo = (editeur: string) => {
  const chemin = `apps/web/public/logos/${editeur.toLowerCase().replace(/[^a-z0-9]/g, '')}.svg`;
  return existsSync(chemin) ? imageLocale(chemin) : null;
};
try {
  const { version, modeles } = await releverModeles(process.env.ARTIFICIAL_ANALYSIS_API_KEY);
  const notes = modeles.filter((m) => m.indice !== null).sort((a, b) => b.indice! - a.indice!);
  console.log(`${modeles.length} modèles lus, ${notes.length} notés, indice v${version ?? '?'} — ${ATTRIBUTION_AA}`);
  const commun = { compte: 'nodi' as const, releve: new Date(), version, logo };
  const trouver = (nom: string | undefined, defaut: number) => (nom ? modeles.find((m) => m.nom.toLowerCase() === nom.toLowerCase()) : notes[defaut]);
  const a = trouver(nomA, 0);
  const b = trouver(nomB, 1);
  const montages = [montageClassement(modeles, { ...commun, id: 'aa-classement', nombre: 8 }), a && b ? montageDuel(a, b, { ...commun, id: 'aa-duel' }) : null].filter((m): m is Montage => m !== null);
  for (const r of await rendreMontages(montages, dossier)) console.log(JSON.stringify(r));
} catch (erreur) {
  console.error(`Comparaisons impossibles : ${(erreur as Error).message}`);
  process.exitCode = 1;
}
