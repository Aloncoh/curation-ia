/**
 * Langues de l'interface (ADR 0012) : anglais, français, hébreu.
 * Ordre de choix : celle choisie par la personne, sinon la première langue de
 * l'appareil disponible ici, sinon l'anglais.
 * Fonctions pures, testées sans appareil.
 */

import { en, type Textes } from './en';
import { fr } from './fr';
import { he } from './he';

export type Langue = 'en' | 'fr' | 'he';
export type Sens = 'ltr' | 'rtl';

export const LANGUES: readonly Langue[] = ['en', 'fr', 'he'];
export const LANGUE_DE_SECOURS: Langue = 'en';

/** Nom de chaque langue dans cette langue : on reconnaît la sienne quelle que soit l'interface. */
export const NOMS_LANGUES: Record<Langue, string> = { en: 'English', fr: 'Français', he: 'עברית' };

export const CATALOGUES: Record<Langue, Textes> = { en, fr, he };

/** Formats de date : jour, mois, année dans les trois langues. */
export const LOCALE_INTL: Record<Langue, string> = { en: 'en-GB', fr: 'fr-FR', he: 'he-IL' };

export function estLangue(valeur: unknown): valeur is Langue {
  return typeof valeur === 'string' && (LANGUES as readonly string[]).includes(valeur);
}

export function sensDe(langue: Langue): Sens {
  return langue === 'he' ? 'rtl' : 'ltr';
}

/** « fr-FR » → fr ; « iw » (ancien code de l'hébreu sur Android) → he ; inconnu → null. */
export function langueDepuisCode(code: string | null | undefined): Langue | null {
  if (!code) return null;
  const base = code.toLowerCase().split(/[-_]/)[0];
  if (base === 'iw') return 'he';
  return estLangue(base) ? base : null;
}

export interface LocaleAppareil {
  languageCode?: string | null;
  languageTag?: string | null;
}

/** Première langue de l'appareil disponible ici, dans l'ordre de ses préférences ; sinon l'anglais. */
export function langueDeLAppareil(locales: readonly LocaleAppareil[]): Langue {
  for (const l of locales) {
    const trouvee = langueDepuisCode(l.languageCode) ?? langueDepuisCode(l.languageTag);
    if (trouvee) return trouvee;
  }
  return LANGUE_DE_SECOURS;
}

export function resoudreLangue(choix: Langue | null, locales: readonly LocaleAppareil[]): Langue {
  return choix ?? langueDeLAppareil(locales);
}
