// npm run etat : vue d'ensemble de la chaîne — pause, publications du jour sous le plafond, file d'attente, reportées
// par motif (doublon_possible, obsolete, plafond_atteint…), dernier cycle et dépense enregistrée. Aucune écriture.
import { describeDatabaseUrl } from '../config.ts';
import { lireReglageEntier } from '../control/settings.ts';
import { etatDeLaChaine } from '../pilotage/pilotage.ts';
import { etatFileDecouvertes } from '../mesure/couverture.ts';
import { controlerAnnoncesManquees } from '../selection/manquees.ts';
import { runCommand } from './shared.ts';

const usd = (micro: number) => `${(micro / 1_000_000).toFixed(4)} $`;

await runCommand(async ({ config, database }) => {
  const e = await etatDeLaChaine(database, new Date().toISOString(), await lireReglageEntier(database.db, 'publication.plafond_jour'));
  console.log(`Base : ${describeDatabaseUrl(config.databaseUrl)}`);
  console.log(`Pause : ${e.pause ? 'OUI — aucun cycle ne collecte, ne rédige ni ne publie' : 'non'}`);
  console.log(`Aujourd'hui (${e.jour}, Europe/Paris) : ${e.publiees_aujourdhui} publiée(s) sur un plafond de ${e.plafond_jour}`);
  console.log(`En attente et prévues : ${e.en_attente}`);
  console.log(`Reportées : ${e.reportees.map((r) => `${r.motif ?? 'sans motif'} ${r.n}`).join(', ') || 'aucune'}`);
  const c = e.dernier_cycle;
  console.log(c ? `Dernier cycle : ${c.debut} → ${c.fin} (${c.statut}) — ${c.etapes.map((x) => `${x.nom} ${x.statut}${x.motif ? ` (${x.motif})` : ''}`).join(' ; ')}` : 'Dernier cycle : aucun');
  console.log(`Dépense enregistrée (tous modèles) : ${usd(e.depense_micro_usd)} — détail : npm run couts`);
  // File des découvertes (2026-11-10) : une file qui vieillit sans traitement est signalée à chaque cycle.
  const f = await etatFileDecouvertes(database.client, new Date().toISOString());
  console.log(`Découvertes en attente : ${f.enAttente} (plus ancienne : ${f.plusAncienne ?? 'aucune'}) ; ${f.grillesNoteesDepuis24h} notée(s) depuis 24 h — détail par agent : npm run couverture`);
  if (f.alerte) console.log(`::warning::${f.alerte}`);
  // Contrôle des annonces manquées (2026-12-11) : annonces importantes détectées depuis plus de 24 h et jamais examinées.
  const m = await controlerAnnoncesManquees(database.client, new Date().toISOString());
  console.log(`Annonces importantes en attente depuis plus de 24 h : ${m.enRetard.length} affichée(s) (sur ${m.examinees} actualité(s) non examinée(s) en 7 jours)`);
  for (const a of m.enRetard) console.log(`  · [${a.score}] ${a.titre.slice(0, 110)} — ${a.sourceId ?? 'source inconnue'}, ${a.heures} h, ${a.sources} source(s)`);
  if (m.alerte) console.log(`::warning::${m.alerte}`);
});
