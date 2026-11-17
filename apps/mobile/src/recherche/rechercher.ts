/**
 * Recherche locale des publications (M1, données d'exemple).
 *
 * Même signature que la future fonction du serveur (ADR 0008) :
 * `rechercher(requete, { tri, curseur })`. Quand l'API v1 exposera la recherche,
 * la source de données l'appellera à la place de ce module, sans changer l'écran.
 *
 * Méthode, sans prétention sémantique :
 * - mots comparés sans majuscules ni accents ; début de mot accepté dès 3 lettres
 *   (« secur » trouve « sécurité ») ; mots de 1 ou 2 lettres comparés en entier ;
 * - pluriel simple toléré (« images » trouve « image ») ;
 * - termes proches du lexique (« code review » ↔ « revue de code ») ;
 * - tous les termes de la requête doivent être trouvés (mots vides ignorés) ;
 * - pertinence : somme des poids des champs où chaque terme est trouvé.
 *   Ce classement dit où le mot apparaît ; il ne juge pas la qualité.
 */

import type { Compte, Publication } from '../donnees/types';
import { GROUPES_DE_TERMES_PROCHES, MOTS_VIDES } from './lexique';
import { decouperMots, normaliserAvecPositions, singulier, type Mot, type TexteNormalise } from './normaliser';

export type Tri = 'pertinence' | 'recents';

export interface OptionsRecherche {
  tri?: Tri;
  curseur?: string | null;
  limite?: number;
}

export interface Segment {
  texte: string;
  surligne: boolean;
}

/** Champs communs à toutes les publications ; leur nom affiché vient du catalogue de la langue. */
export type ChampFixe = 'ressource' | 'titre' | 'categories' | 'compte' | 'apercu';

export interface Extrait {
  /** Nom d'origine du champ (titre de section pour une section). */
  champ: string;
  /** `null` : une section de la publication, dont le titre est du contenu. */
  cle: ChampFixe | null;
  segments: Segment[];
}

export interface TermeProche {
  saisie: string;
  equivalents: string[];
}

export interface ResultatRecherche {
  publication: Publication;
  auteur: Compte | null;
  score: number;
  titre: Segment[];
  extrait: Extrait | null;
  /** Vrai si au moins un terme n'a été trouvé que grâce au lexique. */
  viaTermesProches: boolean;
}

export interface ReponseRecherche {
  requete: string;
  tri: Tri;
  termesProches: TermeProche[];
  total: number;
  resultats: ResultatRecherche[];
  curseurSuivant: string | null;
}

export const LONGUEUR_MAX_REQUETE = 100;
export const LIMITE_PAR_DEFAUT = 20;
const LONGUEUR_EXTRAIT = 170;

// ---------------------------------------------------------------------------
// Index

interface ChampIndexe {
  libelle: string;
  cle: ChampFixe | null;
  poids: number;
  texte: string;
  normalise: TexteNormalise;
  mots: Mot[];
  /** Autorise un fragment au milieu d'un mot (noms de ressource et de compte). */
  infixe: boolean;
  /** Peut servir d'aperçu dans les résultats. */
  extrait: boolean;
  estTitre: boolean;
}

interface DocumentIndexe {
  publication: Publication;
  auteur: Compte | null;
  champs: ChampIndexe[];
}

export interface IndexRecherche {
  documents: DocumentIndexe[];
}

function champ(libelle: string, poids: number, texte: string | null, options: Partial<ChampIndexe> = {}): ChampIndexe | null {
  if (!texte || !texte.trim()) return null;
  const normalise = normaliserAvecPositions(texte);
  return {
    libelle,
    cle: null,
    poids,
    texte,
    normalise,
    mots: decouperMots(normalise.norme),
    infixe: false,
    extrait: false,
    estTitre: false,
    ...options,
  };
}

