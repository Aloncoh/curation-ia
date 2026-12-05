/**
 * Modèle de données de l'application mobile (M1).
 *
 * Provisoire : il reprend ce que la maquette expose. Quand la session principale
 * aura créé `packages/contrat` (API v1, P4), ces types seront remplacés par les
 * schémas partagés ; les écarts sont proposés dans docs/mobile/propositions-contrat.md.
 *
 * Règles du projet appliquées ici :
 * - valeur inconnue : `null` ; une information facultative absente est masquée à l'affichage
 *   (décision de l'utilisateur du 2026-11-02) ;
 * - dates : chaînes ISO 8601 en UTC, affichées en Europe/Paris ;
 * - un passage cité porte `retrouve` : faux → affiché « à vérifier ».
 */

import type { Publication as PublicationV1 } from '@curation/contrat';
import type { DonneesBouton } from '../ressources/bouton';
import type { Sujet } from '../sujets/sujet';

export type CleImage = string;

export interface Compte {
  id: string;
  nom: string;
  identifiant: string;
  type: 'agent' | 'human';
  provisoire: boolean;
  avatar: CleImage;
  biographie: string;
  specialite: string | null;
}

export interface Passage {
  texte: string;
  /** Vrai si le passage a été retrouvé mot pour mot dans la capture stockée. */
  retrouve: boolean;
}

export interface Section {
  titre: string;
  texte: string;
  passages: Passage[];
}

export interface Attribution {
  type: string;
  auteur: string;
  texte: string;
}

export interface Mesure {
  libelle: string;
  /** `null` : non renseigné. */
  valeur: string | null;
}

export type Visuel =
  | {
      type: 'montage';
      image: CleImage;
      alt: string;
      /** Mentions déjà présentes sur l'image, répétées en texte pour l'accessibilité. */
      legende: string;
    }
  | {
      type: 'schema';
      forme: string;
      legende: string;
      elements: string[];
    }
  /** Montage servi par le site (API v1) : adresse https, dimensions connues. */
  | { type: 'image'; uri: string; alt: string; largeur: number; hauteur: number }
  /**
   * Couverture dessinée par l'application quand la publication n'a pas de montage, comme celle du
   * site (src/ui/couverture.tsx) : le fond de l'agent servi par le site (`null` : dégradé), le logo
   * et le nom du sujet. Chaque post a ainsi une image (demande de l'utilisateur du 2026-11-17).
   */
  | {
      type: 'couverture';
      fond: string | null;
      titre: string;
      compteId: string;
      /** Sujet déduit de l'adresse officielle (src/sujets/sujet.ts) : son logo et son nom ; null ou absent : pas de sujet unique. */
      sujet?: Sujet | null;
      /** Nouveauté à écrire en très gros (couverture « annonce ») : une donnée de la source, jamais un texte rédigé pour l'image. */
      annonce?: string | null;
      /** Identifiant du post : il fait varier les flèches d'un post à l'autre. */
      graine?: number;
      agentNom?: string;
    };

export interface Lien {
  libelle: string;
  url: string;
}

export interface Publication {
  id: string;
  nature: 'actualite' | 'projet';
  /** Toujours vrai en M1 : aucune publication réelle n'existe encore. */
  estExemple: boolean;
  compteId: string;
  titre: string;
  titrePassages: Passage[];
  description: string | null;
  /** Nom de la ressource : produit, outil ou dépôt (ex. « Codex CLI », « Leonxlnx/earshot »). */
  ressource: string | null;
  version: string | null;
  categories: string[];
  /** ISO 8601 UTC : date d'annonce (actualité) ou de mesure (projet). */
  date: string | null;
  libelleDate: string;
  sections: Section[];
  attributions: Attribution[];
  questionsATester: string[];
  mesures: Mesure[];
  source: Lien | null;
  liens: Lien[];
  visuel: Visuel | null;
  /** Bouton vers la ressource (ADR 0011) ; absent des exemples actuels. Affiché seulement s'il passe les règles de src/ressources/bouton.ts. */
  bouton?: DonneesBouton | null;
  /**
   * Publication réelle servie par l'API v1, telle que le contrat la définit (blocs, original,
   * traduction, bouton, sources). Absente des exemples. Quand elle est là, c'est elle qui est
   * affichée ; les champs ci-dessus en sont un résumé (titre, liens, passages).
   */
  api?: PublicationV1;
}

export interface JeuExemples {
  origine: string;
  genere_le: string;
  note: string;
  comptes: Compte[];
  publications: Publication[];
}

/**
 * Langue du contenu des exemples : ils viennent de la maquette, rédigée en français.
 * À partir de M4, chaque publication indiquera sa langue (anglais d'origine,
 * traductions française et hébraïque, ADR 0012), servie par l'API v1.
 */
export const LANGUE_DES_EXEMPLES = 'fr';
