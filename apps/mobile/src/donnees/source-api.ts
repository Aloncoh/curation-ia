/**
 * Source « api-v1 » : lit le serveur partagé avec le site (ADR 0010), en lecture seule.
 *
 * - Chaque réponse est validée par les schémas de `@curation/contrat` avant d'atteindre un écran ;
 *   une réponse qui ne respecte pas le contrat est une erreur, jamais un affichage partiel.
 * - Rien n'est inventé : le titre affiché est l'accroche de la publication, les liens sont les
 *   documents cités, les passages gardent leur état « retrouvé » ou « à vérifier ».
 * - La publication d'origine est conservée telle quelle dans `api` : le texte, l'original et la
 *   traduction sont rendus par src/ui/texte-api.tsx.
 * - Aucun secret : l'API est publique ; aucune donnée de la personne n'est envoyée, sauf sa recherche.
 */

import {
  Erreur,
  PageFil as PageFilV1,
  Publication as PublicationV1,
  ReponseCompte,
  ReponseComptes,
  ReponseRecherche as ReponseRechercheV1,
  ReponseVideos,
  type VideoChaine,
  type Compte as CompteV1,
  type Langue,
} from '@curation/contrat';
import { textesDe } from '@curation/textes';
import type { ReponseRecherche } from '../recherche/rechercher';
import { sujetDe, titreAnnonce } from '../sujets/sujet';
import { CLES_IMAGES } from '../ui/images';
import type { PublicationAvecAuteur, SourceDeDonnees } from './source';
import type { Compte, Visuel } from './types';

export interface OptionsSourceApi {
  /** Base de l'API, sans `/api/v1` (le site, ou un relais local pour l'aperçu web). */
  api: string;
  /** Site qui sert les médias : les chemins `/medias/…` et `/marque/…` lui sont rattachés. */
  site: string;
  langue: Langue;
  fetch?: typeof fetch;
  delaiMs?: number;
}

export class ErreurApi extends Error {
  readonly statut: number | null;
  constructor(message: string, statut: number | null) {
    super(message);
    this.name = 'ErreurApi';
    this.statut = statut;
  }
}

interface Schema<T> {
  safeParse(valeur: unknown): { success: true; data: T } | { success: false };
}

/** Pages lues au plus pour remplir un fil filtré par nature (actualités ou ressources). */
const PAGES_MAX_FILTRE = 3;
/** Un fil filtré s'arrête de chercher dès qu'il a ce nombre de publications. */
const MINIMUM_FILTRE = 8;

const sansBarreFinale = (base: string) => base.replace(/\/+$/, '');

