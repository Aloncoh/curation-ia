// Moteur de découverte des skills (2026-12-11, demande de l'utilisateur : « Créer un Skill Discovery Engine… », ADR 0024).
// Une porte d'entrée de plus vers la chaîne des découvertes (ADR 0011), comme le registre MCP et les classements :
//   1. recherche GitHub de dépôts de skills récents, SANS seuil d'étoiles (un skill qui vient de sortir en a très peu),
//      par thèmes de développement tournants ;
//   2. recherche de code `filename:SKILL.md`, seulement quand un jeton est présent (l'API la refuse sans) ;
//   3. dépôts suivis (officiels, puis ceux que le moteur découvre) : l'arbre du dépôt est relu à chaque passage et comparé
//      au relevé précédent ; un SKILL.md de plus est un skill ajouté par un commit, même dans un dépôt ancien ;
//   4. registre des créateurs : les nouveaux dépôts publics d'un créateur déjà découvert sont examinés à leur tour.
// Règles : tout passe par safeGet et l'API publique de GitHub ; un fichier SKILL.md est LU, jamais exécuté ni installé ;
// son contenu est une donnée non fiable, jamais une instruction. Un skill « nouveau » est un fichier dont le premier
// commit date de moins de JOURS_NOUVEAU jours ; sinon c'est un skill ancien que nous venons de découvrir, et on le dit.
// Collecte incrémentale : l'état (relevés, créateurs, skills vus) est gardé dans le réglage CLE_ETAT, et chaque passage
// n'envoie qu'un nombre plafonné de requêtes, en reprenant là où le précédent s'est arrêté.
import { z } from 'zod';
import { GITHUB_API_HEADERS } from '../collect/github-releases.ts';
import { safeGet, type Resolver, type Transport } from '../collect/safe-fetch.ts';
import { DELAI_MS } from './capture.ts';
import { etoilesParJour, indesirable, lireRecherche, PAUSE_RECHERCHE_JETON_MS, PAUSE_RECHERCHE_MS, PREFIXE_SKILLS, type DepotTrouve } from './decouverte.ts';

export const CLE_ETAT = 'decouverte.skills.etat';
export const JOURS_NOUVEAU = 14;
/** Plafonds d'un passage (2 à 3 passages par jour). Limites lues le 2026-12-09 : 60 requêtes par heure sans jeton, 1 000 avec ; recherche 10 puis 30 par minute ; recherche de code 10 par minute, jeton obligatoire. */
export const PLAFONDS = { recherches: 4, depotsSuivis: 8, createurs: 5, verifications: 8, datations: 8, skillsGardes: 600, depotsSuivis_max: 200, createurs_max: 400, sansSkill_max: 3000 } as const;
const TAILLE_ARBRE = 6 * 1024 * 1024;
const MAX_CHEMINS = 200;

/** Dépôts suivis d'office : les dépôts officiels de skills et quelques dépôts de référence déjà présentés. */
export const DEPOTS_SUIVIS_INITIAUX = ['anthropics/skills', 'openai/skills', 'huggingface/skills', 'vercel-labs/skills', 'vercel-labs/agent-skills', 'mattpocock/skills', 'obra/superpowers'] as const;

/**
 * Requêtes de recherche, tournantes. Thèmes de développement d'abord (demande du 2026-12-11 : « des skills qui aident au
 * développement de tout thème »), puis les autres usages. Jamais un nom de dépôt.
 */
export const REQUETES_SKILLS: readonly string[] = [
  'topic:claude-skills', 'topic:agent-skills', 'topic:claude-code-skills', 'topic:codex-skills',
  'SKILL.md in:readme', 'claude skill in:name,description', 'agent skills in:name,description', 'codex skill in:name,description',
  ...['frontend', 'react', 'backend', 'api', 'database', 'testing', 'debugging', 'code review', 'refactoring', 'devops', 'docker', 'kubernetes', 'ci cd', 'security',
    'mobile', 'ios', 'android', 'data engineering', 'machine learning', 'python', 'typescript', 'rust', 'go', 'game development', 'design system', 'accessibility',
    'documentation', 'performance', 'cloud', 'sql', 'finance', 'research', 'marketing', 'writing', 'automation', 'product management'].map((t) => `${t} skill in:name,description`),
];

