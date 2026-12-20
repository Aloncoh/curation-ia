// Comparaisons de modèles à partir de l'API gratuite d'Artificial Analysis (documentation et conditions lues le 2026-12-20).
// Les valeurs sont celles d'Artificial Analysis : jamais mesurées, corrigées ni complétées par nous (Data Platform Terms v1.1, §3.1).
// Conditions retenues : clé côté serveur (en-tête `x-api-key`), 100 requêtes par 24 h, crédit obligatoire à chaque affichage (§5),
// pas de fichier de données brutes redistribué (§2.4) — rien de la réponse n'est donc écrit sur disque ni en base.
// Ce que le palier gratuit autorise à PUBLIER reste à trancher par l'utilisateur (docs/visuels.md §3) : ce module ne publie rien.
import { MENTION_ILLUSTRATION } from '../analysis/publication.ts';
import { safeGet, type FetchPolicy, type Resolver, type Transport } from '../collect/safe-fetch.ts';
import { BARRES_MAX, BARRES_MIN, LONGUEUR_MAX_NOM_BARRE, type Montage } from '../media/montage.ts';
import type { Compte } from '../media/style.ts';

export const URL_MODELES = 'https://artificialanalysis.ai/api/v2/language/models/free';
export const POLITIQUE_AA: FetchPolicy = { allowedHosts: ['artificialanalysis.ai'], timeoutMs: 20_000, maxBytes: 6_000_000 };
/** Formule exigée pour les données citées (Data Platform Terms v1.1, §2.3 et §5.1). */
export const ATTRIBUTION_AA = 'Source: Artificial Analysis (artificialanalysis.ai)';
/** Garde-fou de quota : la liste tient en deux pages d'après la documentation ; on ne va jamais au-delà de cinq. */
const PAGES_MAX = 5;

export interface ModeleAA {
  id: string;
  nom: string;
  editeur: string;
  /** Artificial Analysis Intelligence Index, ou null si non publié pour ce modèle. */
  indice: number | null;
  /** Prix de sortie, dollars par million de jetons. */
  prixSortie: number | null;
  /** Débit moyen de sortie, jetons par seconde (`performance_v3`). */
  debit: number | null;
}

const nombre = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const texte = (v: unknown): string | null => (typeof v === 'string' && v.trim().length > 0 ? v.trim() : null);
const objet = (v: unknown): Record<string, unknown> => (v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/** Lit une page de réponse. Une entrée sans nom ni éditeur est écartée ; une valeur absente reste `null`, jamais zéro. */
export function lirePage(corps: string): { version: number | null; modeles: ModeleAA[]; suite: boolean } {
  const racine = objet(JSON.parse(corps));
  const donnees = Array.isArray(racine.data) ? racine.data : [];
  const modeles = donnees.flatMap((brut): ModeleAA[] => {
    const m = objet(brut);
    const nom = texte(m.name);
    const editeur = texte(objet(m.model_creator).name);
    const id = texte(m.id) ?? texte(m.slug);
    if (!nom || !editeur || !id) return [];
    return [{
      id, nom, editeur,
      indice: nombre(objet(m.evaluations).artificial_analysis_intelligence_index),
      prixSortie: nombre(objet(m.pricing).price_1m_output_tokens),
      debit: nombre(objet(m.performance_v3).mean_output_tokens_per_second),
    }];
  });
  return { version: nombre(racine.intelligence_index_version), modeles, suite: objet(racine.pagination).has_more === true };
}

/** Relevé complet. La clé ne figure dans aucun message d'erreur ni aucune trace. */
export async function releverModeles(cle: string | undefined, deps: { resolve?: Resolver; transport?: Transport } = {}): Promise<{ version: number | null; modeles: ModeleAA[] }> {
  if (!cle?.trim()) throw new Error('Clé absente : ARTIFICIAL_ANALYSIS_API_KEY');
  const modeles: ModeleAA[] = [];
  let version: number | null = null;
  for (let page = 1; page <= PAGES_MAX; page += 1) {
    const reponse = await safeGet(`${URL_MODELES}?page=${page}`, POLITIQUE_AA, { accept: 'application/json', 'x-api-key': cle.trim() }, deps);
    const lue = lirePage(reponse.body.toString('utf8'));
    version ??= lue.version;
    modeles.push(...lue.modeles);
    if (!lue.suite) break;
  }
  return { version, modeles };
}

const JOUR = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'Europe/Paris' });
/** Valeur affichée : telle que publiée, à une décimale au plus. */
const afficher = (v: number) => String(Math.round(v * 10) / 10);
const nomIndice = (version: number | null) => `Artificial Analysis Intelligence Index${version === null ? '' : ` v${version}`}`;

export interface OptionsComparaison {
  id: string;
  compte: Compte;
  releve: Date;
  version: number | null;
  /** Logo local (`data:`) d'un éditeur, ou null. */
  logo: (editeur: string) => string | null;
}

/**
 * Classement des modèles les mieux notés. Le sous-titre dit combien de modèles notés ont été écartés : un extrait ne doit pas
 * passer pour la liste entière (§3.2). Renvoie null s'il n'y a pas assez de modèles notés.
 */