/** Adresse d'un média : https telle quelle, chemin du site rattaché au site ; tout le reste est refusé. */
export function urlAbsolue(site: string, chemin: string): string | null {
  if (/^https:\/\//i.test(chemin)) return chemin;
  if (chemin.startsWith('/') && !chemin.startsWith('//')) return `${sansBarreFinale(site)}${chemin}`;
  return null;
}

/** « github.com/owner/depot » : l'adresse d'un document cité, lisible, sans paramètres. */
export function adresseCourte(url: string): string {
  const sansProtocole = url.replace(/^https?:\/\//i, '').replace(/^www\./i, '');
  const sansSuite = (sansProtocole.split(/[?#]/)[0] ?? '').replace(/\/+$/, '');
  return sansSuite.length > 64 ? `${sansSuite.slice(0, 63)}…` : sansSuite;
}

export function compteDepuisApi(c: CompteV1): Compte {
  const cle = `agent-${c.id}`;
  return {
    id: c.id,
    nom: c.nom,
    identifiant: c.identifiant,
    type: c.type,
    provisoire: false,
    // Avatars des six agents embarqués dans l'application ; un compte inconnu reçoit la mascotte.
    avatar: CLES_IMAGES.includes(cle) ? cle : '',
    biographie: c.bio,
    specialite: c.specialite || null,
  };
}

/** Nom du sujet pour la couverture : titre du carrousel ou du schéma, sinon le dépôt, sinon l'hôte de la source. */
function nomDuSujet(p: PublicationV1): string {
  if (p.media && p.media.type !== 'image') return p.media.titre;
  const segments = (p.bouton?.cible ?? '').split('/').filter(Boolean);
  if (segments[0] === 'github.com' && segments[2]) return segments[2];
  return segments[0] ?? p.compte.nom;
}

/**
 * Chaque post a une image : le montage servi par le site quand il existe, sinon une couverture
 * dessinée par l'application (fond de l'agent et nom du sujet, sans rien inventer).
 */
function visuelDepuisApi(p: PublicationV1, site: string): Visuel {
  if (p.media?.type === 'image') {
    const uri = urlAbsolue(site, p.media.src);
    if (uri) return { type: 'image', uri, alt: p.media.alt, largeur: p.media.largeur, hauteur: p.media.hauteur };
  }
  const sujet = sujetDe(p);
  return {
    type: 'couverture',
    fond: p.fond ? urlAbsolue(site, p.fond) : null,
    titre: nomDuSujet(p),
    compteId: p.compte.id,
    sujet,
    annonce: titreAnnonce(p, sujet),
    graine: p.id,
    agentNom: p.compte.nom,
  };
}

export function publicationDepuisApi(p: PublicationV1, site: string): PublicationAvecAuteur {
  const paragraphe = (cle: string) => p.contenu.find((b) => b.type === 'paragraphe' && b.cle === cle)?.texte ?? null;
  const premier = p.contenu[0];
  const titre = paragraphe('accroche') ?? (premier ? (premier.type === 'element' ? premier.nom : premier.texte) : '');
  const liens = p.sources.documents
    .map((d) => d.url)
    .filter((url): url is string => typeof url === 'string' && url.startsWith('https://'))
    .map((url) => ({ libelle: adresseCourte(url), url }));
  return {
    auteur: compteDepuisApi(p.compte),
    publication: {
      id: String(p.id),
      // Pour l'application : une actualité, ou une ressource pour construire (ressource, sélection).
      nature: p.nature === 'actualite' ? 'actualite' : 'projet',
      estExemple: false,
      compteId: p.compte.id,
      titre,
      titrePassages: p.sources.passages.map((x) => ({ texte: x.texte, retrouve: x.trouve })),
      description: paragraphe('description'),
      ressource: null,
      version: null,
      categories: [],
      date: p.date,
      libelleDate: '',
      sections: [],
      attributions: [],
      questionsATester: [],
      mesures: [],
      source: liens[0] ?? null,
      liens: liens.slice(1),
      visuel: visuelDepuisApi(p, site),
      bouton: null,
      api: p,
    },
  };
}

export function creerSourceApi(options: OptionsSourceApi): SourceDeDonnees {
  const { langue } = options;
  const api = sansBarreFinale(options.api);
  const site = sansBarreFinale(options.site);
  const delai = options.delaiMs ?? 15_000;
  const textes = textesDe(langue);
  // Le profil demande le compte et ses publications : une seule requête sert les deux.
  const comptesRecents = new Map<string, { quand: number; reponse: Promise<ReponseCompte | null> }>();

  async function lire<T>(chemin: string, parametres: Record<string, string | null | undefined>, schema: Schema<T>): Promise<T | null> {
    const requete = [`langue=${langue}`];
    for (const [cle, valeur] of Object.entries(parametres)) if (valeur) requete.push(`${cle}=${encodeURIComponent(valeur)}`);
    const appel = options.fetch ?? fetch;
    const controleur = new AbortController();
    const minuteur = setTimeout(() => controleur.abort(), delai);
    let reponse: Response;
    try {
      reponse = await appel(`${api}/api/v1${chemin}?${requete.join('&')}`, { headers: { accept: 'application/json' }, signal: controleur.signal });
    } catch (erreur) {
      throw new ErreurApi(erreur instanceof Error ? erreur.message : String(erreur), null);
    } finally {
      clearTimeout(minuteur);
    }
    if (reponse.status === 404) return null;
    let corps: unknown;
    try {
      corps = await reponse.json();
    } catch {
      throw new ErreurApi(`HTTP ${reponse.status}`, reponse.status);
    }
    if (!reponse.ok) {
      const erreur = Erreur.safeParse(corps);
      throw new ErreurApi(erreur.success ? `HTTP ${reponse.status} · ${erreur.data.erreur.code}` : `HTTP ${reponse.status}`, reponse.status);
    }
    const lu = schema.safeParse(corps);
    if (!lu.success) throw new ErreurApi(`HTTP ${reponse.status} · format ${chemin}`, reponse.status);
    return lu.data;
  }

  function lireCompte(id: string): Promise<ReponseCompte | null> {
    const recent = comptesRecents.get(id);
    if (recent && Date.now() - recent.quand < 5_000) return recent.reponse;
    const reponse = lire(`/comptes/${encodeURIComponent(id)}`, {}, ReponseCompte);
    comptesRecents.set(id, { quand: Date.now(), reponse });
    reponse.catch(() => comptesRecents.delete(id));
    return reponse;
  }

  return {
    nature: 'api-v1',

    async fil(o = {}) {
      const { natures, comptes } = o;
      const filtre = Boolean(natures || comptes);
      const garde = (e: PublicationAvecAuteur) =>
        (!natures || natures.includes(e.publication.nature)) && (!comptes || comptes.includes(e.publication.compteId));
      const limite = String(Math.min(Math.max(o.limite ?? 20, 1), 50));
      const elements: PublicationAvecAuteur[] = [];
      let curseur = o.curseur ?? null;
      for (let page = 0; page < (filtre ? PAGES_MAX_FILTRE : 1); page += 1) {
        const reponse = await lire('/fil', { curseur, limite }, PageFilV1);
        if (!reponse) throw new ErreurApi('HTTP 404', 404);
        const lot = reponse.publications.map((p) => publicationDepuisApi(p, site));
        elements.push(...(filtre ? lot.filter(garde) : lot));
        curseur = reponse.curseur_suivant;
        if (!curseur || elements.length >= MINIMUM_FILTRE) break;
      }
      return { elements, curseurSuivant: curseur, total: null };
    },

    async publication(id) {
      if (!/^[1-9]\d{0,9}$/.test(id)) return null;
      const p = await lire(`/publications/${id}`, {}, PublicationV1);
      return p ? publicationDepuisApi(p, site) : null;
    },

    async compte(id) {
      const reponse = await lireCompte(id);
      return reponse ? compteDepuisApi(reponse.compte) : null;
    },

    async comptes() {
      const reponse = await lire('/comptes', {}, ReponseComptes);
      return reponse ? reponse.comptes.map(compteDepuisApi) : [];
    },

    async publicationsDuCompte(id) {
      const reponse = await lireCompte(id);
      return reponse ? reponse.publications.map((p) => publicationDepuisApi(p, site)) : [];
    },

    async rechercher(requete, o = {}): Promise<ReponseRecherche> {
      let reponse: ReponseRechercheV1 | null;
      try {
        reponse = await lire('/recherche', { q: requete, tri: o.tri, curseur: o.curseur, limite: o.limite ? String(o.limite) : null }, ReponseRechercheV1);
      } catch (erreur) {
        if (erreur instanceof ErreurApi && erreur.statut === 400) throw new ErreurApi(textes.recherche.invalide, 400);
        throw erreur;
      }
      if (!reponse) throw new ErreurApi('HTTP 404', 404);
      return {
        requete: reponse.requete,
        tri: reponse.tri,
        // Les termes proches sont appliqués par le serveur, qui les signale résultat par résultat.
        termesProches: [],
        total: reponse.total,
        curseurSuivant: reponse.curseur_suivant,
        resultats: reponse.resultats.map((r) => {
          const e = publicationDepuisApi(r.publication, site);
          const raison = r.correspondances.find((c) => c.extrait) ?? r.correspondances[0];
          return {
            publication: e.publication,
            auteur: e.auteur,
            score: 0,
            titre: [{ texte: e.publication.titre, surligne: false }],
            extrait: raison
              ? { champ: textes.recherche.champs[raison.champ], cle: null, segments: [{ texte: raison.extrait ?? raison.terme, surligne: false }] }
              : null,
            viaTermesProches: r.correspondances.some((c) => c.champ === 'terme_proche'),
          };
        }),
      };
    },

    async videos() {
      const reponse = await lire('/videos', {}, ReponseVideos);
      if (!reponse) return null;
      // Miniature servie par le site (jamais demandée à YouTube depuis le téléphone) ; une adresse refusée est retirée.
      const complete = (v: VideoChaine): VideoChaine => ({ ...v, miniature: v.miniature ? urlAbsolue(site, v.miniature) : null });
      const sures = (vs: VideoChaine[]) => vs.filter((v) => v.url.startsWith('https://www.youtube.com/')).map(complete);
      return { recentes: sures(reponse.recentes), plusVues: sures(reponse.plus_vues) };
    },

    // L'API v1 ne propose pas encore de sujets à suggérer : aucune piste inventée.
    async suggestions() {
      return [];
    },

    pourLangue(autre) {
      return autre === langue ? this : creerSourceApi({ ...options, langue: autre });
    },
  };
}
