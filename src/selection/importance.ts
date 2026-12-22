// Ordre d'examen de la file de rédaction (2026-12-11, ADR 0024 ; audit docs/audit-decouverte-2026-12-09.md). La rédaction
// n'examine qu'un lot par cycle, plafonné par le budget : sur 7 jours, 11 % des actualités collectées avaient été lues,
// et un même événement repris par trois sources occupait trois places. Ce module décide seulement de l'ORDRE, par du
// code, sans appel au modèle :
//   1. regroupe les titres qui parlent du même événement et n'en garde qu'un en tête (la source officielle d'abord) ;
//   2. note chaque événement (formule ci-dessous, documentée : ce n'est ni un vote ni une mesure de qualité) ;
//   3. applique des quotas par entreprise et par source dans chaque lot, pour ne pas dépendre de quelques acteurs.
// Rien n'est écarté : un titre non retenu reste dans la file, plus loin. La sélection, le contrôle mot pour mot et le
// plafond de dépense ne changent pas.
import { annonceModele, annonceProduit } from './modeles.ts';

/** Points de la formule. Versionnés ici : tout changement se voit dans l'historique. */
export const POINTS = {
  modele: 6,
  produitPhare: 5,
  fonctionnalite: 2,
  sourceOfficielle: 2,
  /** Par source indépendante de plus qui rapporte le même événement, au plus `corroborationMax` sources comptées. */
  corroboration: 1.5,
  corroborationMax: 3,
  choisiParTri: 2,
  /** Signalé par une lettre de veille (TLDR AI) : un choix éditorial externe, même quand le titre ne dit rien (« HappyWan (Website) »). */
  signalEditorial: 3,
  /** Levée de fonds, rachat, partenariat (priorité 2 : actualités de l'industrie). */
  industrie: 2,
  creationIndependante: 1,
  /** Le titre parle d'IA (vocabulaire court) : sans lui, une annonce générale d'un grand éditeur (base de données, messagerie) passait devant. */
  ia: 2,
  /**
   * « X now available on <plateforme> » : la distribution d'un modèle chez un revendeur n'est pas sa sortie. Regroupée
   * avec l'annonce officielle quand elle existe ; seule, elle reste le seul signal de ce modèle et garde ces points.
   */
  distributionSeule: 3,
  /** Page vue par un plan de site : son titre est un nom de page, sa date une date de modification. */
  modeleParPlan: 2,
  versionCorrective: -3,
  incident: -5,
  promotionnel: -3,
} as const;

/** Quotas d'un lot : au plus tant de sujets par entreprise et par source, tant qu'il reste d'autres candidats. */
/** Score à partir duquel une annonce en attente depuis plus d'un jour est rattrapée (contrôle des annonces manquées). */
export const SEUIL_RATTRAPAGE = 6;
/** Points propres au contrôle des annonces manquées et aux places de marché (2026-12-11). */
export const POINTS_CONTROLE = {
  /** Modèle référencé par une place de marché (OpenRouter) : par construction une sortie de modèle, vue sans la presse. */
  sortieReferencee: 4,
  /** Annonce importante toujours non examinée plus de 24 h après sa détection. */
  rattrapage: 3,
} as const;

export const QUOTAS = { parEntreprise: 4, parSource: 3 } as const;

