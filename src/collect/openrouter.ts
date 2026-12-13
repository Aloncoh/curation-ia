// Modèles récemment référencés par OpenRouter (2026-12-11, ADR 0024) : l'API publique `api/v1/models` (sans clé, relevée
// le 2026-12-09 ; robots.txt « Allow: / ») donne pour chaque modèle sa date de référencement, sa fenêtre de contexte et
// ses prix. Deux usages : un filet contre les sorties de modèles manquées (la place de marché référence un modèle le
// jour de sa sortie, sans attendre la presse) et des repères de prix pour comparer un nouveau modèle à ses concurrents.
// Règles : OpenRouter est un tiers, pas l'éditeur du modèle ; chaque chiffre est celui que publie OpenRouter, attribué
// comme tel, jamais mesuré par le site. Rien n'est calculé au-delà d'une conversion d'unité (prix par jeton, par million).
import { z } from 'zod';
import { SourceFormatError, type CollectedDocument } from './github-releases.ts';
import { cleanTitle, contentHash, normalizeUrl } from './normalize.ts';

export interface OpenRouterModelsConfig {
  url: string;
  maxItems: number;
  /** Seuls les modèles référencés depuis moins de `joursMax` jours deviennent des documents. */
  joursMax: number;
  /** Nombre de modèles de comparaison joints à chaque document. */
  reperes: number;
}

export const OPENROUTER_HEADERS: Record<string, string> = { accept: 'application/json' };

const ID = /^~?[a-z0-9][a-z0-9_.-]*\/[A-Za-z0-9][A-Za-z0-9_.:-]*$/;
const Modele = z.object({
  id: z.string().regex(ID).max(200),
  name: z.string().min(2).max(200),
  created: z.number().int().positive(),
  description: z.string().max(20_000).optional().nullable(),
  context_length: z.number().int().positive().optional().nullable(),
  architecture: z.object({ input_modalities: z.array(z.string()).optional().nullable(), output_modalities: z.array(z.string()).optional().nullable() }).optional().nullable(),
  pricing: z.object({ prompt: z.string().optional().nullable(), completion: z.string().optional().nullable() }).optional().nullable(),
  top_provider: z.object({ max_completion_tokens: z.number().int().positive().optional().nullable() }).optional().nullable(),
});
type Modele = z.infer<typeof Modele>;

/** Prix par jeton (chaîne de l'API) en dollars par million de jetons ; null si absent ou illisible, « 0 » reste zéro (gratuit). */
export function prixParMillion(v: string | null | undefined): number | null {
  if (v === null || v === undefined || v.trim() === '') return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 1e6 * 1e4) / 1e4 : null;
}
const dollars = (n: number): string => `$${n.toFixed(4).replace(/0{1,2}$/, '')}`;
const nombre = (n: number): string => n.toLocaleString('en-US');
const jour = (s: number): string => new Date(s * 1000).toISOString().slice(0, 10);

/** Variantes d'un même modèle (`:free`, `:tee`) et alias (`~…-latest`) : pas des sorties. */
const variante = (id: string): boolean => id.startsWith('~') || id.includes(':');

function lignePrix(m: Modele): string | null {
  const entree = prixParMillion(m.pricing?.prompt);
  const sortie = prixParMillion(m.pricing?.completion);
  if (entree === null || sortie === null) return null;
  if (entree === 0 && sortie === 0) return 'free ($0 per million input tokens, $0 per million output tokens)';
  return `${dollars(entree)} per million input tokens, ${dollars(sortie)} per million output tokens`;
}

/**
 * Un document par modèle récemment référencé, le plus récent d'abord. Les repères de comparaison sont les modèles payants
 * référencés juste avant lui, un par éditeur : la liste ne dépend que de la réponse, donc la capture reste stable.
 */
export function parseModelesOpenRouter(body: string, config: Pick<OpenRouterModelsConfig, 'maxItems' | 'joursMax' | 'reperes'>, maintenant: Date = new Date()): { documents: CollectedDocument[]; rejected: Record<string, number> } {
  let brut: unknown;
  try {
    brut = JSON.parse(body);
  } catch {
    throw new SourceFormatError('Réponse OpenRouter illisible (JSON)');
  }
  const data = (brut as { data?: unknown } | null)?.data;
  if (!Array.isArray(data) || data.length === 0) throw new SourceFormatError('Réponse OpenRouter sans aucun modèle');
  const rejected: Record<string, number> = {};
  const modeles: Modele[] = [];
  for (const entree of data) {
    const m = Modele.safeParse(entree);
    if (!m.success) { rejected.illisible = (rejected.illisible ?? 0) + 1; continue; }
    if (variante(m.data.id)) { rejected.variante = (rejected.variante ?? 0) + 1; continue; }
    modeles.push(m.data);
  }
  if (modeles.length === 0) throw new SourceFormatError('Réponse OpenRouter sans modèle exploitable');
  modeles.sort((a, b) => b.created - a.created || a.id.localeCompare(b.id));
  const limite = maintenant.getTime() / 1000 - config.joursMax * 86_400;
  const documents: CollectedDocument[] = [];
  for (const [i, m] of modeles.entries()) {
    if (m.created < limite || documents.length >= config.maxItems) break;
    const editeur = m.id.split('/')[0]!;
    const reperes: string[] = [];
    const editeurs = new Set([editeur]);
    for (const autre of modeles.slice(i + 1)) {
      if (reperes.length >= config.reperes) break;
      const e = autre.id.split('/')[0]!;
      const prix = lignePrix(autre);
      if (editeurs.has(e) || prix === null || prix.startsWith('free')) continue;
      editeurs.add(e);
      reperes.push(`- ${cleanTitle(autre.name)} (${autre.id}), listed on ${jour(autre.created)}: ${prix}${autre.context_length ? `, context window ${nombre(autre.context_length)} tokens` : ''}.`);
    }
    const prix = lignePrix(m);
    const entrees = m.architecture?.input_modalities?.join(', ');
    const sorties = m.architecture?.output_modalities?.join(', ');
    const url = `https://openrouter.ai/${m.id}`;
    const nom = cleanTitle(m.name);
    const title = `${nom}: pricing and context on OpenRouter`;
    const content = [
      `${nom} (${m.id}) was listed on OpenRouter, a third-party model marketplace, on ${jour(m.created)}. All figures below are published by OpenRouter; they are not measured by this site and may differ from the model publisher's own prices.`,
      m.context_length ? `Context window on OpenRouter: ${nombre(m.context_length)} tokens.` : null,
      m.top_provider?.max_completion_tokens ? `Maximum output on OpenRouter: ${nombre(m.top_provider.max_completion_tokens)} tokens.` : null,
      entrees ? `Input modalities: ${entrees}.` : null,
      sorties ? `Output modalities: ${sorties}.` : null,
      prix ? `Price on OpenRouter: ${prix}.` : null,
      m.description ? `Description on OpenRouter: ${m.description.replace(/\s+/g, ' ').trim().slice(0, 1500)}` : null,
      reperes.length ? `Other models listed on OpenRouter shortly before, for comparison (prices published by OpenRouter; capabilities and conditions differ per model):\n${reperes.join('\n')}` : null,
    ].filter((x): x is string => x !== null).join('\n');
    documents.push({
      externalId: normalizeUrl(url),
      url,
      normalizedUrl: normalizeUrl(url),
      title,
      version: null,
      announcedAt: new Date(m.created * 1000).toISOString(),
      content,
      contentFormat: 'text',
      contentHash: contentHash({ title, version: null, content }),
      metadata: { openrouterId: m.id, editeur },
    });
  }
  return { documents, rejected };
}