/** Catégorie d'un skill d'après son chemin, son dépôt et sa description : sert à diversifier, pas à juger. */
const CATEGORIES: readonly [string, RegExp][] = [
  ['frontend', /\b(?:front-?end|react|vue|svelte|next\.?js|css|tailwind|ui|ux|web-?design|accessib\w+)\b/i],
  ['backend', /\b(?:back-?end|api|graphql|rest|server|database|sql|postgres|mysql|redis|django|fastapi|spring|laravel|rails)\b/i],
  ['tests', /\b(?:tests?|testing|tdd|e2e|playwright|qa|debug\w*|review|refactor\w*|lint\w*)\b/i],
  ['devops', /\b(?:devops|docker|kubernetes|k8s|ci|cd|deploy\w*|terraform|cloud|aws|gcp|azure|observab\w+|infra\w*)\b/i],
  ['securite', /\b(?:secur\w+|pentest\w*|vuln\w+|audit|crypto\w*|compliance|hipaa)\b/i],
  ['mobile', /\b(?:mobile|ios|android|swift\w*|kotlin|flutter|react-native|expo)\b/i],
  ['donnees', /\b(?:data|analytics|etl|pipeline|ml|machine-?learning|pytorch|notebook|spreadsheet|xlsx|csv|dashboard|viz\w*)\b/i],
  ['design', /\b(?:design|figma|motion|animat\w+|video|image|3d|blender|brand\w*|slides?|pptx)\b/i],
  ['finance', /\b(?:financ\w+|trading|invest\w+|account\w+|invoice|tax|stocks?|portfolio|banking|fintech)\b/i],
  ['redaction', /\b(?:writ\w+|docs?|documentation|copywrit\w+|seo|marketing|content|email|blog|translate\w*)\b/i],
  ['recherche', /\b(?:research|scien\w+|paper|literature|pubmed|academic)\b/i],
  ['automatisation', /\b(?:automat\w+|workflow|n8n|agent|mcp|browser|scrap\w+|productivity|notes?|obsidian)\b/i],
];
export function categorieDe(texte: string): string {
  for (const [nom, motif] of CATEGORIES) if (motif.test(texte)) return nom;
  return 'autre';
}

const SkillVu = z.object({ depot: z.string(), chemin: z.string(), premierVu: z.string(), creeLe: z.string().nullable(), nouveau: z.boolean(), categorie: z.string() });
export type SkillVu = z.infer<typeof SkillVu>;
const Etat = z.object({
  version: z.literal(1),
  depots: z.record(z.string(), z.object({ chemins: z.array(z.string()), releveLe: z.string(), depuis: z.string().optional() })),
  /** Dépôts examinés sans SKILL.md (en minuscules) : ni suivis ni réexaminés. */
  sansSkill: z.array(z.string()).default([]),
  createurs: z.record(z.string(), z.object({ vuLe: z.string(), origine: z.string(), releveLe: z.string().nullable() })),
  skills: z.array(SkillVu),
  /** Rang de la prochaine requête de recherche (reprise incrémentale). */
  curseur: z.number().int().nonnegative(),
});
export type EtatSkills = z.infer<typeof Etat>;
export const etatVide = (): EtatSkills => ({ version: 1, depots: {}, sansSkill: [], createurs: {}, skills: [], curseur: 0 });
/** État lu en base ; un état absent ou illisible repart de zéro (le premier relevé d'un dépôt n'annonce alors rien). */
export function lireEtat(valeur: string | null | undefined): EtatSkills {
  if (!valeur) return etatVide();
  try { return Etat.parse(JSON.parse(valeur)); } catch { return etatVide(); }
}

