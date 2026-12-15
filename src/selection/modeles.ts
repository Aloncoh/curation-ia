// Annonces de modèles en tête de file (demande du 2026-12-07, « Oui, priorise »). Les sorties de modèles attendaient
// derrière les versions d'outils (Claude Code, ollama, SDK) : la file ne connaissait que la date et le nombre de sources,
// et le plafond de chaque passage l'arrêtait avant elles. Ce n'est qu'un ordre d'examen : la sélection, la règle d'âge,
// le contrôle mot pour mot et le plafond de dépense restent les mêmes ; rien n'est publié pour autant.

const FAMILLES = '(?:claude\\s+)?(?:opus|sonnet|haiku|fable|mythos|gemini|gemma|medgemma|gpt|grok|llama|mistral|magistral|devstral|deepseek|qwen|kimi|glm|minimax|nemotron|phi|olmo|molmo|ergo|seedance|seedream|flux|magi|muse (?:ember|spark|glimmer))[\\s-]*(?:v|[a-z])?\\d';
/** Famille de modèle suivie d'un numéro de version : « Gemini 4 Neon », « GPT-6.2 Astra », « Qwen4-35B »… */
const VERSIONNE = new RegExp(`\\b${FAMILLES}`, 'i');
/** Le titre commence par le modèle, au plus après un mot (« NVIDIA Nemotron 4 », « Qwen/Qwen4-35B-A3B »). */
const EN_TETE = new RegExp(`^(?:[\\w.-]+[\\s/])?${FAMILLES}`, 'i');
const VERBE = /\b(?:introducing|announcing|announces|meet|welcome|releases?|released|launch(?:es|ed)?|unveils?|debuts?|now available|is (?:here|live|out))\b/i;
/** Annonce d'un modèle sans famille connue : « Introducing Arcus, a new frontier model ». */
const ANNONCE = new RegExp(`${VERBE.source}.*\\bmodels?\\b`, 'i');
/** Ni incidents, ni tutoriels, ni comparatifs, ni opinions, ni usages d'un modèle : ce ne sont pas des sorties. */
const EXCLU = /\b(?:elevated errors?|errors? (?:for|with|on|in)|degraded|outage|incident|how to|how we|guide|tutorial|vs\.?|versus|builders|tips|things you didn|best ways|should|solves|demonstrat\w*|distill\w*|(?:pricing|business|maturity) model)\b/i;

/** Sortie d'un modèle : un modèle versionné en tête du titre ou annoncé par un verbe de lancement. */
export function annonceModele(titre: string): boolean {
  if (EXCLU.test(titre)) return false;
  return EN_TETE.test(titre) || (VERSIONNE.test(titre) && VERBE.test(titre)) || ANNONCE.test(titre);
}

// Produits phares (demande du 2026-12-07, « parle de chatgpt avec post de chat gpt dot aussi ») : un lancement dans
// ChatGPT, Codex, Claude ou Gemini (Dots dans ChatGPT Plus) compte autant qu'une sortie de modèle.
// Muse, l'agent personnel de Meta, ajouté le 2026-12-15 (« y'a aussi muse »).
const PRODUITS = '(?:chatgpt|codex|dots|sora|claude|gemini|notebooklm|copilot|grok|meta ai|muse)';
const VERBE_PRODUIT = new RegExp(`\\b(?:${VERBE.source.slice(5, -3)}|rolls? out|rolling out|bringing|brings?|arrives?|comes to|coming to|expands?|dropped)\\b`, 'i');
/** Le verbe précède le produit (« OpenAI rolls out Dots agent to ChatGPT Plus ») ou le produit ouvre le titre. */
const LANCE_PRODUIT = new RegExp(`${VERBE_PRODUIT.source}.*\\b${PRODUITS}\\b`, 'i');
const PRODUIT_LANCE = new RegExp(`^(?:[\\w.'’-]+\\s)?${PRODUITS}\\b.*${VERBE_PRODUIT.source}`, 'i');

/** Lancement dans un produit phare : « Bringing dots to more people in ChatGPT ». */
export function annonceProduit(titre: string): boolean {
  if (EXCLU.test(titre)) return false;
  return LANCE_PRODUIT.test(titre) || PRODUIT_LANCE.test(titre);
}

/**
 * Fenêtre de la priorité (correctif du 2026-12-09) : seules les annonces vues depuis 7 jours au plus passent en tête. Sans
 * elle, des annonces vues 3 à 6 semaines plus tôt remplissaient le lot. Plus large que celle du tri (3 jours) pour
 * rattraper une sortie de modèle que le plafond de dépense a laissée en attente quelques jours ; mesure du 2026-12-09 :
 * 6 annonces non examinées sur 7 jours (Qwen 4, MedGemma 2, Nemotron 4…), autant sur 14, 12 sur 30.
 */
export const FENETRE_PRIORITE_JOURS = 7;

/**
 * Tri stable : les lignes déjà engagées (`deja`) gardent la tête, puis les annonces de modèles et de produits phares encore admissibles par
 * leur âge, puis le reste, chaque groupe dans l'ordre reçu.
 */
export function prioriserModeles<T>(lignes: readonly T[], o: { titre: (l: T) => string; deja: (l: T) => boolean; admissible: (l: T) => boolean }): T[] {
  const deja: T[] = [];
  const modeles: T[] = [];
  const reste: T[] = [];
  for (const l of lignes) {
    if (o.deja(l)) deja.push(l);
    else if (o.admissible(l) && (annonceModele(o.titre(l)) || annonceProduit(o.titre(l)))) modeles.push(l);
    else reste.push(l);
  }
  return [...deja, ...modeles, ...reste];
}

/** Le nom désigne-t-il un modèle (« GPT-6.3 Astra », « Muse Ember ») plutôt qu'un produit (« Claude Duet », « ChatGPT Wallet ») ? */
export const nomDeModele = (nom: string): boolean => VERSIONNE.test(nom) || /\bmuse (?:ember|spark|wonder|glimmer)\b/i.test(nom);