export function indexer(publications: Publication[], comptes: Compte[]): IndexRecherche {
  const parId = new Map(comptes.map((c) => [c.id, c]));
  return {
    documents: publications.map((publication) => {
      const auteur = parId.get(publication.compteId) ?? null;
      const ressource = [publication.ressource, publication.version].filter(Boolean).join(' ') || null;
      const champs = [
        champ('Ressource', 6, ressource, { infixe: true, cle: 'ressource' }),
        champ('Titre', 5, publication.titre, { estTitre: true, cle: 'titre' }),
        champ('Catégories', 4, publication.categories.join(' · '), { extrait: true, cle: 'categories' }),
        champ('Compte', 3, auteur ? `${auteur.nom} @${auteur.identifiant}` : null, { infixe: true, cle: 'compte' }),
        champ('Aperçu', 2, publication.description, { extrait: true, cle: 'apercu' }),
        ...publication.sections.map((s) => champ(s.titre, 1, s.texte, { extrait: true })),
      ].filter((c): c is ChampIndexe => c !== null);
      return { publication, auteur, champs };
    }),
  };
}

// ---------------------------------------------------------------------------
// Analyse de la requête

interface Variante {
  mots: string[];
  /** Vrai si la variante vient du lexique et diffère de la saisie. */
  proche: boolean;
  /** Mot entier exigé (forme au singulier d'un mot saisi) : pas de début de mot. */
  exact?: boolean;
}

interface Concept {
  saisie: string;
  variantes: Variante[];
}

interface GroupePrepare {
  expressions: { affichage: string; mots: string[] }[];
}

const GROUPES: GroupePrepare[] = GROUPES_DE_TERMES_PROCHES.map((groupe) => ({
  expressions: groupe.map((affichage) => ({
    affichage,
    mots: decouperMots(normaliserAvecPositions(affichage).norme).map((m) => m.mot),
  })),
}));

const egaux = (a: string, b: string) => a === b || singulier(a) === singulier(b);

function expressionEn(mots: string[], position: number) {
  let meilleure: { groupe: GroupePrepare; longueur: number; affichage: string } | null = null;
  for (const groupe of GROUPES) {
    for (const expression of groupe.expressions) {
      const n = expression.mots.length;
      if (n === 0 || position + n > mots.length) continue;
      if (meilleure && n <= meilleure.longueur) continue;
      if (expression.mots.every((m, k) => egaux(mots[position + k] ?? '', m))) {
        meilleure = { groupe, longueur: n, affichage: expression.affichage };
      }
    }
  }
  return meilleure;
}

export interface RequeteAnalysee {
  requete: string;
  concepts: Concept[];
  termesProches: TermeProche[];
}

export function nettoyerRequete(requete: string): string {
  return requete.replace(/\s+/g, ' ').trim().slice(0, LONGUEUR_MAX_REQUETE).trim();
}

export function analyserRequete(brute: string): RequeteAnalysee {
  const requete = nettoyerRequete(typeof brute === 'string' ? brute : '');
  const mots = decouperMots(normaliserAvecPositions(requete).norme).map((m) => m.mot);
  const auMoinsUnMotUtile = mots.some((m) => !MOTS_VIDES.has(m));
  const concepts: Concept[] = [];
  const termesProches: TermeProche[] = [];

  let i = 0;
  while (i < mots.length) {
    const expression = expressionEn(mots, i);
    if (expression) {
      const saisieMots = mots.slice(i, i + expression.longueur);
      concepts.push({
        saisie: saisieMots.join(' '),
        variantes: expression.groupe.expressions.map((e) => ({
          mots: e.mots,
          proche: !(e.mots.length === saisieMots.length && e.mots.every((m, k) => egaux(saisieMots[k] ?? '', m))),
        })),
      });
      termesProches.push({
        saisie: expression.affichage,
        equivalents: expression.groupe.expressions.map((e) => e.affichage).filter((a) => a !== expression.affichage),
      });
      i += expression.longueur;
      continue;
    }
    const mot = mots[i] as string;
    i += 1;
    if (auMoinsUnMotUtile && MOTS_VIDES.has(mot)) continue;
    const variantes: Variante[] = [{ mots: [mot], proche: false }];
    if (singulier(mot) !== mot) variantes.push({ mots: [singulier(mot)], proche: false, exact: true });
    concepts.push({ saisie: mot, variantes });
  }
  return { requete, concepts, termesProches };
}

// ---------------------------------------------------------------------------
// Correspondances

