/**
 * État gardé sur l'appareil (aucun serveur, aucune donnée personnelle) :
 * ouverture déjà vue, session de démonstration, centres d'intérêt, langue choisie.
 *
 * La session « demo » est TEMPORAIRE (src/config.ts) : dans le produit cible,
 * la connexion est obligatoire et la session viendra de l'authentification
 * commune au site et à l'application (P9).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { estInteret, type Interet } from '../interets';
import { estLangue, type Langue } from '../textes/langues';

export const CLE_STOCKAGE = 'curation-ai:appareil:v1';

export interface Stockage {
  lire(): Promise<string | null>;
  ecrire(valeur: string): Promise<void>;
}

export const stockageAppareil: Stockage = {
  lire: () => AsyncStorage.getItem(CLE_STOCKAGE),
  ecrire: (valeur) => AsyncStorage.setItem(CLE_STOCKAGE, valeur),
};

export interface DonneesAppareil {
  ouvertureVue: boolean;
  session: 'demo' | null;
  /** `null` : jamais choisis ; `[]` : étape passée ou aucun choix. */
  interets: Interet[] | null;
  preferencesTraitees: boolean;
  /** Langue choisie dans l'application ; `null` : suivre celle de l'appareil. */
  langue: Langue | null;
  /** Publications aimées, sur cet appareil seulement : aucun compteur, rien n'est envoyé (pas encore de comptes). */
  jaimes: string[];
  /**
   * Thème affiché. Clair tant que la personne n'a rien choisi, comme le réseau du site (demande de
   * l'utilisateur du 2026-12-04 : « reprends le front du site ») ; « systeme » : suivre celui de l'appareil.
   */
  affichage: Affichage;
  /** Vrai dès qu'un thème a été choisi dans les Réglages : lui seul peut quitter le thème clair. */
  affichageChoisi: boolean;
  /** Dernières recherches, de la plus récente à la plus ancienne (8 au plus), gardées sur l'appareil. */
  recherches: string[];
  /** Heure de mise en ligne (ISO, UTC) de la publication la plus récente déjà vue ; `null` : première visite. */
  derniereVue: string | null;
}

export type Affichage = 'systeme' | 'clair' | 'sombre';
export const AFFICHAGES: readonly Affichage[] = ['systeme', 'clair', 'sombre'];
const RECHERCHES_MAX = 8;
const JAIMES_MAX = 2000;
const chaines = (valeur: unknown, max: number): string[] =>
  Array.isArray(valeur) ? valeur.filter((v): v is string => typeof v === 'string' && v.length > 0 && v.length <= 120).slice(0, max) : [];

export const DONNEES_INITIALES: DonneesAppareil = {
  ouvertureVue: false,
  session: null,
  interets: null,
  preferencesTraitees: false,
  langue: null,
  jaimes: [],
  affichage: 'clair',
  affichageChoisi: false,
  recherches: [],
  derniereVue: null,
};

/** Lecture prudente : une valeur abîmée ou d'une autre version redonne l'état initial. */
export function lireDonnees(brut: string | null): DonneesAppareil {
  if (!brut) return DONNEES_INITIALES;
  try {
    const d = JSON.parse(brut) as Partial<DonneesAppareil>;
    // Un « systeme » enregistré avant le 2026-12-04 était la valeur par défaut, pas un choix : il redevient clair.
    // « clair » ou « sombre » n'ont jamais été des valeurs par défaut : ce sont des choix, gardés.
    const themeChoisi = AFFICHAGES.includes(d.affichage as Affichage) && (d.affichageChoisi === true || d.affichage !== 'systeme');
    return {
      ouvertureVue: d.ouvertureVue === true,
      session: d.session === 'demo' ? 'demo' : null,
      interets: Array.isArray(d.interets) ? d.interets.filter(estInteret) : null,
      preferencesTraitees: d.preferencesTraitees === true,
      langue: estLangue(d.langue) ? d.langue : null,
      jaimes: chaines(d.jaimes, JAIMES_MAX),
      affichage: themeChoisi ? (d.affichage as Affichage) : 'clair',
      affichageChoisi: themeChoisi,
      recherches: chaines(d.recherches, RECHERCHES_MAX),
      derniereVue: typeof d.derniereVue === 'string' && !Number.isNaN(Date.parse(d.derniereVue)) ? d.derniereVue : null,
    };
  } catch {
    return DONNEES_INITIALES;
  }
}

