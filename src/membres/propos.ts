// Filtre des propos injurieux, haineux ou menaçants écrits par les membres (2026-12-22, règle 1.2 de l'App Store).
// Une liste de mots et d'expressions, en français, anglais et hébreu, comparée mot à mot : aucun appel à un modèle, rien
// n'est envoyé ailleurs ni gardé. Un texte refusé n'est pas enregistré et le membre peut le corriger.
// Choix tenus ici :
//  - on refuse ce qui vise quelqu'un (injure, haine, menace), pas la simple grossièreté (« merde », « shit ») ;
//  - dans le doute, un mot courant n'est pas dans la liste : « retard », « con », « kill », « PD », « כוס » ou « מפגר »
//    ont un sens ordinaire ; seules leurs expressions injurieuses y sont ;
//  - une liste laisse passer des choses : le signalement, le blocage et la modération restent la suite du dispositif.

/** Mots refusés seuls, au singulier et au pluriel. Écrits sans accent ; voir `formes`. */
const MOTS = new Set((
  // Français
  'connard connards connarde connardes connasse connasses salope salopes salopard salopards encule encules enculee enculees pute putes petasse petasses pouffiasse pouffiasses '
  + 'batard batards abruti abrutis abrutie abruties fdp ntm negre negres negresse bougnoule bougnoules bougnoul bougnouls youtre youtres chinetoque chinetoques tarlouze tarlouzes tafiole tafioles '
  // Anglais
  + 'nigger niggers nigga niggas faggot faggots kikes wetback wetbacks gook gooks cunt cunts bitch bitches whore whores slut sluts asshole assholes arsehole arseholes motherfucker motherfuckers dickhead dickheads twat twats wanker wankers retarded kys '
  // Hébreu
  + 'זונה זונות שרמוטה שרמוטות מניאק מניאקים כוסאמק קוקסינל כושי כושים כושית ערבוש ערבושים תזדיין תזדייני'
).split(' '));

const GROUPES_FR = ['juif', 'juive', 'juifs', 'arabe', 'arabes', 'noir', 'noire', 'noirs', 'blanc', 'blancs', 'musulman', 'musulmane', 'musulmans', 'chretien', 'chretiens', 'gay', 'gays', 'pd', 'gouine', 'tapette', 'triso', 'youpin', 'youpins'];
const GROUPES_EN = ['jew', 'jews', 'arab', 'arabs', 'muslim', 'muslims', 'christians', 'gays', 'blacks', 'israelis', 'palestinians'];

/** Expressions refusées : chacune ne vaut que par la suite de ses mots. */
const EXPRESSIONS = [
  // Français
  'nique ta mere', 'nique ta race', 'nique tes morts', 'ta gueule', 'vos gueules', 'trou du cul', 'gros con', 'sale con', 'pauvre con', 'petit con', 'espece de con', 'grosse conne', 'sale conne', 'pauvre conne', 'sale chien', 'sale chienne', 'sale race', 'sous merde',
  'va te faire foutre', 'va te faire enculer', 'allez vous faire foutre', 'va crever', 'suicide toi', 'va te suicider', 'va te pendre', 'je vais te tuer', 'je vais te crever', 'je vais te violer', 'je vais te buter',
  ...GROUPES_FR.flatMap((g) => [`sale ${g}`, `sales ${g}`]), ...['juifs', 'arabes', 'noirs', 'musulmans', 'chretiens', 'gays', 'blancs', 'israeliens', 'palestiniens'].flatMap((g) => [`mort aux ${g}`, `gazer les ${g}`]),
  // Anglais
  'fuck you', 'fuck u', 'fuck off', 'go fuck yourself', 'you piece of shit', 'kill yourself', 'kill urself', 'please go die', 'just go die', 'hope you die', 'i will kill you', 'i ll kill you', 'i will rape you', 'i ll rape you', 'heil hitler', 'sieg heil', 'you retard', 'fucking retard',
  ...GROUPES_EN.flatMap((g) => [`dirty ${g}`, `filthy ${g}`, `death to ${g}`, `gas the ${g}`, `kill all ${g}`]), ...['kike', 'chink', 'spic', 'tranny', 'dyke', 'fag'].flatMap((g) => [`dirty ${g}`, `fucking ${g}`, `you ${g}`]),
  // Hébreu
  'כוס אמק', 'כוס אמא שלך', 'כוס אמא שלכם', 'לך תמות', 'לכי תמותי', 'לך תתאבד', 'לכי תתאבדי', 'אני אהרוג אותך', 'אני ארצח אותך', 'אני אאנוס אותך', 'יא מפגר', 'יא מפגרת', 'יא הומו', 'הומו מסריח',
  'מוות לערבים', 'מוות ליהודים', 'ערבי מסריח', 'ערבייה מסריחה', 'יהודי מסריח', 'יהודייה מסריחה', 'ערבי מלוכלך', 'יהודי מלוכלך',
].map((e) => ` ${e} `);