function comparerMot(motDocument: string, terme: string, infixe: boolean, exact = false): number {
  if (motDocument === terme) return 1;
  if (exact) return 0;
  if (terme.length >= 3 && motDocument.startsWith(terme)) return 0.8;
  if (infixe && terme.length >= 4 && motDocument.includes(terme)) return 0.5;
  return 0;
}

interface Occurrence {
  debut: number;
  fin: number;
  qualite: number;
}

function occurrences(c: ChampIndexe, variante: string[], exact = false): Occurrence[] {
  const trouvees: Occurrence[] = [];
  const n = variante.length;
  for (let i = 0; i + n <= c.mots.length; i += 1) {
    let qualite = 1;
    for (let k = 0; k < n; k += 1) {
      const q = comparerMot(c.mots[i + k]!.mot, variante[k]!, c.infixe && n === 1, exact);
      if (q === 0) {
        qualite = 0;
        break;
      }
      qualite = Math.min(qualite, q);
    }
    if (qualite > 0) trouvees.push({ debut: c.mots[i]!.debut, fin: c.mots[i + n - 1]!.fin, qualite });
  }
  return trouvees;
}

interface Evaluation {
  score: number;
  viaTermesProches: boolean;
  /** Pour chaque champ : ses occurrences (positions dans le texte normalisé). */
  parChamp: Map<ChampIndexe, Occurrence[]>;
  meilleurChampExtrait: ChampIndexe | null;
}

function evaluer(document: DocumentIndexe, concepts: Concept[]): Evaluation | null {
  let score = 0;
  let viaTermesProches = false;
  const parChamp = new Map<ChampIndexe, Occurrence[]>();
  let meilleurChampExtrait: ChampIndexe | null = null;
  let meilleurScoreExtrait = 0;

  for (const concept of concepts) {
    let meilleur = 0;
    let meilleurEstProche = false;
    for (const c of document.champs) {
      for (const variante of concept.variantes) {
        const trouvees = occurrences(c, variante.mots, variante.exact);
        if (trouvees.length === 0) continue;
        parChamp.set(c, [...(parChamp.get(c) ?? []), ...trouvees]);
        const qualite = Math.max(...trouvees.map((o) => o.qualite));
        const s = c.poids * qualite * (variante.proche ? 0.8 : 1) * (variante.mots.length > 1 ? 1.1 : 1);
        if (s > meilleur) {
          meilleur = s;
          meilleurEstProche = variante.proche;
        }
        if (c.extrait && s > meilleurScoreExtrait) {
          meilleurScoreExtrait = s;
          meilleurChampExtrait = c;
        }
      }
    }
    if (meilleur === 0) return null;
    score += meilleur;
    viaTermesProches ||= meilleurEstProche;
  }
  return { score: Math.round(score * 100) / 100, viaTermesProches, parChamp, meilleurChampExtrait };
}

// ---------------------------------------------------------------------------
// Surlignage et extraits

function versOrigine(c: ChampIndexe, occurrencesNormalisees: Occurrence[]) {
  const plages = occurrencesNormalisees
    .map((o) => ({ debut: c.normalise.debut[o.debut] ?? 0, fin: c.normalise.fin[o.fin - 1] ?? c.texte.length }))
    .sort((a, b) => a.debut - b.debut);
  const fusionnees: { debut: number; fin: number }[] = [];
  for (const p of plages) {
    const derniere = fusionnees[fusionnees.length - 1];
    if (derniere && p.debut <= derniere.fin) derniere.fin = Math.max(derniere.fin, p.fin);
    else fusionnees.push({ ...p });
  }
  return fusionnees;
}

function segmenter(texte: string, plages: { debut: number; fin: number }[], debut = 0, fin = texte.length): Segment[] {
  const segments: Segment[] = [];
  let curseur = debut;
  for (const p of plages) {
    const d = Math.max(p.debut, curseur);
    const f = Math.min(p.fin, fin);
    if (f <= d) continue;
    if (d > curseur) segments.push({ texte: texte.slice(curseur, d), surligne: false });
    segments.push({ texte: texte.slice(d, f), surligne: true });
    curseur = f;
  }
  if (curseur < fin) segments.push({ texte: texte.slice(curseur, fin), surligne: false });
  return segments;
}

