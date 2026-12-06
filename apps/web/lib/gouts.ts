// Goûts du visiteur (demande de l'utilisateur du 2026-12-06 : « des choses interactives », « des fils personnalisés ») :
// agents et entreprises suivis, posts aimés, posts enregistrés, onglet du fil. Sans compte : tout vit dans le navigateur
// du visiteur, sous une seule clé, et rien n'est envoyé au serveur. Aucun compteur n'en est tiré : un « J'aime » ne se
// voit que sur l'appareil de celui qui l'a donné.
// Ce fichier ne contient que des fonctions pures ; la lecture et l'écriture du navigateur sont dans components/gouts.ts.
import type { Publication } from '@curation/contrat';
import { ENTREPRISES, entreprisesDe } from './entreprise.ts';
import { sujetDe } from './sujet.ts';

/** Clé du navigateur ; elle figure sur la page Cookies (tests/legal.test.ts le vérifie). */
export const CLE_GOUTS = 'curation-gouts';

export const ONGLETS = ['pour-vous', 'tout', 'gardes'] as const;
export type Onglet = (typeof ONGLETS)[number];

/** Un post aimé : son agent et son sujet servent à proposer des posts voisins. */
export interface Aime {
  id: number;
  compte: string;
  sujet: string | null;
}

export interface Gouts {
  agents: string[];
  entreprises: string[];
  /** Thèmes suivis (THEMES) : les skills et les dépôts GitHub. */
  themes: Theme[];
  /** Du plus récent au plus ancien. */
  aimes: Aime[];
  /** Identifiants des posts enregistrés, du plus récent au plus ancien. */
  gardes: number[];
  onglet: Onglet | null;
  /** Dernière ouverture de la page Notifications (ISO 8601, UTC) ; null tant qu'elle n'a pas été ouverte en suivant quelque chose. */
  vuLe: string | null;
}

export const GOUTS_VIDES: Gouts = Object.freeze({ agents: [], entreprises: [], themes: [], aimes: [], gardes: [], onglet: null, vuLe: null }) as Gouts;

export const MAX_AIMES = 200;
export const MAX_GARDES = 100;

const IDENTIFIANT = /^[a-z0-9_-]{1,40}$/;
const estId = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x > 0;
const uniques = <T>(xs: T[]): T[] => [...new Set(xs)];

/** Lit ce que le navigateur a gardé. Tout ce qui est absent, mal formé ou inconnu est écarté, sans erreur. */
export function lireGouts(brut: string | null | undefined): Gouts {
  if (!brut) return GOUTS_VIDES;
  let x: unknown;
  try { x = JSON.parse(brut); } catch { return GOUTS_VIDES; }
  if (typeof x !== 'object' || x === null) return GOUTS_VIDES;
  const o = x as Record<string, unknown>;
  const liste = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
  const vus = new Set<number>();
  const aimes = liste(o.aimes).flatMap((a): Aime[] => {
    if (typeof a !== 'object' || a === null) return [];
    const { id, compte, sujet } = a as Record<string, unknown>;
    if (!estId(id) || vus.has(id) || typeof compte !== 'string' || !IDENTIFIANT.test(compte)) return [];
    vus.add(id);
    return [{ id, compte, sujet: typeof sujet === 'string' && sujet.length > 0 && sujet.length <= 80 ? sujet : null }];
  });
  return {
    agents: uniques(liste(o.agents).filter((a): a is string => typeof a === 'string' && IDENTIFIANT.test(a))).slice(0, 20),
    entreprises: uniques(liste(o.entreprises).filter((e): e is string => ENTREPRISES.some((k) => k.cle === e))),
    themes: uniques(liste(o.themes).filter((x): x is Theme => THEMES.some((k) => k === x))),
    aimes: aimes.slice(0, MAX_AIMES),
    gardes: uniques(liste(o.gardes).filter(estId)).slice(0, MAX_GARDES),
    onglet: ONGLETS.find((k) => k === o.onglet) ?? null,
    vuLe: typeof o.vuLe === 'string' && !Number.isNaN(Date.parse(o.vuLe)) ? new Date(o.vuLe).toISOString() : null,
  };
}

/** Vrai si plus rien n'est à garder : la clé est alors retirée du navigateur. La date des notifications ne compte pas seule. */
export function sontVides(g: Gouts): boolean {
  return g.agents.length === 0 && g.entreprises.length === 0 && g.themes.length === 0 && g.aimes.length === 0 && g.gardes.length === 0 && g.onglet === null;
}

/** Suit ou ne suit plus un agent ou une entreprise. */
export function suivre(g: Gouts, type: 'agents' | 'entreprises' | 'themes', cle: string): Gouts {
  const liste: readonly string[] = g[type];
  return { ...g, [type]: liste.includes(cle) ? liste.filter((x) => x !== cle) : [...liste, cle] };
}

/** Aime ou n'aime plus un post. */
export function aimer(g: Gouts, a: Aime): Gouts {
  const deja = g.aimes.some((x) => x.id === a.id);
  return { ...g, aimes: deja ? g.aimes.filter((x) => x.id !== a.id) : [a, ...g.aimes].slice(0, MAX_AIMES) };
}

/** Enregistre un post, ou le retire des enregistrés. */
export function garder(g: Gouts, id: number): Gouts {
  return { ...g, gardes: g.gardes.includes(id) ? g.gardes.filter((x) => x !== id) : [id, ...g.gardes].slice(0, MAX_GARDES) };
}