/** Racines sans autre sens, cherchées aussi à l'intérieur d'un nom, où les mots sont souvent collés. */
const DANS_UN_NOM = ['connard', 'connasse', 'bougnoul', 'nigger', 'nigga', 'faggot', 'motherfuck', 'asshole', 'filsdepute', 'niquetamere', 'hitler', 'fuckyou'];

const CHIFFRES: Record<string, string> = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };

/** Minuscules, sans accents ni voyelles hébraïques, sans caractères invisibles. */
const simple = (t: string): string => t.normalize('NFKD').replace(/[\p{M}\p{Cf}]/gu, '').toLowerCase().replaceAll('œ', 'oe').replace(/[״׳]/g, '');

/** Formes sous lesquelles un mot est comparé : tel quel, chiffres lus comme des lettres, lettres répétées réduites. */
function formes(mot: string): string[] {
  if (!/\p{L}/u.test(mot)) return [mot];
  const lu = mot.replace(/^@/, '').replace(/[013457@$]/g, (c) => CHIFFRES[c]!);
  const base = [mot, mot.replace(/\d+$/, ''), lu];
  // « connaaaard » : trois lettres pareilles ou plus ne font aucun mot ; réduites à une, ou à deux (« nigggger »).
  const reduites = base.flatMap((m) => [m, m.replace(/(.)\1{2,}/gu, '$1'), m.replace(/(.)\1{2,}/gu, '$1$1')]);
  // « et », « que » et l'article se collent au mot en hébreu. Les autres préfixes feraient de « מזונות » une injure.
  return [...new Set(reduites.flatMap((m) => (/^[והש]\p{Script=Hebrew}/u.test(m) ? [m, m.replace(/^[וש]?ה?/u, '')] : [m])))];
}

/** Vrai si le texte contient une injure, une expression de haine ou une menace de la liste. */
export function proposRefuses(texte: string): boolean {
  const mots = simple(texte).split(/[^\p{L}\p{N}@$]+/u).filter(Boolean);
  // « c.o.n.n.a.r.d » : une suite de lettres seules est aussi lue d'un bloc.
  const blocs: string[] = [];
  let suite = '';
  for (const m of [...mots, '--']) {
    if (m.length === 1) { suite += m; continue; }
    if (suite.length >= 3) blocs.push(suite);
    suite = '';
  }
  if ([...mots, ...blocs].some((m) => formes(m).some((f) => MOTS.has(f)))) return true;
  const phrase = ` ${mots.join(' ')} `;
  const lue = ` ${mots.map((m) => formes(m).find((f) => /^\p{L}+$/u.test(f)) ?? m).join(' ')} `;
  return EXPRESSIONS.some((e) => phrase.includes(e) || lue.includes(e));
}

/** Même contrôle pour un nom d'utilisateur ou un nom affiché, où les mots peuvent être collés. */
export function nomRefuse(nom: string): boolean {
  if (proposRefuses(nom)) return true;
  const colle = simple(nom).replace(/[013457@$]/g, (c) => CHIFFRES[c]!).replace(/[^\p{L}]/gu, '');
  return DANS_UN_NOM.some((r) => colle.includes(r));
}
