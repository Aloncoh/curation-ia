// Sujet d'une publication, pour sa couverture (décision de l'utilisateur du 2026-11-05) : avant même de lire le texte,
// on doit comprendre de quoi parle le post. Le sujet est déduit de l'adresse officielle citée (bouton, puis source) :
// un éditeur connu donne son logo et sa couleur (bibliothèque simple-icons 16.35.0, CC0 ; une marque qui a demandé son
// retrait, comme OpenAI, garde un monogramme), un dépôt GitHub sans marque connue donne son monogramme, jamais l'avatar
// de son propriétaire, souvent un visage. Le logo
// identifie le sujet ; il n'affirme aucun partenariat.
import { siAmd, siAnthropic, siApple, siBlender, siBroadcom, siClaude, siCloudflare, siCursor, siDatabricks, siDeepseek, siElevenlabs, siFigma, siGithub, siGoogle, siHuggingface, siIntel, siLg, siMeta, siMistralai, siN8n, siNotion, siNvidia, siQualcomm, siSamsung, siShopify, siSuno, siTesla, siVercel, siYoutube, type SimpleIcon } from 'simple-icons';
import type { Publication } from '@curation/contrat';
import { nomDeModele } from '../../../src/selection/modeles.ts';

export interface Sujet {
  /** Nom affiché sur la couverture : l'éditeur, ou le dépôt. */
  nom: string;
  /** Ligne secondaire : le propriétaire d'un dépôt, l'éditeur d'un produit. */
  detail: string | null;
  /** Logo vectoriel (24 × 24), ou image (avatar GitHub), ou monogramme. */
  logo: { type: 'svg'; chemin: string } | { type: 'image'; src: string } | { type: 'monogramme'; lettres: string };
  /** Couleur de la marque, base de la palette de la couverture. */
  couleur: string;
  /** Domaine du sujet : l'illustration en filigrane et l'étiquette de la couverture. */
  domaine: Domaine;
}

export type Domaine = 'puces' | 'modele' | 'code' | 'design' | 'audio' | 'appareils' | 'cloud' | 'social';

/** Domaine d'un éditeur, par son hôte ; un dépôt GitHub se classe par son nom (design ou code). */
const DOMAINE_PAR_HOTE: Record<string, Domaine> = {
  'nvidia.com': 'puces', 'amd.com': 'puces', 'intc.com': 'puces', 'intel.com': 'puces', 'qualcomm.com': 'puces', 'broadcom.com': 'puces', 'tsmc.com': 'puces',
  'samsung.com': 'appareils', 'lg.com': 'appareils', 'shopify.com': 'cloud', 'newsfilecorp.com': 'cloud', 'oracle.com': 'cloud', 'apple.com': 'appareils', 'tesla.com': 'appareils', 'microsoft.com': 'cloud',
  'aboutamazon.com': 'cloud', 'databricks.com': 'cloud', 'aws.amazon.com': 'cloud', 'blog.cloudflare.com': 'cloud', 'fb.com': 'social', 'mistral.ai': 'modele', 'blog.google': 'modele', 'openai.com': 'modele',
  'anthropic.com': 'modele', 'claude.com': 'modele', 'huggingface.co': 'modele', 'deepseek.com': 'modele', 'youtube.com': 'modele',
  // Éditeurs de modèles suivis par leur site (2026-11-17 et 2026-11-18) : sans cette ligne, leur post tombait dans « code ».
  'deepmind.google': 'modele', 'gemini.google': 'modele', 'x.ai': 'modele', 'seed.bytedance.com': 'modele', 'bfl.ai': 'modele', 'runway.com': 'modele',
  'figma.com': 'design', 'spline.design': 'design', 'blender.org': 'design', 'midjourney.com': 'design',
  'elevenlabs.io': 'audio', 'suno.com': 'audio', 'vapi.ai': 'audio',
};
const DESIGN = /design|ui|ux|frontend|figma|css|motion|anima|style|taste|brand/i;

function domaineDe(h: string, nom: string): Domaine {
  if (h === 'github.com') return DESIGN.test(nom) ? 'design' : 'code';
  return DOMAINE_PAR_HOTE[h] ?? Object.entries(DOMAINE_PAR_HOTE).find(([cle]) => h.endsWith(`.${cle}`))?.[1] ?? 'code';
}

/** `image` : logo hors bibliothèque, copié dans public/logos depuis le compte officiel de la marque. */
interface Editeur { nom: string; icone: SimpleIcon | null; couleur?: string; image?: string }

