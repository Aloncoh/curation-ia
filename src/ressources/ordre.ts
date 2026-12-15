// Ordre d'examen des découvertes en attente (2026-12-15, demande de l'utilisateur : « tu oublies les repos, les skills de
// tout genre qui automatise[nt] »). Chaque passage enregistre ses candidats du mieux au moins bien classé ; la file prenait
// ensuite les derniers identifiants, donc les moins bien classés, et le reste n'était jamais examiné.
// L'ordre ne juge pas la qualité : les étoiles servent à choisir quoi lire d'abord, la grille `d1` décide ensuite.
import { etoilesParJour, indesirable } from './decouverte.ts';

/** Une découverte passe avant les plus anciennes pendant ce nombre de jours. */
export const JOURS_FRAICHEUR = 14;

export interface DecouverteEnAttente {
  newsItemId: number;
  depot: string;
  description: string | null;
  etoiles: number;
  creeLe: string | null;
  vuLe: string;
}

/** Ce que fait un outil d'automatisation, dit par son nom ou sa description. « agent » ou « skill » seuls ne suffisent pas. */
const AUTOMATISE = /\b(?:automat\w*|(?:self-hosted|agentic?) workflows|n8n|zapier|schedul\w+|cron|orchestrat\w+|browser[- ](?:use|agent|harness|control)|computer[- ]use|scrap(?:e|es|er|ing)|crawl\w*|on your behalf|for you|hands[- ]free|unattended|in parallel|background agents?|(?:team|fleet|swarm) of (?:ai |coding )?agents|record(?:s|er|ing)?|paste a link|in one (?:click|command|prompt)|opt-?out|second brain|self-organi[sz]ing)\b/i;
export const automatise = (d: Pick<DecouverteEnAttente, 'depot' | 'description'>): boolean => AUTOMATISE.test(`${d.depot.replace(/[/_]/g, ' ')} ${d.description ?? ''}`);

/** Listes de liens, revendeurs, contournements et copies de logiciels connus, descriptions sans espaces : ils ne prennent pas de place. */
const PEU_PROMETTEUR = /\bawesome\b|\brankings?\b|\breseller\b|\bjailbreak\w*|\buncensored\b|remove refusals|\b\d+x your .{0,40}quota|\bfor windows x64\b|[぀-ヿ一-鿿가-힯]{4,}/i;
const peuPrometteur = (d: DecouverteEnAttente): boolean =>
  PEU_PROMETTEUR.test(`${d.depot} ${d.description ?? ''}`) || indesirable({ full_name: d.depot, description: d.description });

/** Fraîches d'abord ; à fraîcheur égale, un outil d'automatisation puis une autre ressource, chacun par étoiles par jour. */
export function ordonnerDecouvertes<T extends DecouverteEnAttente>(attente: readonly T[], maintenant: string): T[] {
  const vitesse = (d: T) => etoilesParJour({ stargazers_count: d.etoiles, created_at: d.creeLe }, d.vuLe);
  const trie = [...attente].sort((a, b) => vitesse(b) - vitesse(a) || b.newsItemId - a.newsItemId);
  const limite = Date.parse(maintenant) - JOURS_FRAICHEUR * 86_400_000;
  const groupes: [T[], T[], T[]] = [[], [], []];
  // Un même projet sous deux adresses (dépôt transféré ou copié) a la même description : le second passe en dernier.
  const descriptions = new Set<string>();
  for (const d of trie) {
    const texte = d.description?.trim().toLowerCase() ?? '';
    const double = texte.length >= 20 && descriptions.has(texte);
    if (texte) descriptions.add(texte);
    groupes[double || peuPrometteur(d) ? 2 : Date.parse(d.vuLe) >= limite ? 0 : 1].push(d);
  }
  return [...alterner(groupes[0]), ...alterner(groupes[1]), ...groupes[2]];
}

function alterner<T extends DecouverteEnAttente>(liste: readonly T[]): T[] {
  const outils = liste.filter(automatise);
  const autres = liste.filter((d) => !automatise(d));
  const sortie: T[] = [];
  for (let i = 0; i < Math.max(outils.length, autres.length); i++) {
    if (outils[i]) sortie.push(outils[i]!);
    if (autres[i]) sortie.push(autres[i]!);
  }
  return sortie;
}
