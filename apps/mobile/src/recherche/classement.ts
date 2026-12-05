/**
 * Répertoire de l'onglet Explorer : les dernières publications du site, classées.
 *
 * Demande de l'utilisateur du 2026-12-03 : « je veux que tu reprennes les actualités du site, tu
 * éclaircis, répertories mieux ». L'application reprend les deux classements du site, avec les
 * mêmes règles, sans appel à un modèle et sans rien inventer :
 *
 * - **par entreprise** : une publication est rattachée à une entreprise quand son adresse
 *   officielle (bouton, puis documents cités) est celle de l'entreprise, ou quand le nom de
 *   l'entreprise ou d'un de ses produits figure dans l'accroche ou dans un titre donné par la
 *   source. Le rattachement dit de qui le post parle ; il n'affirme aucun partenariat.
 * - **top des dernières 24 heures** : les publications mises en ligne depuis 24 heures au plus,
 *   classées par nombre de sources qui rapportent la même annonce, puis de la plus récente à la
 *   plus ancienne. C'est un signal de couverture, pas de qualité ni un vote de membres.
 *
 * Les règles sont celles de `apps/web/lib/entreprise.ts` et `apps/web/lib/explorer.ts`, recopiées
 * ici parce que le serveur de l'application ne lit que `packages/` (metro.config.js) ;
 * `tests/classement.test.ts` échoue si les deux versions divergent.
 */

import type { Publication as PublicationV1 } from '@curation/contrat';
import type { PublicationAvecAuteur } from '../donnees/source';

export interface Entreprise {
  cle: string;
  nom: string;
  /** Site officiel : il donne le logo de la pilule (src/sujets/sujet.ts). */
  adresse: string;
  /** Hôtes officiels ; `google` couvre aussi `blog.google` et `deepmind.google`. */
  hotes: readonly string[];
  /** Comptes de l'entreprise sur GitHub et Hugging Face, en minuscules. */
  comptes: readonly string[];
  /** Nom de l'entreprise et de ses produits phares, mots entiers. */
  noms: RegExp;
}

