// Contrôles déterministes d'un brouillon. Ils détectent des écarts ; ils ne prouvent pas qu'une affirmation est vraie.
// Le soutien, le contexte, les indices et les contradictions sont des heuristiques : un brouillon qui les passe reste « contrôlé automatiquement ».
import { contientMotPourMot, nombresDe, normaliserEspaces } from '../maquette/data.ts';
import type { Brouillon } from './schemas.ts';
import { capturesIncompatibles, contradictions, valeursDe } from './valeurs.ts';

export const LIBELLE_CONTROLE = 'Contrôlé automatiquement — citations retrouvées, exactitude non garantie';

/** Média impossible à construire : le brouillon est rejeté au lieu de rester à vérifier (docs/agents-editoriaux.md §6). */
export const CODES_BLOQUANTS = new Set(['media_non_conforme']);

export interface Controle {
  champ: string;
  code: string;
  detail?: string;
  /** Champ retiré par l'élagage : l'écart n'est plus publié (recontrole.ts). */
  retire?: boolean;
}

export interface ContexteControle {
  typeInformation?: string;
  /** Nom à retrouver dans l'accroche : celui du catalogue, sinon celui relevé à la qualification. */
  produit?: string | null;
  /** Le catalogue est connu sans le modèle : son nom n'a pas à figurer dans la capture. */
  produitCatalogue?: boolean;
  dateAnnonce?: string | null;
  autresCaptures?: string[];
  /** Nom de la source (« Figma, notes de version ») : un journal officiel atteste le nom de son produit sans le répéter. */
  source?: string;
  /**
   * Contenu externe (presse, vidéo d'un créateur, article signalé sur Hacker News ; 2026-11-05) : jamais une confirmation
   * primaire ; la description doit attribuer ce qu'elle rapporte (« according to… », « reports »).
   */
  externe?: string | null;
  /**
   * Comparatif de modèles (2026-11-18, consignes s7) : le site ne teste rien, chaque résultat et chaque jugement reste
   * attribué à l'auteur de la comparaison, et au moins un résultat mesuré est repris avec ses conditions.
   */
  comparatif?: boolean;
}

export interface DiapositiveResolue {
  champ: string;
  libelle: string;
  texte: string;
}