const FAMILLE = /\b(claude|opus|sonnet|haiku|fable|mythos|gemini|gemma|medgemma|gpt|grok|llama|mistral|magistral|devstral|deepseek|qwen|kimi|glm|minimax|nemotron|phi|olmo|molmo|ergo|seedance|seedream|flux|magi|muse (?:ember|spark|glimmer)|nano banana|wan|kling|sora|veo|imagen|codex|whisper|transcribe)[\s-]*((?:v|[a-z])?\d+(?:\.\d+)*)(?:[\s-]+([a-z][\w]*))?/i;
const MOTS_VIDES = new Set(['the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'on', 'for', 'with', 'is', 'are', 'now', 'new', 'our', 'its', 'by', 'at', 'from', 'your', 'you', 'how', 'what', 'why', 'we', 'it', 'as', 'this', 'that', 'most', 'more', 'introducing', 'announcing', 'announces', 'available', 'launch', 'launches', 'launched', 'release', 'released', 'releases', 'unveils', 'meet', 'here', 'via', 'adds', 'gets', 'brings', 'bringing']);
/** Mot de liaison, de statut ou de plateforme qui suit un numéro de modèle : jamais un nom de code. */
const PAS_UN_NOM = new Set(['is', 'in', 'on', 'now', 'and', 'for', 'with', 'to', 'at', 'available', 'released', 'launches', 'model', 'models', 'api', 'beta', 'preview', 'open', 'weights', 'the', 'a', 'has', 'gets', 'comes', 'arrives', 'vs', 'by', 'from', 'support', 'update', 'live']);

const DISTRIBUTION = /\b(?:now|is|are)\s+(?:generally\s+)?(?:available|live)\s+(?:for free\s+)?(?:in stealth\s+)?(?:for free\s+)?(?:on|in|via|through)\s+\S/i;
const IA = /\b(?:ai|llms?|gpt[\w.-]*|chatgpt|claude|anthropic|openai|gemini|gemma|mistral|deepseek|qwen|kimi|grok|llama|muse|codex|agents?|agentic|mcp|rag|diffusion|inference|fine-?tun\w*|embeddings?|neural|machine learning|copilot|hugging ?face|multimodal|models?|chatbots?|prompts?|skills?|robot\w*|humanoid|gpus?|text-to-\w+|speech|voice|benchmarks?)\b/i;
const INDUSTRIE = /\b(?:raises?|raised|funding|valuation|series [a-h]|acquires?|acquisition|acquired|partnership|partners? with|\$\d+(?:\.\d+)?\s?(?:[bm]|billion|million))\b/i;
const INCIDENT = /\b(?:elevated errors?|degraded|outage|incident|investigating|partial(?:ly)? (?:outage|degraded)|latency|redeploying|maintenance)\b/i;
const FONCTION = /\b(?:introducing|announcing|now available|generally available|ga|public preview|in beta|beta|launch(?:es|ed)?|rolls? out|rolling out|new feature|now supports?|adds? support|open[- ]sourc\w+|open weights)\b/i;
const PROMO = /\b(?:top \d+|\d+ (?:best|ways|tips|reasons|things)|best \w+ (?:tools|apps)|ultimate guide|webinar|case study|customer story|how .* uses?|sponsored|giveaway|black friday|discount|coupon)\b/i;
const CORRECTIVE = /\bv?\d+\.\d+\.(?:[1-9]\d*)(?:[-+.\w]*)?$/;
const INDEPENDANT = /^(?:show hn\b|i built\b|introducing my\b)/i;

const ENTREPRISES: readonly [string, RegExp][] = [
  ['openai', /\b(?:openai|chatgpt|codex|gpt-?\d|sora|dots)\b/i],
  ['anthropic', /\b(?:anthropic|claude|opus|sonnet|haiku|fable)\b/i],
  ['google', /\b(?:google|gemini|gemma|medgemma|deepmind|notebooklm|veo|imagen|nano banana|chrome|android)\b/i],
  ['microsoft', /\b(?:microsoft|azure|copilot|mai-\w+|phi-?\d|github)\b/i],
  ['amazon', /\b(?:amazon|aws|bedrock|agentcore|trainium|ergo)\b/i],
  ['meta', /\b(?:meta|llama|muse)\b/i],
  ['nvidia', /\b(?:nvidia|nemotron)\b/i],
  ['apple', /\b(?:apple|siri)\b/i],
  ['xai', /\b(?:xai|grok)\b/i],
  ['mistral', /\b(?:mistral|magistral|devstral)\b/i],
  ['alibaba', /\b(?:alibaba|qwen|wan)\b/i],
  ['deepseek', /\bdeepseek\b/i],
  ['minimax', /\bminimax\b/i],
  ['moonshot', /\b(?:moonshot|kimi)\b/i],
  ['zhipu', /\b(?:z\.ai|zhipu|glm)\b/i],
  ['bytedance', /\b(?:bytedance|seedance|seedream|doubao)\b/i],
  ['cohere', /\bcohere\b/i],
];

export interface Sujet {
  id: number;
  titre: string;
  /** Identifiant de la source principale (`feed:openai-news`…) ; null si inconnu. */
  sourceId: string | null;
  /** Source officielle de l'éditeur (flux ou versions sans attribution externe). */
  officielle: boolean;
  /** Document venu d'un plan de site (titre tiré de l'adresse, date de modification seulement). */
  plan?: boolean;
  /** Document signalé par une lettre de veille (source `lettre`). */
  signale?: boolean;
  /** Sources distinctes déjà rattachées à cette actualité par la collecte (1 par défaut). */
  sources?: number;
  /** Modèle référencé par une place de marché (source `openrouter_models`). */
  reference?: boolean;
  /** Détectée depuis plus de 24 h et toujours pas examinée. */
  enRetard?: boolean;
}

/** Entreprise dont parle un titre, d'après une courte liste de noms ; sinon la source, pour que le quota s'applique quand même. */
export function entrepriseDe(titre: string, sourceId: string | null): string {
  for (const [nom, motif] of ENTREPRISES) if (motif.test(titre)) return nom;
  return sourceId ? `source:${sourceId}` : 'inconnue';
}

/** Modèle versionné nommé par un titre (« gemini 4 hydrogen », « gpt 6.1 terra », « qwen 4 ») ; null sinon. */
export function cleModele(titre: string): string | null {
  const m = FAMILLE.exec(titre);
  if (!m) return null;
  const nom = m[3]?.toLowerCase();
  return [m[1]!.toLowerCase(), m[2]!.toLowerCase(), nom && !PAS_UN_NOM.has(nom) ? nom : null].filter(Boolean).join(' ');
}

const motsUtiles = (titre: string): Set<string> =>
  new Set(titre.toLowerCase().replace(/[’']s\b/g, '').split(/[^a-z0-9.+]+/).filter((w) => (w.length >= 3 || /\d/.test(w)) && !MOTS_VIDES.has(w)));

/** Deux titres parlent du même événement : même modèle versionné, ou au moins 60 % de mots utiles communs (Jaccard). */
export function memeEvenement(a: string, b: string): boolean {
  const ka = cleModele(a);
  const kb = cleModele(b);
  if (ka && kb) return ka === kb || ka.startsWith(`${kb} `) || kb.startsWith(`${ka} `);
  const ma = motsUtiles(a);
  const mb = motsUtiles(b);
  if (ma.size < 3 || mb.size < 3) return false;
  let communs = 0;
  for (const w of ma) if (mb.has(w)) communs++;
  return communs / (ma.size + mb.size - communs) >= 0.6;
}

/** Conversion ou quantification d'un modèle existant (GGUF, NVFP4…) : une redistribution, pas une sortie. */
const CONVERSION = /(?:^|[-_ /.])(?:gguf|awq|nvfp4|fp8|int[48]|[48]-?bit|mlx|quantized|onnx|exl[23])(?:$|[-_ /.])/i;

/**
 * Pages de lancement d'un produit phare suivies une par une (2026-12-22). Leur titre est tiré de l'adresse (« Claude 3d builds ») :
 * sans verbe ni numéro de modèle, l'annonce passait derrière des notes techniques mineures.
 */
const PAGES_DE_LANCEMENT = new Set(['feed:claude-3d-builds']);

export interface Note { score: number; raisons: string[] }

/** Note d'un sujet. `sources` : nombre de sources distinctes qui rapportent le même événement (lui compris). */
export function noter(s: Sujet, o: { sources: number; choisiParTri?: boolean }): Note {
  const raisons: string[] = [];
  let score = 0;
  const plus = (points: number, raison: string) => { score += points; raisons.push(`${raison} ${points > 0 ? '+' : ''}${points}`); };
  const distribution = DISTRIBUTION.test(s.titre);
  const ia = IA.test(s.titre) || cleModele(s.titre) !== null;
  if (INCIDENT.test(s.titre) || /status$/.test(s.sourceId ?? '')) plus(POINTS.incident, 'incident');
  else if (distribution) { if (cleModele(s.titre)) plus(POINTS.distributionSeule, 'modèle signalé par sa seule distribution'); }
  else if (PAGES_DE_LANCEMENT.has(s.sourceId ?? '')) plus(POINTS.produitPhare, 'page de lancement d’un produit phare');
  else if (s.plan) { if (cleModele(s.titre)) plus(POINTS.modeleParPlan, 'page de modèle vue par un plan de site'); }
  else if (annonceModele(s.titre) && !CONVERSION.test(s.titre)) plus(POINTS.modele, 'sortie de modèle');
  else if (annonceProduit(s.titre)) plus(POINTS.produitPhare, 'produit phare');
  else if (ia && FONCTION.test(s.titre)) plus(POINTS.fonctionnalite, 'fonctionnalité ou lancement');
  if (s.reference && !distribution) plus(POINTS_CONTROLE.sortieReferencee, 'modèle référencé par une place de marché');
  if (ia && !s.plan) plus(POINTS.ia, 'parle d’IA');
  if (s.signale) plus(POINTS.signalEditorial, 'signalé par une lettre de veille');
  if (INDUSTRIE.test(s.titre) && !distribution) plus(POINTS.industrie, 'levée de fonds, rachat ou partenariat');
  if (PROMO.test(s.titre)) plus(POINTS.promotionnel, 'article promotionnel ou générique');
  if (s.sourceId?.startsWith('github-releases:') && CORRECTIVE.test(s.titre.trim())) plus(POINTS.versionCorrective, 'version corrective');
  if (s.officielle && !distribution) plus(POINTS.sourceOfficielle, 'source officielle');
  if (INDEPENDANT.test(s.titre)) plus(POINTS.creationIndependante, 'création indépendante');
  const autres = Math.min(Math.max(o.sources - 1, 0), POINTS.corroborationMax);
  if (autres > 0) plus(autres * POINTS.corroboration, `${autres} autre(s) source(s)`);
  if (o.choisiParTri) plus(POINTS.choisiParTri, 'retenu par le tri des titres');
  // Rattrapage : seule une annonce déjà importante est remontée ; une actualité mineure en retard reste à sa place.
  if (s.enRetard && score >= SEUIL_RATTRAPAGE) plus(POINTS_CONTROLE.rattrapage, 'en attente depuis plus d’un jour');
  return { score, raisons };
}

export interface Evenement<T> { tete: T; doublons: T[]; note: Note; entreprise: string }

/**
 * Regroupe les sujets par événement et note chaque groupe. La tête du groupe est la source officielle qui ne parle pas de
 * distribution, sinon le premier dans l'ordre reçu. Les autres sont des doublons : gardés, examinés plus tard.
 */
export function regrouper<T>(lignes: readonly T[], lire: (l: T) => Sujet, choisis: ReadonlySet<number> = new Set()): Evenement<T>[] {
  const groupes: { membres: T[]; sujets: Sujet[] }[] = [];
  for (const l of lignes) {
    const s = lire(l);
    const g = groupes.find((x) => x.sujets.some((y) => memeEvenement(y.titre, s.titre)));
    if (g) { g.membres.push(l); g.sujets.push(s); } else groupes.push({ membres: [l], sujets: [s] });
  }
  return groupes.map((g) => {
    const rang = (s: Sujet) => (s.officielle ? 0 : 1) + (DISTRIBUTION.test(s.titre) ? 2 : 0);
    let i = 0;
    g.sujets.forEach((s, k) => { if (rang(s) < rang(g.sujets[i]!)) i = k; });
    const tete = g.sujets[i]!;
    const sources = Math.max(new Set(g.sujets.map((s) => s.sourceId ?? `?${s.id}`)).size, ...g.sujets.map((s) => s.sources ?? 1));
    return {
      tete: g.membres[i]!,
      doublons: g.membres.filter((_, k) => k !== i),
      note: noter(tete, { sources, choisiParTri: g.sujets.some((s) => choisis.has(s.id)) }),
      entreprise: entrepriseDe(tete.titre, tete.sourceId),
    };
  });
}

/**
 * Ordre d'examen : les lignes déjà engagées (`deja`) gardent la tête ; puis les événements récents (`admissible`), du
 * mieux noté au moins bien noté (à note égale, l'ordre reçu), avec les quotas par lot ; puis leurs doublons ; puis le
 * reste dans l'ordre reçu. `lot` : taille d'un lot de rédaction.
 */
export function ordonnerParImportance<T>(lignes: readonly T[], o: {
  lire: (l: T) => Sujet;
  deja: (l: T) => boolean;
  admissible: (l: T) => boolean;
  lot: number;
  choisis?: ReadonlySet<number>;
  quotas?: { parEntreprise: number; parSource: number };
}): T[] {
  const quotas = o.quotas ?? QUOTAS;
  const deja = lignes.filter(o.deja);
  const recents = lignes.filter((l) => !o.deja(l) && o.admissible(l));
  const reste = lignes.filter((l) => !o.deja(l) && !o.admissible(l));
  const evenements = regrouper(recents, o.lire, o.choisis)
    .map((e, i) => ({ e, i }))
    .sort((a, b) => b.e.note.score - a.e.note.score || a.i - b.i)
    .map((x) => x.e);
  // Quotas par lot : un événement en trop pour son entreprise ou sa source attend le lot suivant.
  const ordre: T[] = [];
  let attente = evenements;
  while (attente.length > 0) {
    const parEntreprise = new Map<string, number>();
    const parSource = new Map<string, number>();
    const reportes: Evenement<T>[] = [];
    let pris = 0;
    for (const e of attente) {
      const source = o.lire(e.tete).sourceId ?? '?';
      if (pris >= o.lot || (parEntreprise.get(e.entreprise) ?? 0) >= quotas.parEntreprise || (parSource.get(source) ?? 0) >= quotas.parSource) { reportes.push(e); continue; }
      parEntreprise.set(e.entreprise, (parEntreprise.get(e.entreprise) ?? 0) + 1);
      parSource.set(source, (parSource.get(source) ?? 0) + 1);
      ordre.push(e.tete);
      pris++;
    }
    if (pris === 0) { ordre.push(...reportes.map((e) => e.tete)); break; }
    attente = reportes;
  }
  return [...deja, ...ordre, ...evenements.flatMap((e) => e.doublons), ...reste];
}
