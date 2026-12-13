// Chaîne des ressources pour construire (ADR 0011). Sous-commandes :
//   npm run ressources -- capturer [slug] [--depuis <heures>] [--forcer]   capture par l'API GitHub, sans jeton
//   npm run ressources -- collections [--jours N]                         collections thématiques proposées (lecture seule)
//   npm run ressources -- decouvrir [--jours N] [--max N] [--capturer]     découverte automatique (P6), seuil d'étoiles réglable
//   npm run ressources -- rediger --confirmer                              grille d1 et rédaction des découvertes (payant, plafonné)
//   npm run ressources -- source <slug>                                    écrit data/ressources/captures/<slug>.md
//   npm run ressources -- verifier <fichier.json>                          contrôles déterministes d'un brouillon
//   npm run ressources -- chercher "<requête>" [--recents] [--json]         recherche en mode aperçu, correspondances expliquées
//   npm run ressources -- importer [fichier.json …]                          chaîne complète : contrôles, visuel, liens, mots-clés, planning, index
//   npm run ressources -- planning [--plafond N] [--reserve N] [--recalculer] jours prévus sous le plafond partagé
//   npm run ressources -- selection <capturer | apercus | source | verifier | importer> …  sélections de sites (ADR 0011, complément du 2026-11-02)
import { capturer } from '../ressources/commandes/capturer.ts';
import { chercher } from '../ressources/commandes/chercher.ts';
import { collections } from '../ressources/commandes/collections.ts';
import { decouvrir } from '../ressources/commandes/decouvrir.ts';
import { rediger } from '../ressources/commandes/rediger.ts';
import type { ContexteCommande } from '../ressources/commandes/contexte.ts';
import { importer } from '../ressources/commandes/importer.ts';
import { planning } from '../ressources/commandes/planning.ts';
import { selection } from '../ressources/commandes/selection.ts';
import { source } from '../ressources/commandes/source.ts';
import { verifier } from '../ressources/commandes/verifier.ts';
import { runCommand } from './shared.ts';

const COMMANDES: Record<string, (args: string[], ctx: ContexteCommande) => Promise<number>> = { collections, capturer, source, verifier, importer, chercher, planning, selection, decouvrir, rediger };

await runCommand(async ({ config, database }) => {
  const [nom, ...args] = process.argv.slice(2);
  const commande = nom ? COMMANDES[nom] : undefined;
  if (!commande) {
    console.error(`Usage : npm run ressources -- <${Object.keys(COMMANDES).join(' | ')}> …`);
    return 1;
  }
  return commande(args, { config, database });
});