// Liste anti-sensationnalisme, version 1 (docs/agents-editoriaux.md §6).
const SENSATIONNEL = /révolutionnaire|incroyable|époustouflant|hallucinant|game changer|tout change|vous n['’]allez pas croire|ce que personne ne vous dit|\bchoc\b|revolutionary|incredible|mind-blowing|insane|groundbreaking|changes everything|you won['’]t believe|nobody tells you/i;
const SIGLES = new Set(['API', 'MCP', 'SDK', 'CLI', 'IA', 'AI', 'GPU', 'CPU', 'LLM', 'GPT', 'RAG', 'SQL', 'RSS', 'HTTP', 'JSON', 'URL', 'UI', 'UX', '3D', 'PDF', 'DOCX', 'XLSX', 'CSV', 'HTML', 'CSS', 'PNG', 'JPG', 'SVG', 'MP3', 'MP4']);
export const NUANCE_SOURCE = /\b(?:not|never|only|except|unless|may|might|preview|beta|experimental|limited|deprecated|coming soon|planned)\b|n[’']t\b/i;
/**
 * Tournures qui contiennent un mot de réserve sans rien restreindre (2026-12-13) : un rang (« behind only X », « second
 * only to X »), une petite quantité (« only ~4k tokens »), « not only … but ». Relevées sur les posts de comparaison
 * retenus à tort (GPT-6.3 Astra, 16 écarts sur 28). Elles sont neutralisées avant de chercher une réserve.
 */
const FAUSSE_RESERVE = /\b(?:second|behind|trail(?:s|ing)?|beaten|topped|surpassed|outperformed) only\b|\bonly (?:to|behind)\b|\bonly\s+[~≈$€£]?\d[\d.,]*\s?[kKmM%]?\b|\bnot only\b/gi;
const FIN_DE_PHRASE = /[.!?]["”’)\]]?\s+(?=[\p{Lu}\p{N}“"(\[])/gu;
/**
 * Vrai si la source porte une réserve près du passage cité. Avant le passage, on ne remonte pas au-delà du début de sa
 * phrase : la réserve d'une phrase précédente porte sur autre chose (« If a test won't run… » avant un score). Après le
 * passage, on garde la fenêtre entière : une réserve suit souvent l'affirmation (« … Not available on Windows. »).
 */
export function reserveProche(texte: string, passage: string, fenetre = 120): boolean {
  const i = texte.indexOf(passage);
  if (i < 0) return NUANCE_SOURCE.test(passage.replace(FAUSSE_RESERVE, ' '));
  const avant = texte.slice(Math.max(0, i - fenetre), i);
  let debut = 0;
  for (const m of avant.matchAll(FIN_DE_PHRASE)) debut = m.index + m[0].length;
  const autour = avant.slice(debut) + texte.slice(i, i + passage.length + fenetre);
  return NUANCE_SOURCE.test(autour.replace(FAUSSE_RESERVE, ' '));
}
// Bornes Unicode : `\b` ignore les lettres accentuées, « limité » n'y serait jamais reconnu.
export const NUANCE_TEXTE = /(?<![\p{L}\p{N}])(?:(?:ne|pas|jamais|seulement|uniquement|sauf|peut|peuvent|pourrait|sans|préversion|bêta|expérimentale?s?|expérimentaux|limitée?s?|restreinte?s?|indisponibles?|bientôt|prévue?s?|selon|not|never|only|except|unless|may|might|can|could|without|preview|beta|experimental|limited|restricted|unavailable|soon|planned|requires?|according|no|none|nothing|nor|cannot|instead|if|depending|depends)(?![\p{L}\p{N}])|n['’])|n['’]t(?![\p{L}\p{N}])/iu;
// Heuristiques : elles repèrent un passage hors sujet, elles ne prouvent pas que le coût ou l'accès annoncé est exact.
const INDICE_COUT = /[$€£]\s?\d|\d\s?(?:[$€£]|usd\b|eur\b|dollars?\b|euros?\b)|\bfree\b|\bgratuit\w*|\bno cost\b|\bpric\w*|\bcosts?\b|\bpaid\b|\bplans?\b|\btiers?\b|\bsubscri\w*|\bcredits?\b|\bbilling\b/i;
const GRATUITE = /\bfree\b|\bgratuit\w*|\bno cost\b|\bsans frais\b/i;
const INDICE_ACCES = /https?:\/\/|\b(?:available|access|download\w*|install\w*|sign[- ]?up|waitlist|rolling out|preview|beta|github|npm|pip|marketplace|disponible\w*|accès)\b/i;
export const ATTRIBUTION = /\bselon\b|d['’]après|\baffirme\b|\brevendique\b|\bindique\b|\bannonce (?:que|une?|l[ea]s?|des|son|sa|ses)\b|\baccording to\b|\bclaims?\b|\bsays\b|\breports?\b/i;
// Un pourcentage seul peut être une remise ou une part d'écran : seule une comparaison compte comme une performance.
export const PERFORMANCE = /\bbenchmarks?\b|\bscores?\b|\bfois plus\b|\d\s*%\s*(?:de\s+)?(?:plus|moins|mieux)\b|\d\s*x\s+plus\b|\btimes (?:faster|better|more)\b|\d\s*%\s*(?:faster|better|more|less|fewer)\b|\d\s*x\s+(?:faster|better|more)\b/i;
const SUPERLATIF = /\b(?:l[ea]s?|du|des) (?:plus|meilleur\w*)\b|\bmeilleur\w*|\bplus (?:rapide|puissant|précis|performant|fiable)\w*|\bfois plus\b|\b\d+\s*(?:%|fois)|\bleader\b|\bn°\s*1\b|\b(?:the )?(?:best(?! practices?\b)|fastest|most (?:powerful|accurate|reliable))\b|\bleading\b|\bnumber one\b|#1\b|\b\d+\s*x (?:faster|better)\b/i;
// Comparatif de modèles : un classement ou un jugement entre modèles appartient à l'auteur de la comparaison.
export const VERDICT = /\b(?:wins?|winner|beats?|outperforms?|outperformed|surpass\w*|(?:better|worse|faster|slower|cheaper|stronger|weaker) than|ahead of|behind|superior|inferior|tops|leads|lags|l['’]emporte|devance|surpasse|bat|meilleur que|moins bon que|plus (?:rapide|lent|cher) que)\b/i;
// V1 : analyse documentaire seule. Un texte rédigé ne raconte pas un essai qui n'a pas eu lieu (SPEC §7.8).
export const ESSAI_REVENDIQUE = /\b(?:nous avons|j['’]ai|on a)\s+(?:test|essay|mesur|obtenu|constaté)\w*|\b(?:testée?s?|essayée?s?) par (?:nos|notre|nous|la plateforme)\b|\b(?:d['’]après|selon) (?:nos|notre) (?:tests?|essais?|mesures?)\b|\b(?:we|I) (?:tested|tried|measured|benchmarked)\b|\btested by (?:us|our team|the platform)\b|\b(?:according to|in) our (?:tests?|testing|measurements?)\b/i;
/** Types jamais publiables comme un fait : ils passent toujours en relecture. */
const TYPES_A_RELIRE = ['non_confirmee', 'opinion', 'temoignage'];
/** Au-delà, un passage cesse d'être une citation et devient une reprise de la source. */
export const LONGUEUR_MAX_PASSAGE = 300;
const REPERES_MAX = 3;
export const LONGUEUR_MAX_REPERE = 64;
/** Autant de mots consécutifs repris de la capture dans un texte rédigé : une copie, pas une synthèse. */
const MOTS_DE_COPIE = 8;
const MOTS_VIDES = new Set(['the', 'and', 'for', 'with', 'new', 'now', 'you', 'your', 'our', 'from', 'how', 'why', 'what', 'into', 'les', 'des', 'une', 'pour', 'avec', 'dans', 'sur', 'nos', 'vos']);
/** Libellés des diapositives, inscrits sur l'image : en anglais (décision de l'utilisateur du 2026-11-03). */
const LIBELLES_CHAMPS = { accroche: 'Headline', nouveaute: 'What’s new', ce_que_ca_permet: 'What it enables', pour_qui: 'Who it’s for', exemple_usage: 'Example use', acces: 'Getting started', prerequis: 'Requirements', cout: 'Cost', limites_connues: 'Known limits' } as const;

const JOUR_PARIS = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' });

export const mots = (texte: string) => (texte.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}.+-]*/gu) ?? []).map((m) => m.replace(/\.+$/, ''));
/** Moins de trois mots, séparés par des espaces : un point, une version ou une adresse se retrouve partout et ne soutient rien. */
export const moinsDeTroisMots = (texte: string) => texte.trim().split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).length < 3;
const numeroDeVersion = (mot: string) => /^v?\d[\d.]*$/.test(mot);
/**
 * Sigles génériques (minuscules) : ils ne nomment aucun produit ni éditeur. Les systèmes (Android, Linux…) n'y sont pas :
 * « arrive sur Android » affirme une disponibilité, qui doit être citée.
 */
export const TERMES_COURANTS = ['api', 'apis', 'cli', 'sdk', 'mcp', 'json', 'yaml', 'http', 'https', 'url', 'urls', 'utc', 'llm', 'llms', 'gpu', 'cpu', 'ssh', 'sql', 'css', 'html', 'pdf', 'ide', 'oauth', 'sso'];
/** Mots-outils français : trois au moins dans un texte suffisent à dire qu'il n'est pas en anglais. */
const MOTS_FRANCAIS = /(?<![\p{L}])(?:le|la|les|des|une|est|et|pour|avec|dans|sur|cette|ces|qui|du|aux|ajoute|selon|sans)(?![\p{L}])/giu;
export const enFrancais = (texte: string) => (texte.match(MOTS_FRANCAIS) ?? []).length >= 3;
/** Noms propres : mot à majuscule, sauf en début de phrase. */
export const nomsPropres = (texte: string) =>
  [...texte.matchAll(/(?<![.!?:]\s)(?<=\s)[A-Z][\p{L}\p{N}.+-]{2,}/gu)].map((m) => m[0].replace(/[.,]+$/, ''));

export function recopie(texte: string, capture: string): boolean {
  const suite = normaliserEspaces(texte).toLowerCase().split(' ');
  const source = capture.toLowerCase();
  for (let i = 0; i + MOTS_DE_COPIE <= suite.length; i++) if (source.includes(suite.slice(i, i + MOTS_DE_COPIE).join(' '))) return true;
  return false;
}

/** Trois mots ou plus en majuscules d'affilée, hors sigles connus. */
function crie(texte: string): boolean {
  let suite = 0;
  for (const brut of texte.split(/\s+/)) {
    const mot = brut.replace(/[^\p{L}\p{N}]/gu, '');
    const majuscules = mot.length > 1 && /\p{L}/u.test(mot) && mot === mot.toUpperCase() && !SIGLES.has(mot);
    suite = majuscules ? suite + 1 : 0;
    if (suite >= 3) return true;
  }
  return false;
}
export const sensationnel = (texte: string) => SENSATIONNEL.test(texte) || texte.includes('!') || crie(texte);

function resoudre(b: Brouillon, champ: Brouillon['diapositives'][number]): DiapositiveResolue | null {
  if (champ.startsWith('details:')) {
    const detail = b.details[Number(champ.slice('details:'.length))];
    return detail ? { champ, libelle: detail.titre, texte: detail.texte } : null;
  }
  const cle = champ as keyof typeof LIBELLES_CHAMPS;
  const valeur = b[cle];
  return valeur ? { champ, libelle: LIBELLES_CHAMPS[cle], texte: valeur.texte } : null;
}

/** Diapositives du média généré : chacune reprend un champ renseigné, jamais un texte nouveau. */
export const diapositivesDe = (b: Brouillon): DiapositiveResolue[] => b.diapositives.flatMap((champ) => resoudre(b, champ) ?? []);

/** `capture` : titre et texte séparés, pour qu'une citation ne puisse pas enjamber les deux. */
export function controlerBrouillon(b: Brouillon, capture: string | string[], titre: string, version: string | null, contexte: ContexteControle = {}): Controle[] {
  const { typeInformation, produit, produitCatalogue, dateAnnonce, autresCaptures = [], source: nomSource = '' } = contexte;
  const parties = [capture].flat().map(normaliserEspaces);
  const texte = parties.join(' ');
  const trouve = (passage: string) => parties.some((partie) => contientMotPourMot(partie, passage));
  const resultats: Controle[] = [];
  const motsSource = new Set(mots(nomSource));
  const produitValide = Boolean(produit) && (produitCatalogue || trouve(normaliserEspaces(produit!)) || mots(produit!).some((m) => m.length > 2 && motsSource.has(m)));
  if (produit && !produitValide) resultats.push({ champ: 'produit', code: 'produit_introuvable', detail: produit });
  // Le nom du produit, les mots du titre de l'actualité (écrit par la source) et les termes techniques courants ne
  // désignent rien de nouveau : leur absence d'une citation ne révèle aucune affirmation non soutenue.
  const nomsConnus = new Set([...(produitValide ? mots(produit!) : []), ...mots(titre), ...motsSource, ...TERMES_COURANTS]);
  const source = valeursDe(texte);
  // Jour UTC stocké et jour de Paris affiché : les deux désignent la même annonce.
  if (dateAnnonce) for (const jour of [dateAnnonce.slice(0, 10), JOUR_PARIS.format(new Date(dateAnnonce))]) source.dates.add(jour);
  const champs: [string, { texte: string; passages: string[] }][] = [
    ...Object.entries({
      accroche: b.accroche, description: b.description, nouveaute: b.nouveaute,
      ce_que_ca_permet: b.ce_que_ca_permet, pour_qui: b.pour_qui, exemple_usage: b.exemple_usage, acces: b.acces, prerequis: b.prerequis, cout: b.cout, limites_connues: b.limites_connues,
    }).filter((e): e is [string, Brouillon['accroche']] => e[1] !== null),
    ...b.details.map((d, i): [string, Brouillon['accroche']] => [`details:${i}`, d]),
    ...b.reperes.map((r, i): [string, Brouillon['accroche']] => [`reperes:${i}`, r]),
    ...b.attributions.map((a, i): [string, Brouillon['accroche']] => [`attributions:${i}`, a]),
    ...b.attributions.flatMap((a, i): [string, Brouillon['accroche']][] => (a.conditions ? [[`attributions:${i}:conditions`, a.conditions]] : [])),
  ];
  for (const [champ, c] of champs) {
    if (c.passages.length === 0) resultats.push({ champ, code: 'champ_sans_citation' });
    const passages = c.passages.map(normaliserEspaces);
    for (const p of passages) if (!trouve(p)) resultats.push({ champ, code: 'citation_introuvable', detail: p });
    for (const p of passages) if (moinsDeTroisMots(p)) resultats.push({ champ, code: 'citation_trop_courte', detail: p });
    for (const p of passages) if (p.length > LONGUEUR_MAX_PASSAGE) resultats.push({ champ, code: 'citation_trop_longue', detail: p.slice(0, 60) });
    if (recopie(c.texte, texte)) resultats.push({ champ, code: 'copie_de_la_source' });
    if (!champ.startsWith('attributions:') && PERFORMANCE.test(c.texte) && !ATTRIBUTION.test(c.texte)) resultats.push({ champ, code: 'benchmark_non_attribue' });
    if (!champ.startsWith('attributions:') && ESSAI_REVENDIQUE.test(c.texte)) resultats.push({ champ, code: 'essai_non_realise' });
    const cite = passages.join(' ');
    if (champ === 'cout' && !INDICE_COUT.test(cite)) resultats.push({ champ, code: 'cout_sans_indice' });
    if (champ === 'cout' && GRATUITE.test(c.texte) && !GRATUITE.test(cite)) resultats.push({ champ, code: 'gratuite_non_citee' });
    if (champ === 'acces' && !INDICE_ACCES.test(cite)) resultats.push({ champ, code: 'acces_sans_indice' });
    for (const n of nombresDe(c.texte)) if (n !== version && !nombresDe(cite).includes(n)) resultats.push({ champ, code: 'nombre_absent_des_citations', detail: n });
    // Soutien : un nom propre affirmé doit figurer dans les passages cités du champ.
    // Un nom écrit tel quel dans la source est attesté par elle ; un nom absent de la source (inventé, traduit, mal
    // orthographié) reste un écart.
    for (const nom of nomsPropres(c.texte)) if (!cite.includes(nom) && !nomsConnus.has(nom.toLowerCase()) && !trouve(nom)) resultats.push({ champ, code: 'soutien_nom_absent', detail: nom });
    // Contexte : une réserve dans le passage ou juste autour ne doit pas disparaître du texte français.
    for (const p of passages) {
      // Un repère (55 caractères, sur l'image) ne porte pas de réserve : elle va dans le texte du post, contrôlé lui aussi.
      if (!champ.startsWith('reperes:') && reserveProche(texte, p) && !NUANCE_TEXTE.test(c.texte)) resultats.push({ champ, code: 'contexte_a_relire', detail: p });
    }
    for (const x of contradictions(valeursDe(c.texte), source, version)) resultats.push({ champ, code: 'sources_contradictoires', detail: `${x.type} : ${x.valeur}` });
  }
  for (const x of capturesIncompatibles([texte, ...autresCaptures])) resultats.push({ champ: 'captures', code: 'sources_contradictoires', detail: `${x.type} : ${x.valeur}` });
  for (const [i, a] of b.attributions.entries()) {
    if (!trouve(normaliserEspaces(a.auteur))) resultats.push({ champ: `attributions:${i}`, code: 'auteur_introuvable', detail: a.auteur });
    if (a.type === 'benchmark' && !a.conditions) resultats.push({ champ: `attributions:${i}`, code: 'benchmark_sans_conditions' });
  }
  const a = b.accroche.texte;
  if (a.length > 110 || a.includes('?') || sensationnel(a)) resultats.push({ champ: 'accroche', code: 'accroche_non_conforme' });
  // Posts rédigés en anglais (décision de l'utilisateur du 2026-11-03) : un champ de tête écrit en français est un écart.
  for (const [champ, c] of [['accroche', b.accroche], ['description', b.description]] as const) if (enFrancais(c.texte)) resultats.push({ champ, code: 'langue_non_conforme' });
  const motsAccroche = new Set(mots(a));
  // Un numéro de version ne nomme rien. Sans produit connu, un mot significatif du titre reste une approximation.
  const nomme = produit
    ? mots(produit).every((m) => motsAccroche.has(m))
    : mots(titre).some((m) => m.length > 2 && !MOTS_VIDES.has(m) && !numeroDeVersion(m) && motsAccroche.has(m));
  if (!nomme) resultats.push({ champ: 'accroche', code: 'accroche_non_conforme', detail: 'produit ou éditeur non nommé' });
  if (b.accroche.passages.length === 0) resultats.push({ champ: 'accroche', code: 'accroche_non_conforme', detail: 'sans citation' });
  if (!b.ce_que_ca_permet && !b.pour_qui) resultats.push({ champ: 'ce_que_ca_permet', code: 'interet_concret_absent' });
  // Le média ne doit rien ajouter : chaque diapositive reprend un champ renseigné, une seule fois.
  const diapositives = diapositivesDe(b);
  const compte = b.diapositives.length;
  if (compte < 2 || compte > 5 || diapositives.length !== compte || new Set(b.diapositives).size !== compte) resultats.push({ champ: 'diapositives', code: 'media_non_conforme' });
  // L'accroche a déjà son propre contrôle : un terme interdit la laisse à vérifier, il ne rejette pas le brouillon.
  for (const d of diapositives) if (d.champ !== 'accroche' && sensationnel(d.texte)) resultats.push({ champ: d.champ, code: 'diapositive_sensationnelle' });
  // Un repère s'affiche sur l'image : trop long, il déborderait ; trop nombreux, ils cacheraient ce qu'ils montrent.
  if (b.reperes.length === 0) resultats.push({ champ: 'reperes', code: 'reperes_absents' });
  if (b.reperes.length > REPERES_MAX) resultats.push({ champ: 'reperes', code: 'reperes_trop_nombreux' });
  for (const [i, r] of b.reperes.entries()) {
    if (r.texte.length > LONGUEUR_MAX_REPERE) resultats.push({ champ: `reperes:${i}`, code: 'repere_trop_long' });
    if (sensationnel(r.texte)) resultats.push({ champ: `reperes:${i}`, code: 'diapositive_sensationnelle' });
  }
  // Contenu externe (2026-11-05) : la description attribue ce qu'elle rapporte ; sinon, à vérifier.
  if (contexte.externe && !ATTRIBUTION.test(b.description.texte)) resultats.push({ champ: 'description', code: 'attribution_externe_manquante', detail: contexte.externe });
  // Une annonce commerciale reste attribuée à son auteur, jamais présentée comme une performance vérifiée.
  if (typeInformation === 'affirmation_commerciale') {
    if (!ATTRIBUTION.test(b.description.texte)) resultats.push({ champ: 'description', code: 'attribution_manquante' });
    for (const [champ, c] of champs) if (SUPERLATIF.test(c.texte) && !ATTRIBUTION.test(c.texte)) resultats.push({ champ, code: 'attribution_manquante' });
  }
  // Comparatif de modèles : aucun résultat ni jugement sans auteur, et au moins un résultat mesuré repris avec ses
  // conditions (benchmark_sans_conditions s'applique déjà). Tout écart laisse le post « à vérifier », jamais publié seul.
  if (contexte.comparatif) {
    if (!ATTRIBUTION.test(b.description.texte)) resultats.push({ champ: 'description', code: 'attribution_manquante' });
    for (const [champ, c] of champs) {
      if (champ.startsWith('attributions:')) continue;
      if ((VERDICT.test(c.texte) || SUPERLATIF.test(c.texte)) && !ATTRIBUTION.test(c.texte)) resultats.push({ champ, code: 'verdict_sans_auteur' });
    }
    if (!b.attributions.some((x) => x.type === 'benchmark')) resultats.push({ champ: 'attributions', code: 'comparatif_sans_resultat' });
  }
  if (typeInformation && TYPES_A_RELIRE.includes(typeInformation)) resultats.push({ champ: 'type_information', code: 'type_a_relire', detail: typeInformation });
  return resultats;
}