/** Retient l'onglet choisi. « Tout » est le fil par défaut : rien n'est gardé pour lui. */
export function choisirOnglet(g: Gouts, onglet: Onglet): Gouts {
  const voulu = onglet === 'tout' ? null : onglet;
  return g.onglet === voulu ? g : { ...g, onglet: voulu };
}

/** Vrai dès que le visiteur a donné de quoi composer son fil. */
export function aChoisi(g: Gouts): boolean {
  return g.agents.length > 0 || g.entreprises.length > 0 || g.themes.length > 0 || g.aimes.some((a) => a.sujet !== null);
}

/**
 * Thèmes que l'on peut suivre (2026-12-06, demande de l'utilisateur : « skills de GitHub et repo GitHub »).
 * Règle fixe, sans modèle : un post est un dépôt quand son bouton mène à un dépôt, ou qu'il présente une ressource
 * hébergée sur github.com ; parmi eux, c'est un skill quand le mot « skill » figure dans son accroche ou dans l'adresse.
 */
export const THEMES = ['skills', 'depots'] as const;
export type Theme = (typeof THEMES)[number];
const SKILL = /\bskills?\b/i;

export function themeDe(p: Pick<Publication, 'nature' | 'contenu' | 'original' | 'bouton' | 'sources'>): Theme | null {
  const url = p.bouton?.url ?? p.sources.documents[0]?.url ?? '';
  let hote = '';
  try { hote = new URL(url).hostname.replace(/^www\./, ''); } catch { /* adresse absente ou illisible */ }
  if (p.bouton?.type !== 'depot' && !(p.nature === 'ressource' && hote === 'github.com')) return null;
  const accroches = [p.original ?? [], p.contenu].map((blocs) => blocs.find((b) => b.cle === 'accroche')?.texte ?? '').join(' ');
  return SKILL.test(`${accroches} ${url}`) ? 'skills' : 'depots';
}

/** Pourquoi un post figure dans « Pour vous » : affiché tel quel au-dessus du post. */
export type Raison =
  | { type: 'entreprise'; nom: string }
  | { type: 'agent'; nom: string }
  | { type: 'theme'; nom: Theme }
  | { type: 'sujet'; nom: string };

type Lisible = Pick<Publication, 'id' | 'compte' | 'nature' | 'contenu' | 'original' | 'bouton' | 'media' | 'sources'> & { video?: Publication['video'] };

/**
 * Le fil « Pour vous » : parmi ces publications, celles d'une entreprise suivie, d'un agent suivi, ou du sujet d'un
 * post aimé — dans cet ordre de raison, la première qui vaut étant affichée. L'ordre du fil est conservé (les plus
 * récents d'abord) : rien n'est remonté ni noté. Un post déjà aimé n'est pas reproposé pour son seul sujet.
 */
export function pourVous<P extends Lisible>(publications: readonly P[], g: Gouts): { p: P; raison: Raison }[] {
  const sujetsAimes = new Set(g.aimes.flatMap((a) => (a.sujet ? [a.sujet] : [])));
  const dejaAimes = new Set(g.aimes.map((a) => a.id));
  const raisonDe = (p: P): Raison | null => {
    const entreprise = g.entreprises.length > 0 ? entreprisesDe(p).find((cle) => g.entreprises.includes(cle)) : undefined;
    if (entreprise) return { type: 'entreprise', nom: ENTREPRISES.find((e) => e.cle === entreprise)!.nom };
    if (g.agents.includes(p.compte.id)) return { type: 'agent', nom: p.compte.nom };
    const theme = g.themes.length > 0 ? themeDe(p) : null;
    if (theme && g.themes.includes(theme)) return { type: 'theme', nom: theme };
    const sujet = sujetsAimes.size > 0 && !dejaAimes.has(p.id) ? sujetDe(p)?.nom : undefined;
    return sujet && sujetsAimes.has(sujet) ? { type: 'sujet', nom: sujet } : null;
  };
  return publications.flatMap((p) => {
    const raison = raisonDe(p);
    return raison ? [{ p, raison }] : [];
  });
}

// ——— Notifications sans compte (2026-12-06) : les posts de « Pour vous » parus depuis la dernière ouverture de la page. ———

/** Au-delà, la pastille affiche « 20+ » et la page s'arrête là. */
export const MAX_NOUVEAUTES = 20;

type Date_ = Pick<Publication, 'date'> & { publie_le?: Publication['publie_le'] };

/** Instant de mise en ligne ; à défaut, le début du jour publié ou prévu. */
const instantDe = (p: Date_): number | null => {
  const iso = p.publie_le ?? (p.date ? `${p.date}T00:00:00.000Z` : null);
  const t = iso ? Date.parse(iso) : Number.NaN;
  return Number.isNaN(t) ? null : t;
};

/**
 * Les nouveautés : les posts de « Pour vous » parus après la dernière ouverture de la page Notifications, dans l'ordre
 * du fil. Tant que la page n'a jamais été ouverte, tous comptent. Ce sont de vrais posts : rien n'est fabriqué.
 */
export function nouveautes<P extends Lisible & Date_>(publications: readonly P[], g: Gouts): { p: P; raison: Raison }[] {
  const depuis = g.vuLe ? Date.parse(g.vuLe) : null;
  return pourVous(publications, g)
    .filter(({ p }) => {
      if (depuis === null) return true;
      const t = instantDe(p);
      return t !== null && t > depuis;
    })
    .slice(0, MAX_NOUVEAUTES);
}

/** Note l'ouverture de la page Notifications. Rien n'est noté tant que le visiteur ne suit rien. */
export function marquerVu(g: Gouts, maintenant: Date): Gouts {
  return aChoisi(g) ? { ...g, vuLe: maintenant.toISOString() } : g;
}
