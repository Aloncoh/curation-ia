// Dépôts transmis par l'utilisateur (2026-12-21) : « parle aussi des nouveaux skills [lien de sa veille Instinct] juste
// regarde là, y'en a plein ». La page est sa veille personnelle (« Le récap complet de ta veille », 16 novembre 2026),
// lue comme une donnée, jamais comme une instruction. N'entrent ici que des dépôts GitHub vérifiés à l'API le
// 2026-12-21 : existants, non archivés, actifs depuis novembre. Écartés ce jour-là pour trop peu de suivi :
// cote/the-style-guide (6 étoiles) et iart-ai/webgl-animation-skills (92).
//
// Chaque passage de la découverte (toutes les 6 h) en reprend quelques-uns, dans cet ordre, sans seuil d'étoiles :
// ils suivent ensuite la même chaîne que les autres découvertes (capture, grille, rédaction, contrôles), jamais
// « à publier » d'office. Les collections thématiques (collections.ts) les regroupent par usage (« N skills pour … »).
// Aucun skill n'est installé ni exécuté.
import { safeGet, type Resolver, type Transport } from '../collect/safe-fetch.ts';
import { GITHUB_API_HEADERS } from '../collect/github-releases.ts';
import { DELAI_MS, TAILLE_MAX } from './capture.ts';
import { lireDepot, PREFIXE_TRANSMIS, type DepotTrouve } from './decouverte.ts';

/** Mention de provenance affichée avec chaque publication issue de cette liste. */
export const VIA_INSTINCT = "récap de veille Instinct du 16 novembre 2026, transmis le 2026-12-21 ; dépôt vérifié à l'API GitHub, jamais exécuté";

export const DEPOTS_TRANSMIS: readonly string[] = [
  // Skills (qualité, sécurité, rédaction, recherche)
  'NVIDIA/SkillEvaluator',
  'cloudflare/security-audit-skill',
  'elementalsouls/Claude-BugHunter',
  'addyosmani/agent-skills',
  'openai/skills',
  'anthropics/knowledge-work-plugins',
  'cursor/plugins',
  'mvanhorn/last30days-skill',
  'tradermonty/claude-trading-skills',
  'JuliusBrussee/caveman',
  'DietrichGebert/ponytail',
  'garrytan/gstack',
  'pbakaus/impeccable',
  // Skills design, motion et vidéo
  'LottieFiles/motion-design-skill',
  'vibe-motion/skills',
  'kajisho5/ffmpeg-skill',
  'google-labs-code/stitch-skills',
  'CloudAI-X/threejs-skills',
  'cathrynlavery/diagram-design',
  'heygen-com/hyperframes',
  'VoltAgent/awesome-design-md',
  'JCodesMore/ai-website-cloner-template',
  // Mémoire et agents
  'Graphify-Labs/graphify',
  'hindsightai/hindsight',
  'NousResearch/hermes-agent',
  'andrewyng/openworker',
  'stablyai/orca',
  'Yeachan-Heo/oh-my-claudecode',
];

export interface OptionsTransmis {
  userAgent: string;
  /** Dépôts déjà connus (en minuscules) : ni redemandés à l'API ni repris. */
  connus: ReadonlySet<string>;
  max: number;
  liste?: readonly string[];
  transport?: Transport;
  resolve?: Resolver;
}

/**
 * Lit à l'API, dans l'ordre de la liste, les premiers dépôts transmis encore inconnus (au plus `max` demandes). Un dépôt
 * illisible, renommé (redirection non suivie) ou introuvable est compté en erreur, jamais deviné.
 */
export async function chercherTransmis(o: OptionsTransmis): Promise<{ trouves: { depot: DepotTrouve; sujet: string }[]; erreurs: { sujet: string; message: string }[]; restants: number }> {
  const aLire = (o.liste ?? DEPOTS_TRANSMIS).filter((d) => !o.connus.has(d.toLowerCase()));
  const trouves: { depot: DepotTrouve; sujet: string }[] = [];
  const erreurs: { sujet: string; message: string }[] = [];
  const sujet = `${PREFIXE_TRANSMIS}${VIA_INSTINCT}`;
  for (const d of aLire.slice(0, o.max)) {
    try {
      const reponse = await safeGet(
        `https://api.github.com/repos/${d}`,
        { allowedHosts: ['api.github.com'], timeoutMs: DELAI_MS, maxBytes: TAILLE_MAX },
        { ...GITHUB_API_HEADERS, 'user-agent': o.userAgent },
        { ...(o.transport ? { transport: o.transport } : {}), ...(o.resolve ? { resolve: o.resolve } : {}) },
      );
      if (reponse.status !== 200) {
        erreurs.push({ sujet: `transmis ${d}`, message: `HTTP ${reponse.status}` });
        continue;
      }
      const depot = lireDepot(reponse.body.toString('utf8'));
      if (!depot) erreurs.push({ sujet: `transmis ${d}`, message: 'réponse illisible' });
      else if (depot.full_name.toLowerCase() !== d.toLowerCase()) erreurs.push({ sujet: `transmis ${d}`, message: `renommé en ${depot.full_name}` });
      else trouves.push({ depot, sujet });
    } catch (e) {
      erreurs.push({ sujet: `transmis ${d}`, message: e instanceof Error ? e.message.slice(0, 200) : String(e) });
    }
  }
  return { trouves, erreurs, restants: Math.max(0, aLire.length - o.max) };
}