function fenetre(texte: string, premiere: number): { debut: number; fin: number } {
  if (texte.length <= LONGUEUR_EXTRAIT) return { debut: 0, fin: texte.length };
  let debut = Math.max(0, premiere - 50);
  if (debut > 0) {
    const espace = texte.lastIndexOf(' ', debut);
    debut = espace > 0 ? espace + 1 : debut;
  }
  let fin = Math.min(texte.length, debut + LONGUEUR_EXTRAIT);
  if (fin < texte.length) {
    const espace = texte.lastIndexOf(' ', fin);
    fin = espace > debut ? espace : fin;
  }
  return { debut, fin };
}

function extraitDe(c: ChampIndexe, occ: Occurrence[]): Extrait {
  const plages = versOrigine(c, occ);
  const { debut, fin } = fenetre(c.texte, plages[0]?.debut ?? 0);
  const segments = segmenter(c.texte, plages, debut, fin);
  if (debut > 0) segments.unshift({ texte: '… ', surligne: false });
  if (fin < c.texte.length) segments.push({ texte: ' …', surligne: false });
  return { champ: c.libelle, cle: c.cle, segments };
}

function construireResultat(document: DocumentIndexe, e: Evaluation): ResultatRecherche {
  const titre = document.champs.find((c) => c.estTitre);
  const occTitre = titre ? e.parChamp.get(titre) : undefined;
  const segmentsTitre =
    titre && occTitre ? segmenter(titre.texte, versOrigine(titre, occTitre)) : [{ texte: document.publication.titre, surligne: false }];

  let extrait: Extrait | null = null;
  if (e.meilleurChampExtrait) {
    extrait = extraitDe(e.meilleurChampExtrait, e.parChamp.get(e.meilleurChampExtrait) ?? []);
  } else {
    const apercu = document.champs.find((c) => c.libelle === 'Aperçu');
    if (apercu) extrait = extraitDe(apercu, []);
  }
  return {
    publication: document.publication,
    auteur: document.auteur,
    score: e.score,
    titre: segmentsTitre,
    extrait,
    viaTermesProches: e.viaTermesProches,
  };
}

// ---------------------------------------------------------------------------
// Point d'entrée

function lireCurseur(curseur: string | null | undefined): number {
  if (curseur == null || curseur === '') return 0;
  if (!/^\d{1,6}$/.test(curseur)) throw new Error('Curseur de recherche invalide');
  return Number(curseur);
}

export function rechercherDansIndex(index: IndexRecherche, requeteBrute: string, options: OptionsRecherche = {}): ReponseRecherche {
  const tri: Tri = options.tri === 'recents' ? 'recents' : 'pertinence';
  const limite = Math.min(Math.max(Math.trunc(options.limite ?? LIMITE_PAR_DEFAUT), 1), 50);
  const debut = lireCurseur(options.curseur);
  const { requete, concepts, termesProches } = analyserRequete(requeteBrute);

  if (concepts.length === 0) {
    return { requete, tri, termesProches: [], total: 0, resultats: [], curseurSuivant: null };
  }

  const trouves: ResultatRecherche[] = [];
  for (const document of index.documents) {
    const e = evaluer(document, concepts);
    if (e) trouves.push(construireResultat(document, e));
  }

  const parDate = (a: ResultatRecherche, b: ResultatRecherche) => (b.publication.date ?? '').localeCompare(a.publication.date ?? '');
  const parId = (a: ResultatRecherche, b: ResultatRecherche) => a.publication.id.localeCompare(b.publication.id);
  trouves.sort((a, b) =>
    tri === 'recents' ? parDate(a, b) || b.score - a.score || parId(a, b) : b.score - a.score || parDate(a, b) || parId(a, b),
  );

  const page = trouves.slice(debut, debut + limite);
  return {
    requete,
    tri,
    termesProches,
    total: trouves.length,
    resultats: page,
    curseurSuivant: debut + limite < trouves.length ? String(debut + limite) : null,
  };
}