/** Dans l'ordre d'affichage à nombre de posts égal. */
export const ENTREPRISES: readonly Entreprise[] = [
  { cle: 'openai', nom: 'OpenAI', adresse: 'https://openai.com', hotes: ['openai.com', 'chatgpt.com'], comptes: ['openai'], noms: /\b(?:OpenAI|ChatGPT|GPT-\d|Codex|Sora)\b/ },
  { cle: 'anthropic', nom: 'Anthropic', adresse: 'https://anthropic.com', hotes: ['anthropic.com', 'claude.com', 'claude.ai'], comptes: ['anthropics', 'anthropic'], noms: /\b(?:Anthropic|Claude)\b/ },
  { cle: 'google', nom: 'Google', adresse: 'https://blog.google', hotes: ['google', 'google.com', 'google.dev', 'googleblog.com'], comptes: ['google', 'google-gemini', 'google-deepmind', 'googleapis'], noms: /\b(?:Google|Gemini|DeepMind|Gemma)\b/ },
  { cle: 'meta', nom: 'Meta', adresse: 'https://fb.com', hotes: ['fb.com', 'meta.com', 'facebook.com'], comptes: ['meta-llama', 'facebookresearch', 'facebook'], noms: /\bMeta\b(?![-’'])|\bLlama\b/ },
  { cle: 'microsoft', nom: 'Microsoft', adresse: 'https://microsoft.com', hotes: ['microsoft.com', 'azure.com'], comptes: ['microsoft', 'azure'], noms: /\b(?:Microsoft|Azure|Copilot)\b/ },
  { cle: 'nvidia', nom: 'NVIDIA', adresse: 'https://nvidia.com', hotes: ['nvidia.com'], comptes: ['nvidia', 'nvlabs'], noms: /\bNVIDIA\b/i },
  { cle: 'xai', nom: 'xAI', adresse: 'https://x.ai', hotes: ['x.ai'], comptes: ['xai-org'], noms: /\b(?:xAI|Grok)\b/ },
  { cle: 'mistral', nom: 'Mistral AI', adresse: 'https://mistral.ai', hotes: ['mistral.ai'], comptes: ['mistralai'], noms: /\b(?:Mistral|Codestral)\b/ },
  { cle: 'deepseek', nom: 'DeepSeek', adresse: 'https://deepseek.com', hotes: ['deepseek.com'], comptes: ['deepseek-ai'], noms: /\bDeepSeek\b/i },
  { cle: 'apple', nom: 'Apple', adresse: 'https://apple.com', hotes: ['apple.com'], comptes: ['apple'], noms: /\bApple\b/ },
  { cle: 'amazon', nom: 'Amazon', adresse: 'https://aboutamazon.com', hotes: ['aboutamazon.com', 'amazon.com', 'amazon.science'], comptes: ['aws', 'awslabs', 'amazon-science', 'amazon'], noms: /\b(?:Amazon|AWS)\b/ },
  { cle: 'alibaba', nom: 'Alibaba', adresse: 'https://alibaba.com', hotes: ['alibaba.com', 'alibabacloud.com', 'qwen.ai'], comptes: ['alibaba', 'qwen', 'qwenlm'], noms: /\b(?:Alibaba|Qwen)\b/ },
  { cle: 'amd', nom: 'AMD', adresse: 'https://amd.com', hotes: ['amd.com'], comptes: ['amd'], noms: /\bAMD\b/ },
  { cle: 'intel', nom: 'Intel', adresse: 'https://intel.com', hotes: ['intel.com', 'intc.com'], comptes: ['intel'], noms: /\bIntel\b/ },
];

/** Hôte d'une adresse et, sur GitHub et Hugging Face, le compte propriétaire. */
function lieu(url: string): { hote: string; compte: string | null } | null {
  try {
    const u = new URL(url);
    const hote = u.hostname.toLowerCase().replace(/^www\./, '');
    const partage = hote === 'github.com' || hote === 'huggingface.co';
    return { hote, compte: partage ? (u.pathname.split('/').filter(Boolean)[0]?.toLowerCase() ?? null) : null };
  } catch {
    return null;
  }
}

type Lue = Pick<PublicationV1, 'nature' | 'contenu' | 'original' | 'bouton' | 'media' | 'sources'> & { video?: PublicationV1['video'] };

/** Textes lus : l'accroche dans la langue de la source, et les titres donnés par la source. */
function titres(p: Lue): string[] {
  const blocs = p.original ?? p.contenu;
  const accroche = blocs.find((b) => b.cle === 'accroche') ?? blocs[0];
  const media = p.media && (p.media.type === 'carrousel' || p.media.type === 'schema') ? p.media.titre : null;
  return [accroche?.texte, media, p.video?.titre, ...p.sources.documents.map((d) => d.titre)].filter((x): x is string => typeof x === 'string' && x.length > 0);
}

/** Identifiants des entreprises d'une publication, dans l'ordre de ENTREPRISES ; vide si aucune. */
export function entreprisesDe(p: Lue): string[] {
  const lieux = [p.bouton?.url, ...p.sources.documents.map((d) => d.url)].flatMap((u) => (u ? [lieu(u)] : [])).filter((l) => l !== null);
  const textes = titres(p);
  return ENTREPRISES.filter(
    (e) =>
      lieux.some((l) => (l.compte !== null ? e.comptes.includes(l.compte) : e.hotes.some((h) => l.hote === h || l.hote.endsWith(`.${h}`)))) ||
      textes.some((t) => e.noms.test(t)),
  ).map((e) => e.cle);
}

export const FENETRE_TOP_MS = 24 * 60 * 60 * 1000;
export const TAILLE_TOP = 5;

type Classee = Pick<PublicationV1, 'id' | 'statut' | 'nature' | 'sources'> & { publie_le?: string | null };

/** Sources qui rapportent l'annonce. Une sélection compte pour une : ses documents sont les ressources qu'elle rassemble. */
export function nombreDeSources(p: Pick<PublicationV1, 'nature' | 'sources'>): number {
  return p.nature === 'selection' ? 1 : Math.max(1, p.sources.documents.length);
}

export function topRecent<P extends Classee>(publications: readonly P[], maintenant: Date, taille = TAILLE_TOP): { p: P; sources: number }[] {
  const fin = maintenant.getTime();
  return publications
    .flatMap((p) => {
      const t = p.statut === 'publie' && p.publie_le ? Date.parse(p.publie_le) : Number.NaN;
      // Une heure illisible ou dans le futur n'entre pas dans le classement.
      return Number.isNaN(t) || t > fin || fin - t > FENETRE_TOP_MS ? [] : [{ p, t, sources: nombreDeSources(p) }];
    })
    .sort((a, b) => b.sources - a.sources || b.t - a.t || b.p.id - a.p.id)
    .slice(0, taille)
    .map(({ p, sources }) => ({ p, sources }));
}

export interface Classee24h {
  element: PublicationAvecAuteur;
  sources: number;
}

export interface Repertoire {
  /** Publications lues (les dernières du site), dans l'ordre reçu : la plus récente d'abord. */
  elements: PublicationAvecAuteur[];
  top: Classee24h[];
  /** Entreprises présentes, de la plus citée à la moins citée. */
  entreprises: { cle: string; nom: string; n: number }[];
}

/** Classe les publications réelles reçues ; un exemple (sans publication de l'API) n'est pas classé. */
export function repertorier(recues: readonly PublicationAvecAuteur[], maintenant: Date): Repertoire {
  const elements = recues.filter((e) => e.publication.api != null);
  const parId = new Map(elements.map((e) => [e.publication.api!.id, e]));
  const top = topRecent(elements.map((e) => e.publication.api!), maintenant).map(({ p, sources }) => ({ element: parId.get(p.id)!, sources }));
  const n = new Map<string, number>();
  for (const e of elements) for (const cle of entreprisesDe(e.publication.api!)) n.set(cle, (n.get(cle) ?? 0) + 1);
  // Tri stable : à nombre égal, l'ordre de ENTREPRISES.
  const entreprises = ENTREPRISES.flatMap((e) => (n.has(e.cle) ? [{ cle: e.cle, nom: e.nom, n: n.get(e.cle)! }] : [])).sort((a, b) => b.n - a.n);
  return { elements, top, entreprises };
}

/** Publications d'une entreprise, dans l'ordre reçu ; `null` : toutes. */
export function deLEntreprise(repertoire: Repertoire, cle: string | null): PublicationAvecAuteur[] {
  return cle === null ? repertoire.elements : repertoire.elements.filter((e) => entreprisesDe(e.publication.api!).includes(cle));
}
