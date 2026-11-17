/**
 * Langue active de l'interface et sens de lecture.
 *
 * - Web : `lang` et `dir` sont posés sur la page ; le changement est immédiat.
 * - iPhone et Android : le sens de lecture suit `I18nManager` de React Native.
 *   Il ne change qu'au lancement suivant (guide Expo « Localization », SDK 58,
 *   lu le 2026-11-02) : les textes changent tout de suite, la mise en page au
 *   prochain lancement, et l'écran « Mon profil » le signale.
 */

import { getLocales } from 'expo-localization';
import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { I18nManager, Platform } from 'react-native';
import type { Textes } from './en';
import { CATALOGUES, langueDeLAppareil, resoudreLangue, sensDe, type Langue, type LocaleAppareil, type Sens } from './langues';

export interface ContexteLangue {
  langue: Langue;
  t: Textes;
  /** Sens réellement appliqué à la mise en page (sur téléphone : celui du lancement). */
  sens: Sens;
  /** Langue choisie dans l'application ; `null` : celle de l'appareil. */
  choix: Langue | null;
  langueAppareil: Langue;
  /** Vrai sur téléphone quand la langue choisie demande un autre sens que celui du lancement. */
  redemarrageNecessaire: boolean;
}

function lireLocales(): LocaleAppareil[] {
  try {
    return getLocales();
  } catch {
    return [];
  }
}

function construire(choix: Langue | null, locales: readonly LocaleAppareil[]): ContexteLangue {
  const langue = resoudreLangue(choix, locales);
  const voulu = sensDe(langue);
  const applique: Sens = Platform.OS === 'web' ? voulu : I18nManager.isRTL ? 'rtl' : 'ltr';
  return {
    langue,
    t: CATALOGUES[langue],
    sens: applique,
    choix,
    langueAppareil: langueDeLAppareil(locales),
    redemarrageNecessaire: applique !== voulu,
  };
}

const Contexte = createContext<ContexteLangue | null>(null);

export function LangueProvider({
  choix,
  locales,
  children,
}: {
  choix: Langue | null;
  /** Langues de l'appareil ; lues par expo-localization si absentes (les tests les fournissent). */
  locales?: readonly LocaleAppareil[];
  children: ReactNode;
}) {
  const localesAppareil = useMemo(() => locales ?? lireLocales(), [locales]);
  const valeur = useMemo(() => construire(choix, localesAppareil), [choix, localesAppareil]);

  useEffect(() => {
    const rtl = sensDe(valeur.langue) === 'rtl';
    if (Platform.OS === 'web') {
      if (typeof document !== 'undefined') {
        document.documentElement.lang = valeur.langue;
        document.documentElement.dir = rtl ? 'rtl' : 'ltr';
      }
      return;
    }
    // Pris en compte au prochain lancement. allowRTL(false) garde l'anglais et le
    // français de gauche à droite même sur un téléphone réglé en hébreu.
    I18nManager.allowRTL(rtl);
    I18nManager.forceRTL(rtl);
  }, [valeur.langue]);

  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

let parDefaut: ContexteLangue | null = null;

/** Sans fournisseur (composant isolé, aperçu), la langue de l'appareil s'applique. */
export function useTextes(): ContexteLangue {
  const contexte = useContext(Contexte);
  if (contexte) return contexte;
  parDefaut ??= construire(null, lireLocales());
  return parDefaut;
}