const EDITEURS: Record<string, Editeur> = {
  'anthropic.com': { nom: 'Anthropic', icone: siAnthropic, couleur: '#d97757' },
  'claude.com': { nom: 'Claude', icone: siClaude, couleur: '#d97757' },
  'github.blog': { nom: 'GitHub', icone: siGithub, couleur: '#6e40c9' },
  'figma.com': { nom: 'Figma', icone: siFigma },
  'cursor.com': { nom: 'Cursor', icone: siCursor, couleur: '#3b4cca' },
  'mistral.ai': { nom: 'Mistral AI', icone: siMistralai },
  'blog.google': { nom: 'Google', icone: siGoogle },
  'huggingface.co': { nom: 'Hugging Face', icone: siHuggingface },
  'elevenlabs.io': { nom: 'ElevenLabs', icone: siElevenlabs, couleur: '#5b5bd6' },
  'suno.com': { nom: 'Suno', icone: siSuno, couleur: '#e3407a' },
  'notion.com': { nom: 'Notion', icone: siNotion, couleur: '#4a4a55' },
  'blender.org': { nom: 'Blender', icone: siBlender },
  'n8n.io': { nom: 'n8n', icone: siN8n },
  'vercel.com': { nom: 'Vercel', icone: siVercel, couleur: '#3a3a44' },
  'cloudflare.com': { nom: 'Cloudflare', icone: siCloudflare },
  'nvidia.com': { nom: 'NVIDIA', icone: siNvidia },
  'deepseek.com': { nom: 'DeepSeek', icone: siDeepseek },
  'youtube.com': { nom: 'YouTube', icone: siYoutube },
  'openai.com': { nom: 'OpenAI', icone: null, couleur: '#10a37f' },
  // Grandes entreprises (Radar). Microsoft : logo svgl (LOGOS) ; Amazon, absent des deux bibliothèques : monogramme.
  'apple.com': { nom: 'Apple', icone: siApple, couleur: '#3a3a44' },
  'microsoft.com': { nom: 'Microsoft', icone: null, couleur: '#0078d4' },
  'aboutamazon.com': { nom: 'Amazon', icone: null, couleur: '#ff9900' },
  'amd.com': { nom: 'AMD', icone: siAmd },
  'fb.com': { nom: 'Meta', icone: siMeta },
  'tesla.com': { nom: 'Tesla', icone: siTesla },
  'intc.com': { nom: 'Intel', icone: siIntel },
  'intel.com': { nom: 'Intel', icone: siIntel },
  'samsung.com': { nom: 'Samsung', icone: siSamsung, couleur: '#1428a0' },
  'shopify.com': { nom: 'Shopify', icone: siShopify },
  // Shopify diffuse ses communiqués par Newsfile : le sujet reste Shopify (seule entreprise suivie sur ce diffuseur).
  'newsfilecorp.com': { nom: 'Shopify', icone: siShopify },
  'qualcomm.com': { nom: 'Qualcomm', icone: siQualcomm },
  'broadcom.com': { nom: 'Broadcom', icone: siBroadcom },
  'lg.com': { nom: 'LG', icone: siLg },
  'oracle.com': { nom: 'Oracle', icone: null, couleur: '#c74634' },
  'tsmc.com': { nom: 'TSMC', icone: null, couleur: '#c8102e' },
  // Avatar de l'organisation GitHub officielle splinetool (relevé le 2026-11-05) ; Vapi n'en a pas : monogramme.
  'spline.design': { nom: 'Spline', icone: null, couleur: '#7a5cff', image: '/logos/spline.webp' },
  'vapi.ai': { nom: 'Vapi', icone: null, couleur: '#14b8a6' },
  'midjourney.com': { nom: 'Midjourney', icone: null, couleur: '#4f6bed' },
  'discord.com': { nom: 'Discord', icone: null, couleur: '#5865f2' },
  'sketch.com': { nom: 'Sketch', icone: null, couleur: '#f7b500' },
  'modelcontextprotocol.io': { nom: 'Model Context Protocol', icone: null, couleur: '#3a3a44' },
  'gemini.google': { nom: 'Gemini', icone: null, couleur: '#4285f4' },
  // Éditeurs de modèles lus par leur site officiel. Google DeepMind (annonces Gemini, Genie…) : le « G » de Google.
  'deepmind.google': { nom: 'Google DeepMind', icone: siGoogle },
  'x.ai': { nom: 'xAI', icone: null },
  'seed.bytedance.com': { nom: 'ByteDance Seed', icone: null },
  'bfl.ai': { nom: 'Black Forest Labs', icone: null },
  'runway.com': { nom: 'Runway', icone: null },
  // Sources de Pulse (2026-11-05).
  'databricks.com': { nom: 'Databricks', icone: siDatabricks },
  'aws.amazon.com': { nom: 'AWS', icone: null, couleur: '#ff9900' },
};