interface ContexteAppareil extends DonneesAppareil {
  pret: boolean;
  /** Incrémenté pour rejouer l'ouverture complète (espace personnel). */
  demandeOuverture: number;
  marquerOuvertureVue(): void;
  ouvrirDemo(): void;
  enregistrerInterets(interets: Interet[]): void;
  quitterDemo(): void;
  rejouerOuverture(): void;
  choisirLangue(langue: Langue | null): void;
  choisirAffichage(affichage: Affichage): void;
  /** Retient la publication la plus récente vue (heure de mise en ligne, ISO UTC). */
  noterDerniereVue(iso: string): void;
  /** Aime ou n'aime plus une publication ; `force` à vrai : aime seulement (deux touchers sur l'image). */
  basculerJaime(id: string, force?: boolean): void;
  noterRecherche(requete: string): void;
  effacerRecherches(): void;
}

const Contexte = createContext<ContexteAppareil | null>(null);

export function EtatAppareilProvider({ children, stockage = stockageAppareil }: { children: ReactNode; stockage?: Stockage }) {
  const [donnees, setDonnees] = useState<DonneesAppareil>(DONNEES_INITIALES);
  const [pret, setPret] = useState(false);
  const [demandeOuverture, setDemandeOuverture] = useState(0);

  useEffect(() => {
    let annule = false;
    stockage
      .lire()
      .then((brut) => {
        if (!annule) setDonnees(lireDonnees(brut));
      })
      .catch(() => undefined)
      .finally(() => {
        if (!annule) setPret(true);
      });
    return () => {
      annule = true;
    };
  }, [stockage]);

  const modifier = useCallback(
    (changement: (d: DonneesAppareil) => DonneesAppareil) => {
      setDonnees((d) => {
        const suivant = changement(d);
        // Une écriture qui échoue ne bloque pas l'application : l'état reste valable pour la séance.
        stockage.ecrire(JSON.stringify(suivant)).catch(() => undefined);
        return suivant;
      });
    },
    [stockage],
  );

  const valeur = useMemo<ContexteAppareil>(
    () => ({
      ...donnees,
      pret,
      demandeOuverture,
      marquerOuvertureVue: () => modifier((d) => (d.ouvertureVue ? d : { ...d, ouvertureVue: true })),
      ouvrirDemo: () => modifier((d) => ({ ...d, session: 'demo' })),
      enregistrerInterets: (interets) => modifier((d) => ({ ...d, interets: [...new Set(interets)], preferencesTraitees: true })),
      // La langue est un réglage de l'appareil : elle survit à la sortie de la démonstration.
      quitterDemo: () => modifier((d) => ({ ...DONNEES_INITIALES, langue: d.langue, affichage: d.affichage, affichageChoisi: d.affichageChoisi })),
      choisirLangue: (langue) => modifier((d) => ({ ...d, langue })),
      choisirAffichage: (affichage) => modifier((d) => ({ ...d, affichage, affichageChoisi: true })),
      // N'avance jamais en arrière : une page plus ancienne ne fait pas reparaître des « nouveautés ».
      noterDerniereVue: (iso) => modifier((d) => (d.derniereVue && d.derniereVue >= iso ? d : { ...d, derniereVue: iso })),
      basculerJaime: (id, force) =>
        modifier((d) => {
          const aime = d.jaimes.includes(id);
          if (aime && force) return d;
          return { ...d, jaimes: aime ? d.jaimes.filter((j) => j !== id) : [id, ...d.jaimes].slice(0, JAIMES_MAX) };
        }),
      noterRecherche: (requete) =>
        modifier((d) => {
          const propre = requete.replace(/\s+/g, ' ').trim().slice(0, 100);
          if (!propre) return d;
          const sansDoublon = d.recherches.filter((r) => r.toLowerCase() !== propre.toLowerCase());
          return { ...d, recherches: [propre, ...sansDoublon].slice(0, RECHERCHES_MAX) };
        }),
      effacerRecherches: () => modifier((d) => (d.recherches.length === 0 ? d : { ...d, recherches: [] })),
      rejouerOuverture: () => setDemandeOuverture((n) => n + 1),
    }),
    [donnees, pret, demandeOuverture, modifier],
  );

  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

export function useEtatAppareil(): ContexteAppareil {
  const contexte = useContext(Contexte);
  if (!contexte) throw new Error('useEtatAppareil doit être utilisé sous <EtatAppareilProvider>');
  return contexte;
}

/** Variante sans exigence de fournisseur (écran affiché seul, tests d'écran) : `null` s'il manque. */
export function useEtatAppareilFacultatif(): ContexteAppareil | null {
  return useContext(Contexte);
}

/** Stockage en mémoire, pour les tests et l'aperçu. */
export function stockageMemoire(initial: string | null = null): Stockage & { contenu(): string | null } {
  let valeur = initial;
  return {
    lire: async () => valeur,
    ecrire: async (v) => {
      valeur = v;
    },
    contenu: () => valeur,
  };
}