const Arbre = z.object({ tree: z.array(z.object({ path: z.string(), type: z.string() }).passthrough()), truncated: z.boolean().optional() });
/** Chemins des fichiers SKILL.md d'un arbre de dépôt (réponse de l'API « git trees », récursive). */
export function cheminsSkills(corps: string): { chemins: string[]; tronque: boolean } {
  const a = Arbre.parse(JSON.parse(corps));
  const chemins = a.tree.filter((x) => x.type === 'blob' && /(?:^|\/)SKILL\.md$/.test(x.path) && x.path.length <= 300 && !/(?:^|\/)(?:node_modules|vendor|\.git)\//.test(x.path)).map((x) => x.path).sort();
  return { chemins: chemins.slice(0, MAX_CHEMINS), tronque: Boolean(a.truncated) || chemins.length > MAX_CHEMINS };
}

/** Skills ajoutés depuis le relevé précédent. Sans relevé précédent, rien n'est « ajouté » : c'est le relevé de départ. */
export const cheminsAjoutes = (avant: readonly string[] | undefined, apres: readonly string[]): string[] =>
  avant === undefined ? [] : apres.filter((c) => !avant.includes(c));

/** Un fichier est nouveau si son premier commit a moins de `jours` jours ; date inconnue : pas nouveau (on ne devine pas). */
export const estNouveau = (creeLe: string | null, maintenant: string, jours = JOURS_NOUVEAU): boolean =>
  creeLe !== null && Date.parse(maintenant) - Date.parse(creeLe) <= jours * 86_400_000 && Date.parse(creeLe) <= Date.parse(maintenant);

const Commits = z.array(z.object({ commit: z.object({ committer: z.object({ date: z.string() }).nullable().optional(), author: z.object({ date: z.string() }).nullable().optional() }) }).passthrough());
/** Date du plus ancien commit d'une page de commits d'un chemin ; null si la page est pleine (historique plus long) ou vide. */
export function datePremierCommit(corps: string, parPage: number): string | null {
  const c = Commits.parse(JSON.parse(corps));
  if (c.length === 0 || c.length >= parPage) return null;
  const dernier = c[c.length - 1]!.commit;
  return dernier.author?.date ?? dernier.committer?.date ?? null;
}

const Code = z.object({ items: z.array(z.object({ path: z.string(), repository: z.object({ full_name: z.string().regex(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/) }) }).passthrough()) });
/** Dépôts cités par une réponse de recherche de code, sans doublon. */
export const depotsDuCode = (corps: string): string[] => [...new Set(Code.parse(JSON.parse(corps)).items.map((i) => i.repository.full_name))];

/**
 * Diversité : au plus `parCategorie` candidats par catégorie, en commençant par les catégories les moins vues parmi les
 * derniers skills enregistrés. L'ordre reçu est gardé dans une catégorie.
 */
export function diversifier<T>(candidats: readonly T[], categorie: (c: T) => string, recents: readonly string[], max: number, parCategorie = 2): T[] {
  const vues = new Map<string, number>();
  for (const c of recents) vues.set(c, (vues.get(c) ?? 0) + 1);
  const ordre = candidats.map((c, i) => ({ c, i, cat: categorie(c) })).sort((a, b) => (vues.get(a.cat) ?? 0) - (vues.get(b.cat) ?? 0) || a.i - b.i);
  const pris = new Map<string, number>();
  const gardes: T[] = [];
  for (const x of ordre) {
    if (gardes.length >= max) break;
    if ((pris.get(x.cat) ?? 0) >= parCategorie) continue;
    pris.set(x.cat, (pris.get(x.cat) ?? 0) + 1);
    gardes.push(x.c);
  }
  return gardes;
}

export interface OptionsSkills {
  userAgent: string;
  maintenant: string;
  etat: EtatSkills;
  /** Dépôts déjà dans la chaîne des découvertes (en minuscules) : suivis pour leurs nouveaux skills, pas reproposés. */
  connus: ReadonlySet<string>;
  /** Jeton présent : la recherche de code est tentée. Lu de l'environnement par défaut. */
  jeton?: boolean;
  /** Moment (ms depuis l'époque) après lequel plus aucune requête n'est envoyée. */
  echeance?: number;
  transport?: Transport;
  resolve?: Resolver;
  attendre?: (ms: number) => Promise<void>;
  plafonds?: Partial<Record<keyof typeof PLAFONDS, number>>;
}

export interface BilanSkills {
  /** Dépôts candidats pour la chaîne des découvertes : un SKILL.md y a été vérifié. */
  trouves: { depot: DepotTrouve; sujet: string }[];
  /** Skills ajoutés dans des dépôts suivis ou découverts à ce passage, datés quand c'est possible. */
  skills: SkillVu[];
  etat: EtatSkills;
  erreurs: { sujet: string; message: string }[];
  requetes: number;
  /** Portes non parcourues à ce passage (échéance, plafond ou jeton absent), reprises au suivant. */
  reportees: string[];
}

/** Un passage du moteur. Ne modifie pas `o.etat` : rend le nouvel état, que l'appelant enregistre. */
export async function chercherSkills(o: OptionsSkills): Promise<BilanSkills> {
  const plafonds = { ...PLAFONDS, ...o.plafonds };
  const deps = { ...(o.transport ? { transport: o.transport } : {}), ...(o.resolve ? { resolve: o.resolve } : {}) };
  const attendre = o.attendre ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const jeton = o.jeton ?? Boolean(process.env.GITHUB_TOKEN);
  const pause = jeton ? PAUSE_RECHERCHE_JETON_MS : PAUSE_RECHERCHE_MS;
  const etat: EtatSkills = structuredClone(o.etat);
  const erreurs: BilanSkills['erreurs'] = [];
  const reportees: string[] = [];
  const skills: SkillVu[] = [];
  let requetes = 0;
  let arret = false;
  const aTemps = () => !arret && (o.echeance === undefined || Date.now() < o.echeance);
  const lire = async (url: string, sujet: string, maxBytes = 2 * 1024 * 1024): Promise<string | null> => {
    if (!aTemps()) return null;
    requetes++;
    try {
      const r = await safeGet(url, { allowedHosts: ['api.github.com'], timeoutMs: DELAI_MS, maxBytes }, { ...GITHUB_API_HEADERS, 'user-agent': o.userAgent }, deps);
      return r.body.toString('utf8');
    } catch (e) {
      const message = e instanceof Error ? e.message.slice(0, 200) : String(e);
      erreurs.push({ sujet, message });
      // Quota ou refus : on s'arrête là pour ce passage, sans insister.
      if (/\b(?:403|429)\b/.test(message)) arret = true;
      return null;
    }
  };
  const arbre = async (depot: string): Promise<string[] | null> => {
    const corps = await lire(`https://api.github.com/repos/${depot}/git/trees/HEAD?recursive=1`, `arbre ${depot}`, TAILLE_ARBRE);
    if (corps === null) return null;
    try { return cheminsSkills(corps).chemins; } catch { erreurs.push({ sujet: `arbre ${depot}`, message: 'réponse illisible' }); return null; }
  };
  let datations = 0;
  const dater = async (depot: string, chemin: string): Promise<string | null> => {
    if (datations >= plafonds.datations) return null;
    datations++;
    const corps = await lire(`https://api.github.com/repos/${depot}/commits?path=${encodeURIComponent(chemin)}&per_page=100`, `commits ${depot}`);
    if (corps === null) return null;
    try { return datePremierCommit(corps, 100); } catch { return null; }
  };
  const enregistrer = async (depot: string, chemin: string, description: string | null) => {
    const creeLe = await dater(depot, chemin);
    skills.push({ depot, chemin, premierVu: o.maintenant, creeLe, nouveau: estNouveau(creeLe, o.maintenant), categorie: categorieDe(`${depot} ${chemin} ${description ?? ''}`) });
  };
  const suivre = (depot: string, chemins: string[]) => { etat.depots[depot] = { chemins, releveLe: o.maintenant, depuis: etat.depots[depot]?.depuis ?? o.maintenant }; };
  const sansSkill = new Set(etat.sansSkill);
  const noterCreateur = (depot: string, origine: string) => {
    const login = depot.split('/')[0]!;
    if (!etat.createurs[login]) etat.createurs[login] = { vuLe: o.maintenant, origine, releveLe: null };
  };

  // 1. Dépôts suivis : les moins récemment relevés d'abord ; un SKILL.md de plus est un skill ajouté par un commit.
  for (const d of DEPOTS_SUIVIS_INITIAUX) if (!etat.depots[d]) etat.depots[d] = { chemins: [], releveLe: '' };
  const aRelever = Object.entries(etat.depots).sort((a, b) => a[1].releveLe.localeCompare(b[1].releveLe)).slice(0, plafonds.depotsSuivis);
  for (const [depot, releve] of aRelever) {
    if (!aTemps()) { reportees.push('dépôts suivis'); break; }
    const chemins = await arbre(depot);
    if (chemins === null) continue;
    const premier = releve.releveLe === '';
    for (const chemin of cheminsAjoutes(premier ? undefined : releve.chemins, chemins)) await enregistrer(depot, chemin, null);
    suivre(depot, chemins);
    noterCreateur(depot, 'dépôt suivi');
  }

  // 2. Recherches : quelques requêtes tournantes, dépôts créés récemment, sans seuil d'étoiles.
  const jour = (j: number) => new Date(Date.parse(o.maintenant) - j * 86_400_000).toISOString().slice(0, 10);
  const candidats = new Map<string, { depot: DepotTrouve; porte: string }>();
  const ajouter = (depot: DepotTrouve, porte: string) => {
    const nom = depot.full_name.toLowerCase();
    if (candidats.has(nom) || depot.archived || depot.fork || indesirable(depot)) return;
    candidats.set(nom, { depot, porte });
  };
  let envoyees = 0;
  for (let i = 0; i < plafonds.recherches; i++) {
    if (!aTemps()) { reportees.push('recherches'); break; }
    const q = REQUETES_SKILLS[(etat.curseur + i) % REQUETES_SKILLS.length]!;
    if (envoyees++ > 0) await attendre(pause);
    const corps = await lire(`https://api.github.com/search/repositories?q=${encodeURIComponent(`${q} created:>=${jour(30)} archived:false fork:false`)}&sort=updated&order=desc&per_page=30`, `recherche « ${q} »`);
    if (corps === null) continue;
    try { for (const d of lireRecherche(corps).depots) ajouter(d, `recherche « ${q} »`); } catch { erreurs.push({ sujet: `recherche « ${q} »`, message: 'réponse illisible' }); }
  }
  etat.curseur = (etat.curseur + plafonds.recherches) % REQUETES_SKILLS.length;

  // 3. Recherche de code : fichiers SKILL.md indexés récemment. L'API l'exige authentifiée ; sans jeton, non tentée.
  let cites: string[] = [];
  if (!jeton) reportees.push('recherche de code (jeton absent)');
  else if (aTemps()) {
    await attendre(pause);
    const corps = await lire(`https://api.github.com/search/code?q=${encodeURIComponent('filename:SKILL.md')}&sort=indexed&order=desc&per_page=50`, 'recherche de code SKILL.md');
    // Un refus de la recherche de code (jeton non accepté) ne doit pas arrêter les autres portes.
    if (corps === null) arret = false;
    else try { cites = depotsDuCode(corps).filter((d) => !o.connus.has(d.toLowerCase()) && !etat.depots[d] && !sansSkill.has(d.toLowerCase())); } catch { erreurs.push({ sujet: 'recherche de code SKILL.md', message: 'réponse illisible' }); }
  }

  // 4. Créateurs : nouveaux dépôts publics des créateurs déjà découverts, les moins récemment relevés d'abord.
  const createurs = Object.entries(etat.createurs).sort((a, b) => (a[1].releveLe ?? '').localeCompare(b[1].releveLe ?? '')).slice(0, plafonds.createurs);
  for (const [login, c] of createurs) {
    if (!aTemps()) { reportees.push('créateurs'); break; }
    const corps = await lire(`https://api.github.com/users/${encodeURIComponent(login)}/repos?sort=created&direction=desc&per_page=10`, `créateur ${login}`);
    if (corps === null) continue;
    try {
      const depuis = c.releveLe ?? new Date(Date.parse(o.maintenant) - JOURS_NOUVEAU * 86_400_000).toISOString();
      for (const d of lireRecherche(JSON.stringify({ items: JSON.parse(corps) })).depots) if (d.created_at && d.created_at > depuis) ajouter(d, `nouveau dépôt du créateur ${login}`);
      etat.createurs[login] = { ...c, releveLe: o.maintenant };
    } catch { erreurs.push({ sujet: `créateur ${login}`, message: 'réponse illisible' }); }
  }

  // 5. Vérification : un candidat n'est gardé que si son arbre contient un SKILL.md. Les dépôts cités par la recherche de
  // code passent par la recherche de dépôts pour lire leur fiche ; tous sont ensuite diversifiés par catégorie.
  if (cites.length > 0 && aTemps()) {
    await attendre(pause);
    const q = cites.slice(0, 8).map((d) => `repo:${d}`).join(' ');
    const corps = await lire(`https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&per_page=20`, 'fiches des dépôts cités par le code');
    if (corps !== null) try { for (const d of lireRecherche(corps).depots) ajouter(d, 'recherche de code SKILL.md'); } catch { erreurs.push({ sujet: 'fiches des dépôts cités par le code', message: 'réponse illisible' }); }
  }
  const inconnus = [...candidats.values()].filter((c) => !o.connus.has(c.depot.full_name.toLowerCase()) && !etat.depots[c.depot.full_name] && !sansSkill.has(c.depot.full_name.toLowerCase()));
  // Ordre d'examen : les deux dépôts les plus récents d'abord, quel que soit leur nombre d'étoiles (un skill qui vient de
  // sortir n'en a pas), puis ceux qui montent le plus vite. La popularité seule ne décide donc jamais.
  const parDate = [...inconnus].sort((a, b) => (b.depot.created_at ?? '').localeCompare(a.depot.created_at ?? '')).slice(0, 2);
  const nouveaux = [...parDate, ...inconnus.filter((c) => !parDate.includes(c)).sort((a, b) => etoilesParJour(b.depot, o.maintenant) - etoilesParJour(a.depot, o.maintenant))];
  const recents = etat.skills.slice(-40).map((s) => s.categorie);
  const aVerifier = diversifier(nouveaux, (c) => categorieDe(`${c.depot.full_name} ${c.depot.description ?? ''} ${(c.depot.topics ?? []).join(' ')}`), recents, plafonds.verifications);
  const trouves: BilanSkills['trouves'] = [];
  for (const c of aVerifier) {
    if (!aTemps()) { reportees.push('vérifications'); break; }
    const chemins = await arbre(c.depot.full_name);
    if (chemins === null) continue;
    if (chemins.length === 0) { sansSkill.add(c.depot.full_name.toLowerCase()); continue; }
    suivre(c.depot.full_name, chemins);
    noterCreateur(c.depot.full_name, c.porte);
    trouves.push({ depot: c.depot, sujet: `${PREFIXE_SKILLS}${c.porte}` });
    // Le premier skill du dépôt sert de repère de date (les autres sont enregistrés à leur ajout, aux passages suivants).
    await enregistrer(c.depot.full_name, chemins[0]!, c.depot.description);
  }
  // État borné : les dépôts suivis depuis le plus longtemps (hors liste d'office) et les créateurs les plus anciens sortent.
  const initiaux = new Set<string>(DEPOTS_SUIVIS_INITIAUX);
  const sortants = Object.entries(etat.depots).filter(([d]) => !initiaux.has(d)).sort((a, b) => (b[1].depuis ?? '').localeCompare(a[1].depuis ?? '')).slice(Math.max(0, plafonds.depotsSuivis_max - initiaux.size));
  for (const [d] of sortants) { delete etat.depots[d]; sansSkill.add(d.toLowerCase()); }
  for (const [login] of Object.entries(etat.createurs).sort((a, b) => b[1].vuLe.localeCompare(a[1].vuLe)).slice(plafonds.createurs_max)) delete etat.createurs[login];
  etat.sansSkill = [...sansSkill].slice(-plafonds.sansSkill_max);
  etat.skills = [...etat.skills, ...skills].slice(-plafonds.skillsGardes);
  return { trouves, skills, etat, erreurs, requetes, reportees: [...new Set(reportees)] };
}