/** Propriétaires de dépôts qui sont aussi des éditeurs connus : leur logo plutôt que leur avatar. */
const PROPRIETAIRES: Record<string, Editeur> = {
  anthropics: EDITEURS['anthropic.com']!,
  'vercel-labs': { nom: 'Vercel', icone: siVercel, couleur: '#3a3a44' },
  vercel: { nom: 'Vercel', icone: siVercel, couleur: '#3a3a44' },
  cloudflare: EDITEURS['cloudflare.com']!,
  huggingface: EDITEURS['huggingface.co']!,
  anthropic: EDITEURS['anthropic.com']!,
  openai: EDITEURS['openai.com']!,
  google: EDITEURS['blog.google']!,
  'google-gemini': { nom: 'Gemini', icone: null, couleur: '#4285f4' },
  microsoft: EDITEURS['microsoft.com']!,
  mistralai: EDITEURS['mistral.ai']!,
  figma: EDITEURS['figma.com']!,
  'n8n-io': EDITEURS['n8n.io']!,
  discord: { nom: 'Discord', icone: null, couleur: '#5865f2' },
  modelcontextprotocol: { nom: 'Model Context Protocol', icone: null, couleur: '#3a3a44' },
  github: EDITEURS['github.blog']!,
  'deepseek-ai': EDITEURS['deepseek.com']!,
  'meta-llama': EDITEURS['fb.com']!,
  facebookresearch: EDITEURS['fb.com']!,
  nvidia: EDITEURS['nvidia.com']!,
};

/** Couleur stable tirée d'un nom, pour un dépôt sans marque : jamais la même pour deux noms voisins. */
export function couleurDe(nom: string): string {
  let h = 0;
  for (const c of nom) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `hsl(${h} 62% 46%)`;
}

const monogramme = (nom: string) => nom.replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/).slice(0, 2).map((m) => m[0]!.toUpperCase()).join('') || '?';

/**
 * Logos officiels en couleur (demande de l'utilisateur du 2026-11-05 : « le vrai logo des marques »), copiés dans
 * public/logos depuis la bibliothèque svgl (svgl.app, variante claire, relevés et relus le 2026-11-05). Une marque
 * absente de svgl garde son logo simple-icons, à sa couleur. Le logo identifie le sujet ; il n'affirme aucun partenariat.
 */
const LOGOS: Record<string, string> = {
  Anthropic: 'anthropic', Apple: 'apple', Blender: 'blender', Claude: 'claude', Cloudflare: 'cloudflare', Cursor: 'cursor',
  DeepSeek: 'deepseek', Discord: 'discord', Figma: 'figma', Gemini: 'gemini', GitHub: 'github', Google: 'google',
  'Hugging Face': 'huggingface', 'Model Context Protocol': 'mcp', Meta: 'meta', Microsoft: 'microsoft', Midjourney: 'midjourney',
  'Mistral AI': 'mistral', n8n: 'n8n', Notion: 'notion', NVIDIA: 'nvidia', OpenAI: 'openai', Sketch: 'sketch', Suno: 'suno',
  Vercel: 'vercel', YouTube: 'youtube', AWS: 'aws',
};
export const logoDe = (nom: string): string | null => (LOGOS[nom] ? `/logos/${LOGOS[nom]}.svg` : null);

function depuisEditeur(e: Editeur, detail: string | null): Omit<Sujet, 'domaine'> {
  const fichier = logoDe(e.nom);
  if (fichier) return { nom: e.nom, detail, couleur: e.couleur ?? (e.icone ? `#${e.icone.hex}` : couleurDe(e.nom)), logo: { type: 'image', src: fichier } };
  if (e.image) return { nom: e.nom, detail, couleur: e.couleur ?? couleurDe(e.nom), logo: { type: 'image', src: e.image } };
  const couleur = e.couleur ?? (e.icone ? `#${e.icone.hex}` : couleurDe(e.nom));
  return { nom: e.nom, detail, couleur, logo: e.icone ? { type: 'svg', chemin: e.icone.path } : { type: 'monogramme', lettres: monogramme(e.nom) } };
}

function hote(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, '').replace(/^docs\./, '');
  } catch {
    return null;
  }
}

/** Éditeurs qui publient des modèles et des produits : leur étiquette dépend du nom annoncé. */
const MODELES_ET_PRODUITS = new Set(['OpenAI', 'Claude', 'Anthropic', 'Gemini', 'Google', 'Google DeepMind', 'Meta']);

/**
 * Étiquette de la couverture (2026-12-15) : Claude Duet, ChatGPT Wallet ou Artifacts sont des produits, pas des modèles.
 * Les autres éditeurs et les couvertures sans titre gardent l'étiquette de leur domaine.
 */
export function etiquetteDomaine(textes: { domaines: Record<Domaine, string>; produitIa: string }, sujet: Sujet, titre: string | null): string {
  return titre && MODELES_ET_PRODUITS.has(sujet.nom) && !nomDeModele(titre) ? textes.produitIa : textes.domaines[sujet.domaine];
}

