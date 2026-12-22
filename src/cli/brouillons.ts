// Lot de brouillons (P3). Dépense réelle : refuse de démarrer sans clé, plafonds explicites et --confirmer.
// Une exécution = un lancement de cette commande. Aucune valeur par défaut : les plafonds sont décidés par l'utilisateur.
// runCommand charge .env.local avant ces contrôles, vérifie le schéma de la base et masque les secrets dans les erreurs.
// Modèle retenu par l'utilisateur le 2026-11-01 : DeepSeek V4.1 Flash (ADR 0009) ; un modèle Claude reste accepté.
import { codeDeSortie, fournisseur, usdEnv } from '../analysis/fournisseur.ts';
import { genererBrouillons } from '../analysis/pipeline.ts';
import { TARIFS } from '../analysis/tarifs.ts';
import { AGE_MAX_JOURS } from '../selection/consignes.ts';
import { runCommand } from './shared.ts';

const usd = usdEnv;

await runCommand(async ({ database }) => {
  if (!process.argv.includes('--confirmer')) { console.error('Refus : ajouter --confirmer. Cette commande engage une dépense réelle.'); return 1; }
  const nomModele = process.env.CURATION_MODELE ?? '';
  const f = fournisseur(nomModele);
  if (!TARIFS[nomModele] || !f) { console.error('Refus : CURATION_MODELE absent, sans tarif vérifié ou d’un fournisseur non pris en charge.'); return 1; }
  const cle = process.env[f.cle];
  if (!cle) { console.error(`Refus : ${f.cle} absente de l’environnement et de .env.local.`); return 1; }
  const maxItems = Number(process.env.CURATION_MAX_ACTUALITES);
  if (!Number.isInteger(maxItems) || maxItems < 1) { console.error('Refus : CURATION_MAX_ACTUALITES requis.'); return 1; }
  // CURATION_ACTUALITE (cycle ciblé lancé à la main sur GitHub, 2026-12-22) : même effet que --id.
  const ciblee = process.env.CURATION_ACTUALITE?.trim() ?? '';
  if (ciblee && !/^[1-9]\d*$/.test(ciblee)) { console.error('Refus : CURATION_ACTUALITE attend un identifiant d’actualité.'); return 1; }
  // `--id 8525` (répétable) : seulement ces actualités, comme `npm run approfondir -- --id`.
  const ids = [...process.argv.flatMap((a, i) => (process.argv[i - 1] === '--id' ? [Number(a)] : [])), ...(ciblee ? [Number(ciblee)] : [])].filter((n) => Number.isInteger(n) && n > 0);
  if (process.argv.includes('--id') && ids.length === 0) { console.error('Refus : --id attend un identifiant d’actualité.'); return 1; }
  // Lot ciblé : l'état du brouillon et ses écarts sont affichés avant et après, pour dire pourquoi il ne paraît pas.
  const montrer = async (quand: string) => {
    for (const id of ids) {
      const d = (await database.client.execute({ sql: `select n.title, d.status, d.rejection_reason, d.checks from news_item n left join post_draft d on d.news_item_id = n.id where n.id = ?`, args: [id] })).rows[0];
      const ecarts = d?.checks ? (JSON.parse(String(d.checks)) as { champ?: string; code: string; retire?: boolean }[]).filter((c) => !c.retire).map((c) => `${c.champ ?? '?'}:${c.code}`) : [];
      console.log(`Actualité ${id} ${quand} : ${d ? `« ${String(d.title)} », ${d.status ?? 'sans brouillon'}${d.rejection_reason ? ` (${String(d.rejection_reason)})` : ''}, écarts : ${ecarts.join(', ') || 'aucun'}` : 'introuvable'}`);
    }
  };
  await montrer('avant');
  const r = await genererBrouillons({
    database, modele: f.client(cle), nomModele, maxItems, ...(ids.length ? { ids } : {}),
    // CURATION_SOURCES (facultatif) : identifiants séparés par des virgules, pour ne rédiger que ces sources.
    ...(process.env.CURATION_SOURCES ? { sources: process.env.CURATION_SOURCES.split(',').map((x) => x.trim()).filter(Boolean) } : {}), ageMaxJours: AGE_MAX_JOURS, estReprenable: f.reprenable,
    // Tri des titres par le modèle avant la sélection (ADR 0015) ; CURATION_TRI=0 le coupe.
    tri: process.env.CURATION_TRI !== '0',
    capRunMicroUsd: usd('CURATION_PLAFOND_EXECUTION_USD'), capTotalMicroUsd: usd('CURATION_PLAFOND_TOTAL_USD'),
  });
  await montrer('après');
  console.log(JSON.stringify(r));
  return codeDeSortie(r.statut);
});
