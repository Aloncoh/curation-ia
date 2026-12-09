/**
 * Fils personnalisés, notifications et bandeau Flash, sans compte : mêmes règles que le site
 * (apps/web/lib/gouts.ts et apps/web/lib/flash.ts), sur les publications déjà lues.
 *
 * Demande de l'utilisateur du 2026-12-09 (« Oui, lance », sur le plan : reprendre dans
 * l'application « Suivre », « Pour vous », « Enregistrés », les notifications et le Flash du site).
 * Tout ce que la personne suit, aime ou enregistre reste sur son téléphone (src/appareil/etat.tsx) ;
 * rien n'est envoyé, aucun compteur n'en est tiré. Règles fixes, sans modèle ni score.
 *
 * Les règles sont recopiées parce que le serveur de l'application ne lit que `packages/`
 * (metro.config.js) ; tests/gouts.test.ts compare chaque fonction avec celle du site, et la règle
 * « annonce de modèle » avec celle de la chaîne (src/selection/modeles.ts).
 */

import type { Publication as PublicationV1 } from '@curation/contrat';
import type { PublicationAvecAuteur } from '../donnees/source';
import { ENTREPRISES, entreprisesDe } from '../recherche/classement';
import { sujetDe } from '../sujets/sujet';

export const FILS = ['pour-vous', 'tout', 'gardes'] as const;
export type Fil = (typeof FILS)[number];

/** Thèmes que l'on peut suivre : les skills et les dépôts GitHub. */
export const THEMES = ['skills', 'depots'] as const;
export type Theme = (typeof THEMES)[number];

/** Ce que la personne suit et aime, tel que l'appareil le garde. */
export interface Gouts {
  agents: readonly string[];
  entreprises: readonly string[];
  themes: readonly Theme[];
  /** Posts aimés (identifiants). */
  jaimes: readonly string[];
  /** Sujet de chaque post aimé, quand il en a un : il sert à proposer des posts voisins. */
  sujetsAimes: Readonly<Record<string, string>>;
}

export const MAX_NOUVEAUTES = 20;

/** Pourquoi un post figure dans « Pour vous » : affiché tel quel au-dessus du post. */
export type Raison = { type: 'entreprise'; nom: string } | { type: 'agent'; nom: string } | { type: 'theme'; nom: Theme } | { type: 'sujet'; nom: string };

type Lisible = Pick<PublicationV1, 'nature' | 'contenu' | 'original' | 'bouton' | 'sources'>;
const SKILL = /\bskills?\b/i;

/** Un post est un dépôt quand son bouton mène à un dépôt, ou qu'il présente une ressource hébergée sur github.com ; un skill quand le mot « skill » figure dans son accroche ou son adresse. */
export function themeDe(p: Lisible): Theme | null {
  const url = p.bouton?.url ?? p.sources.documents[0]?.url ?? '';
  let hote = '';
  try {
    hote = new URL(url).hostname.replace(/^www\./, '');
  } catch {
    // adresse absente ou illisible
  }
  if (p.bouton?.type !== 'depot' && !(p.nature === 'ressource' && hote === 'github.com')) return null;
  const accroches = [p.original ?? [], p.contenu].map((blocs) => blocs.find((b) => b.cle === 'accroche')?.texte ?? '').join(' ');
  return SKILL.test(`${accroches} ${url}`) ? 'skills' : 'depots';
}

/** Vrai dès que la personne a donné de quoi composer son fil. */
export function aChoisi(g: Gouts): boolean {
  return g.agents.length > 0 || g.entreprises.length > 0 || g.themes.length > 0 || g.jaimes.some((id) => Boolean(g.sujetsAimes[id]));
}

/**
 * « Pour vous » : parmi ces publications, celles d'une entreprise suivie, d'un agent suivi, d'un thème suivi, ou du
 * sujet d'un post aimé — la première raison qui vaut est affichée. L'ordre du fil est conservé : rien n'est remonté ni
 * noté. Un post déjà aimé n'est pas reproposé pour son seul sujet. Un exemple de la maquette n'est jamais proposé.
 */
export function pourVous(elements: readonly PublicationAvecAuteur[], g: Gouts): { element: PublicationAvecAuteur; raison: Raison }[] {
  const sujetsAimes = new Set(g.jaimes.flatMap((id) => (g.sujetsAimes[id] ? [g.sujetsAimes[id]!] : [])));
  const raisonDe = (e: PublicationAvecAuteur): Raison | null => {
    const p = e.publication.api;
    if (!p) return null;
    const entreprise = g.entreprises.length > 0 ? entreprisesDe(p).find((cle) => g.entreprises.includes(cle)) : undefined;
    if (entreprise) return { type: 'entreprise', nom: ENTREPRISES.find((x) => x.cle === entreprise)!.nom };
    if (g.agents.includes(p.compte.id)) return { type: 'agent', nom: p.compte.nom };
    const theme = g.themes.length > 0 ? themeDe(p) : null;
    if (theme && g.themes.includes(theme)) return { type: 'theme', nom: theme };
    const sujet = sujetsAimes.size > 0 && !g.jaimes.includes(e.publication.id) ? sujetDe(p)?.nom : undefined;
    return sujet && sujetsAimes.has(sujet) ? { type: 'sujet', nom: sujet } : null;
  };
  return elements.flatMap((element) => {
    const raison = raisonDe(element);
    return raison ? [{ element, raison }] : [];
  });
}