/**
 * Titre de la miniature « annonce » (demande de l'utilisateur du 2026-11-19) : pour une actualité d'un éditeur de
 * modèles, le nom du produit et sa version, sinon le titre donné par la source. Une donnée, jamais un texte rédigé pour
 * l'image. null ailleurs : la couverture habituelle (logo et nom du sujet) reste.
 */
export function titreAnnonce(p: Pick<Publication, 'nature' | 'media'>, sujet: Sujet | null): string | null {
  if (!sujet || sujet.domaine !== 'modele' || p.nature !== 'actualite') return null;
  const m = p.media;
  const titre = m && (m.type === 'schema' || m.type === 'carrousel') ? m.titre.trim() : '';
  return titre || null;
}

/**
 * Produits phares reconnus au nom qui ouvre le titre du média (demande de l'utilisateur du 2026-12-15 : des images pour
 * Muse, ChatGPT et Claude « comme tu as fait pour les gemini »). Ancré au début : « Vercel MCP » pour Claude reste à Vercel.
 */
const PRODUITS_PHARES: readonly [RegExp, string][] = [
  [/^(?:meta(?:['’]s)?\s+)?muse\b/i, 'fb.com'],
  [/^(?:openai(?:['’]s)?\s+)?(?:chatgpt|gpt-?\s?\d|codex|dots)\b/i, 'openai.com'],
  [/^(?:anthropic(?:['’]s)?\s+)?claude\b/i, 'claude.com'],
  [/^(?:google(?:['’]s)?\s+)?gemini\b/i, 'gemini.google'],
];

/**
 * Sujet d'une publication, ou null (une sélection montre sa mosaïque, pas un sujet unique). Une actualité sur un produit
 * phare racontée par un autre site (TechCrunch, AWS, le communiqué de Meta) prend le logo du produit et la miniature
 * « annonce » ; la source citée dans le post ne change pas. Un éditeur de modèles déjà reconnu garde son nom, dont
 * dépendent les sujets suivis.
 */
export function sujetDe(p: Pick<Publication, 'bouton' | 'sources' | 'nature'> & Partial<Pick<Publication, 'media'>>): Sujet | null {
  if (p.nature === 'selection') return null;
  const sujet = sujetDeLAdresse(p.bouton?.url ?? p.sources.documents.find((d) => d.url)?.url ?? null);
  if (p.nature !== 'actualite' || sujet?.domaine === 'modele') return sujet;
  const titre = p.media && (p.media.type === 'schema' || p.media.type === 'carrousel') ? p.media.titre.trim() : '';
  const produit = PRODUITS_PHARES.find(([motif]) => motif.test(titre));
  return produit ? { ...depuisEditeur(EDITEURS[produit[1]]!, null), domaine: 'modele' } : sujet;
}

/** Sujet déduit d'une adresse officielle seule (face à face : la source citée de chaque modèle). */
export function sujetDeLAdresse(url: string | null): Sujet | null {
  if (!url) return null;
  const h = hote(url);
  if (!h) return null;
  if (h === 'github.com') {
    const [proprietaire, depot, type, , ...chemin] = new URL(url).pathname.split('/').filter(Boolean);
    if (!proprietaire) return null;
    const connu = PROPRIETAIRES[proprietaire.toLowerCase()];
    // Un skill dans un sous-dossier (`/tree/main/skills/frontend-design`) : son nom, pas celui du dépôt.
    const nomDepot = (type === 'tree' || type === 'blob') && chemin.length ? chemin.at(-1)! : depot ?? proprietaire;
    if (connu) return { ...depuisEditeur(connu, `${connu.nom} · GitHub`), nom: nomDepot, domaine: domaineDe(h, nomDepot) };
    // Pas d'avatar du propriétaire : c'est souvent un visage (décision de l'utilisateur du 2026-11-05, « enlève les
    // visages »). Le vrai logo de la plateforme qui l'héberge (demande du 2026-11-05) ; le nom du dépôt nomme le sujet.
    return { nom: nomDepot, detail: `${proprietaire} · GitHub`, couleur: '#24292f', logo: { type: 'image', src: logoDe('GitHub')! }, domaine: domaineDe(h, nomDepot) };
  }
  const editeur = EDITEURS[h] ?? Object.entries(EDITEURS).find(([cle]) => h.endsWith(`.${cle}`))?.[1];
  const domaine = domaineDe(h, '');
  return editeur ? { ...depuisEditeur(editeur, null), domaine } : { nom: h, detail: null, couleur: couleurDe(h), logo: { type: 'monogramme', lettres: monogramme(h) }, domaine };
}
