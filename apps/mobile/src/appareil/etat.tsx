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
}

export const DONNEES_INITIALES: DonneesAppareil = { ouvertureVue: false, session: null, interets: null, preferencesTraitees: false, langue: null };

/** Lecture prudente : une valeur abîmée ou d'une autre version redonne l'état initial. */
export function lireDonnees(brut: string | null): DonneesAppareil {
  if (!brut) return DONNEES_INITIALES;
  try {
    const d = JSON.parse(brut) as Partial<DonneesAppareil>;
    return {
      ouvertureVue: d.ouvertureVue === true,
      session: d.session === 'demo' ? 'demo' : null,
      interets: Array.isArray(d.interets) ? d.interets.filter(estInteret) : null,
      preferencesTraitees: d.preferencesTraitees === true,
      langue: estLangue(d.langue) ? d.langue : null,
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
      quitterDemo: () => modifier((d) => ({ ...DONNEES_INITIALES, langue: d.langue })),
      choisirLangue: (langue) => modifier((d) => ({ ...d, langue })),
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