/** Instant de mise en ligne ; à défaut, le début du jour publié. */
function instantDe(p: Pick<PublicationV1, 'date' | 'publie_le'>): number | null {
  const iso = p.publie_le ?? (p.date ? `${p.date}T00:00:00.000Z` : null);
  const t = iso ? Date.parse(iso) : Number.NaN;
  return Number.isNaN(t) ? null : t;
}

/** Les posts de « Pour vous » parus après la dernière ouverture des notifications ; tous tant qu'elles n'ont jamais été ouvertes. Vingt au plus. */
export function nouveautes(elements: readonly PublicationAvecAuteur[], g: Gouts, vuLe: string | null): { element: PublicationAvecAuteur; raison: Raison }[] {
  const depuis = vuLe ? Date.parse(vuLe) : null;
  return pourVous(elements, g)
    .filter(({ element }) => {
      if (depuis === null || Number.isNaN(depuis)) return true;
      const t = instantDe(element.publication.api!);
      return t !== null && t > depuis;
    })
    .slice(0, MAX_NOUVEAUTES);
}

// ——— Annonce d'un modèle (règle de la chaîne, src/selection/modeles.ts) ———

const FAMILLES =
  '(?:claude\\s+)?(?:opus|sonnet|haiku|fable|mythos|gemini|gemma|medgemma|gpt|grok|llama|mistral|magistral|devstral|deepseek|qwen|kimi|glm|minimax|nemotron|phi|olmo|molmo|ergo|seedance|seedream|flux|magi)[\\s-]*v?\\d';
const VERSIONNE = new RegExp(`\\b${FAMILLES}`, 'i');
const EN_TETE = new RegExp(`^(?:[\\w.-]+[\\s/])?${FAMILLES}`, 'i');
const VERBE = /\b(?:introducing|announcing|announces|meet|welcome|releases?|released|launch(?:es|ed)?|unveils?|debuts?|now available|is (?:here|live|out))\b/i;
const ANNONCE = new RegExp(`${VERBE.source}.*\\bmodels?\\b`, 'i');
const EXCLU =
  /\b(?:elevated errors?|errors? (?:for|with|on|in)|degraded|outage|incident|how to|how we|guide|tutorial|vs\.?|versus|builders|tips|things you didn|best ways|should|solves|demonstrat\w*|distill\w*|(?:pricing|business|maturity) model)\b/i;

/** Sortie d'un modèle : un modèle versionné en tête du titre ou annoncé par un verbe de lancement. */
export function annonceModele(titre: string): boolean {
  if (EXCLU.test(titre)) return false;
  return EN_TETE.test(titre) || (VERSIONNE.test(titre) && VERBE.test(titre)) || ANNONCE.test(titre);
}

// ——— Bandeau Flash : nouveaux modèles et nouveaux skills des 72 dernières heures ———

export const FENETRE_FLASH_MS = 72 * 60 * 60 * 1000;
export const TAILLE_FLASH = 6;
export type GenreFlash = 'modele' | 'skill';

export function genreFlash(p: PublicationV1): GenreFlash | null {
  if (themeDe(p) === 'skills') return 'skill';
  if (p.nature !== 'actualite' || sujetDe(p)?.domaine !== 'modele') return null;
  const titres = p.sources.documents.map((d) => d.titre).filter((x): x is string => Boolean(x));
  return titres.some(annonceModele) ? 'modele' : null;
}

/** Du plus récent au plus ancien, six au plus. Le résumé affiché est l'accroche du post : aucun texte n'est rédigé pour le bandeau. */
export function flash(elements: readonly PublicationAvecAuteur[], maintenant: Date, taille = TAILLE_FLASH): { element: PublicationAvecAuteur; genre: GenreFlash }[] {
  const fin = maintenant.getTime();
  return elements
    .flatMap((element) => {
      const p = element.publication.api;
      const t = p && p.statut === 'publie' && p.publie_le ? Date.parse(p.publie_le) : Number.NaN;
      if (!p || Number.isNaN(t) || t > fin || fin - t > FENETRE_FLASH_MS) return [];
      const genre = genreFlash(p);
      return genre ? [{ element, genre, t, id: p.id }] : [];
    })
    .sort((a, b) => b.t - a.t || b.id - a.id)
    .slice(0, taille)
    .map(({ element, genre }) => ({ element, genre }));
}
