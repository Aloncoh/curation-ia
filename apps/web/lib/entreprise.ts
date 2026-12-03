// Entreprises d'une publication (demande de l'utilisateur du 2026-12-03 : sur l'accueil du réseau, « proposer de
// quelle compagnie tu parles »). Règle fixe, sans appel à un modèle : une publication est rattachée à une entreprise
// quand son adresse officielle (bouton, puis documents cités) est celle de l'entreprise, ou quand le nom de
// l'entreprise ou d'un de ses produits figure dans l'accroche du post ou dans un titre donné par la source. Le reste du
// texte n'est pas lu : une mention en passant (« compatible avec l'API d'OpenAI ») ne rattache pas le post.
// Le rattachement dit de qui le post parle ; il n'affirme aucun partenariat. Une publication peut en avoir plusieurs.
import type { Publication } from '@curation/contrat';

export interface Entreprise {
  /** Identifiant dans l'adresse (`/fil?entreprise=openai`). */
  cle: string;
  nom: string;
  /** Site officiel : il donne le logo de la pastille (lib/sujet.ts). */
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

/** L'entreprise de cet identifiant, ou null (identifiant absent, inconnu ou mal formé). */
export function entrepriseDeCle(cle: unknown): Entreprise | null {
  return typeof cle === 'string' ? ENTREPRISES.find((e) => e.cle === cle) ?? null : null;
}

/** Hôte d'une adresse et, sur GitHub et Hugging Face, le compte propriétaire. */
function lieu(url: string): { hote: string; compte: string | null } | null {
  try {
    const u = new URL(url);
    const hote = u.hostname.toLowerCase().replace(/^www\./, '');
    const partage = hote === 'github.com' || hote === 'huggingface.co';
    return { hote, compte: partage ? u.pathname.split('/').filter(Boolean)[0]?.toLowerCase() ?? null : null };
  } catch {
    return null;
  }
}

type Lue = Pick<Publication, 'nature' | 'contenu' | 'original' | 'bouton' | 'media' | 'sources'> & { video?: Publication['video'] };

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
  return ENTREPRISES.filter((e) =>
    lieux.some((l) => (l.compte !== null ? e.comptes.includes(l.compte) : e.hotes.some((h) => l.hote === h || l.hote.endsWith(`.${h}`))))
    || textes.some((t) => e.noms.test(t)),
  ).map((e) => e.cle);
}

/** Entreprises présentes dans ces publications, de la plus citée à la moins citée, avec leur nombre de posts. */
export function decompte(publications: readonly Lue[]): { entreprise: Entreprise; n: number }[] {
  const n = new Map<string, number>();
  for (const p of publications) for (const cle of entreprisesDe(p)) n.set(cle, (n.get(cle) ?? 0) + 1);
  return ENTREPRISES.flatMap((entreprise) => (n.has(entreprise.cle) ? [{ entreprise, n: n.get(entreprise.cle)! }] : [])).sort((a, b) => b.n - a.n);
}
