/**
 * Couche d'accès aux données : la seule porte d'entrée des écrans.
 *
 * M1 : `creerSourceExemples` (données d'exemple locales).
 * Plus tard : une source « api-v1 » appellera le serveur partagé (P4 pour la
 * lecture, P6 pour la recherche) avec la même interface ; aucun écran ne change.
 * Correspondance proposée avec les routes : docs/mobile/propositions-contrat.md.
 */

import { createContext, createElement, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { OptionsRecherche, ReponseRecherche } from '../recherche/rechercher';
import type { Langue } from '../textes/langues';
import type { VideoChaine } from '@curation/contrat';
import type { Compte, Publication } from './types';

export interface PublicationAvecAuteur {
  publication: Publication;
  auteur: Compte | null;
}

export interface PageFil {
  elements: PublicationAvecAuteur[];
  curseurSuivant: string | null;
  /** `null` : l'API v1 ne donne pas le nombre total de publications. */
  total: number | null;
}

export interface SourceDeDonnees {
  /** « exemples » : rien n'est réel ni publié ; l'interface le signale. */
  readonly nature: 'exemples' | 'api-v1';
  /** `natures`, `comptes` : ne garder que ces natures ou ces comptes (sujets de l'accueil) ; absents : tout. */
  fil(options?: { curseur?: string | null; limite?: number; natures?: readonly Publication['nature'][]; comptes?: readonly string[] }): Promise<PageFil>;
  publication(id: string): Promise<PublicationAvecAuteur | null>;
  compte(id: string): Promise<Compte | null>;
  /** Comptes publics (aujourd'hui les six agents éditoriaux). */
  comptes(): Promise<Compte[]>;
  publicationsDuCompte(id: string): Promise<PublicationAvecAuteur[]>;
  rechercher(requete: string, options?: OptionsRecherche): Promise<ReponseRecherche>;
  /** Pistes affichées quand la recherche est vide : catégories réellement présentes. */
  suggestions(): Promise<string[]>;
  /**
   * Vidéos des chaînes suivies par le site (API v1 `/videos`), miniatures en adresses complètes ; `null` si le site ne
   * les sert pas (route absente) ; deux listes vides s'il n'a rien lu. Absente : source sans vidéos (exemples).
   */
  videos?(): Promise<{ recentes: VideoChaine[]; plusVues: VideoChaine[] } | null>;
  /** La même source dans une autre langue (API v1 : `?langue=`). Absente : contenu dans une seule langue. */
  pourLangue?(langue: Langue): SourceDeDonnees;
}

const ContexteSource = createContext<SourceDeDonnees | null>(null);

export function SourceProvider({ source, children }: { source: SourceDeDonnees; children: ReactNode }) {
  return createElement(ContexteSource.Provider, { value: source }, children);
}

export function useSource(): SourceDeDonnees {
  const source = useContext(ContexteSource);
  if (!source) throw new Error('useSource doit être utilisé sous <SourceProvider>');
  return source;
}

export type EtatChargement<T> =
  | { etat: 'chargement' }
  | { etat: 'pret'; donnees: T }
  | { etat: 'erreur'; message: string };

/** Charge une donnée asynchrone et expose les trois états affichés par les écrans. */
export function useChargement<T>(charger: () => Promise<T>, dependances: readonly unknown[]) {
  const [etat, setEtat] = useState<EtatChargement<T>>({ etat: 'chargement' });
  const [essai, setEssai] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const chargerMemo = useCallback(charger, dependances);

  useEffect(() => {
    let annule = false;
    setEtat({ etat: 'chargement' });
    chargerMemo().then(
      (donnees) => {
        if (!annule) setEtat({ etat: 'pret', donnees });
      },
      (erreur: unknown) => {
        if (!annule) setEtat({ etat: 'erreur', message: erreur instanceof Error ? erreur.message : String(erreur) });
      },
    );
    return () => {
      annule = true;
    };
  }, [chargerMemo, essai]);

  const recharger = useCallback(() => setEssai((n) => n + 1), []);
  return { ...etat, recharger } as EtatChargement<T> & { recharger: () => void };
}