export function montageClassement(modeles: ModeleAA[], options: OptionsComparaison & { nombre: number }): Montage | null {
  const notes = modeles.filter((m) => m.indice !== null && m.nom.length <= LONGUEUR_MAX_NOM_BARRE).sort((a, b) => b.indice! - a.indice!);
  const n = Math.min(Math.max(options.nombre, BARRES_MIN), BARRES_MAX);
  if (notes.length < BARRES_MIN) return null;
  const retenus = notes.slice(0, n);
  return {
    id: options.id, gabarit: 'classement', compte: options.compte,
    titre: `Top ${retenus.length} models by intelligence index`,
    surtitre: `As of ${JOUR.format(options.releve)}`,
    mesure: `${nomIndice(options.version)} · top ${retenus.length} of ${notes.length} scored`,
    barres: retenus.map((m) => ({ nom: m.nom, editeur: m.editeur, valeur: Math.round(m.indice! * 10) / 10, logo: options.logo(m.editeur) })),
    image: null, apres: null, etiquettes: [], lignes: [], etapes: [], loupe: null,
    source: ATTRIBUTION_AA, mention: MENTION_ILLUSTRATION,
  };
}

/** Face-à-face : seules les lignes dont les deux valeurs sont publiées figurent ; à égalité, aucun côté n'est mis en avant. */
export function montageDuel(a: ModeleAA, b: ModeleAA, options: OptionsComparaison): Montage | null {
  const ligne = (libelle: string, va: number | null, vb: number | null, format: (v: number) => string, plusHautGagne: boolean) =>
    va === null || vb === null ? [] : [{ libelle, a: format(va), b: format(vb), meilleur: va === vb ? null : (va > vb) === plusHautGagne ? ('a' as const) : ('b' as const) }];
  const lignes = [
    ...ligne(options.version === null ? 'Intelligence Index' : `Intelligence Index v${options.version}`, a.indice, b.indice, afficher, true),
    ...ligne('Output price per 1M tokens', a.prixSortie, b.prixSortie, (v) => `$${afficher(v)}`, false),
    ...ligne('Output tokens per second', a.debit, b.debit, (v) => String(Math.round(v)), true),
  ];
  if (lignes.length === 0) return null;
  const camp = (m: ModeleAA) => ({ nom: m.nom, editeur: m.editeur, logo: options.logo(m.editeur) });
  return {
    id: options.id, gabarit: 'duel', compte: options.compte,
    titre: `${a.nom} vs ${b.nom}`,
    surtitre: `As of ${JOUR.format(options.releve)}`,
    duel: { a: camp(a), b: camp(b), lignes },
    image: null, apres: null, etiquettes: [], lignes: [], etapes: [], loupe: null,
    source: ATTRIBUTION_AA, mention: MENTION_ILLUSTRATION,
  };
}

/**
 * Valeur citée dans un post (décision de l'utilisateur du 2026-12-20 : « Citer une valeur »). C'est l'usage que le palier gratuit
 * permet sans accord : une valeur isolée, avec le crédit exigé et un lien, jamais un tableau (§2.3 c). Le nom est celui
 * d'Artificial Analysis, variante comprise (« (max) »), pour ne pas prêter la note d'une variante à une autre.
 */
export interface ValeurCitee {
  auteur: 'Artificial Analysis';
  modele: string;
  mesure: string;
  valeur: number;
  /** Jour du relevé, ISO 8601 (UTC). Une note peut changer : la date fait partie de la citation. */
  releve: string;
  credit: typeof ATTRIBUTION_AA;
  lien: 'https://artificialanalysis.ai';
}

const normaliser = (nom: string) => nom.toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9.]+/g, ' ').trim();

/**
 * Cherche le modèle d'un post par son nom exact, variante entre parenthèses mise à part. Aucune ressemblance approchée : un nom
 * qui ne correspond pas exactement ne reçoit aucune note. S'il existe plusieurs variantes notées, la mieux notée est citée,
 * sous son nom complet. Renvoie null si le modèle est absent ou non noté.
 */
export function valeurCitee(produit: string, editeur: string | null, modeles: ModeleAA[], version: number | null, releve: Date): ValeurCitee | null {
  const cible = normaliser(produit);
  if (cible.length === 0) return null;
  const candidats = modeles
    .filter((m) => m.indice !== null && normaliser(m.nom) === cible && (editeur === null || normaliser(m.editeur) === normaliser(editeur)))
    .sort((a, b) => b.indice! - a.indice!);
  const m = candidats[0];
  if (!m) return null;
  return {
    auteur: 'Artificial Analysis', modele: m.nom, mesure: nomIndice(version), valeur: Math.round(m.indice! * 10) / 10,
    releve: releve.toISOString().slice(0, 10), credit: ATTRIBUTION_AA, lien: 'https://artificialanalysis.ai',
  };
}

/** Phrase de la citation, en anglais comme les textes des images ; le site la traduira avec ses propres libellés. */
export const phraseValeurCitee = (v: ValeurCitee) => `${v.modele} scores ${v.valeur} on the ${v.mesure} (as of ${JOUR.format(new Date(`${v.releve}T12:00:00Z`))}). ${v.credit}`;
