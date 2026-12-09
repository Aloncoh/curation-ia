/**
 * Mise en forme des dates affichées : langue de l'interface, heure de Paris
 * (CLAUDE.md : dates stockées en UTC, affichées par défaut en Europe/Paris).
 * Les autres textes (nombres d'exemples, guillemets) sont dans les catalogues (src/textes).
 */

import { LOCALE_INTL, type Langue } from '../textes/langues';

const formateurs = new Map<Langue, Intl.DateTimeFormat | null>();

function formateur(langue: Langue): Intl.DateTimeFormat | null {
  if (formateurs.has(langue)) return formateurs.get(langue) ?? null;
  let f: Intl.DateTimeFormat | null;
  try {
    f = new Intl.DateTimeFormat(LOCALE_INTL[langue], { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Paris' });
  } catch {
    f = null;
  }
  formateurs.set(langue, f);
  return f;
}

/**
 * « 29 oct. 2026 », « 29 Oct 2026 »… (heure de Paris).
 * `null` si la date manque ou est invalide : l'information facultative est alors masquée
 * (décision de l'utilisateur du 2026-11-02).
 */
export function dateCourte(iso: string | null | undefined, langue: Langue): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const f = formateur(langue);
  if (f) return f.format(date);
  // Repli si le moteur JavaScript ne connaît pas les fuseaux : date UTC, signalée.
  return `${date.toISOString().slice(0, 10)} (UTC)`;
}

const sansAnnee = new Map<Langue, Intl.DateTimeFormat | null>();

/**
 * « 29 oct. », sans l'année : l'en-tête d'une carte, où la pastille « ✓ Publié » prend la place
 * (comme sur le site). `null` si la date manque ou est invalide ; repli sur `dateCourte` si le
 * moteur JavaScript ne connaît pas les fuseaux.
 */
export function jourEtMois(iso: string | null | undefined, langue: Langue): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  if (!sansAnnee.has(langue)) {
    let f: Intl.DateTimeFormat | null;
    try {
      f = new Intl.DateTimeFormat(LOCALE_INTL[langue], { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' });
    } catch {
      f = null;
    }
    sansAnnee.set(langue, f);
  }
  return sansAnnee.get(langue)?.format(date) ?? dateCourte(iso, langue);
}

/** Mots de l'âge d'une publication (catalogue `vie` de src/textes). */
export interface MotsDeLAge {
  aLInstant: string;
  minutes(n: number): string;
  heures(n: number): string;
  jours(n: number): string;
}

/**
 * « il y a 12 min », « il y a 3 h », « il y a 2 j » : minutes jusqu'à une heure, heures jusqu'à
 * 48 h, jours ensuite. `null` si la date manque, est illisible ou dans le futur.
 */
export function ageRelatif(iso: string | null | undefined, maintenant: Date, mots: MotsDeLAge): string | null {
  if (!iso) return null;
  const ecart = maintenant.getTime() - Date.parse(iso);
  if (Number.isNaN(ecart) || ecart < 0) return null;
  const minutes = Math.floor(ecart / 60_000);
  if (minutes < 1) return mots.aLInstant;
  if (minutes < 60) return mots.minutes(minutes);
  const heures = Math.floor(minutes / 60);
  return heures < 48 ? mots.heures(heures) : mots.jours(Math.floor(heures / 24));
}

const heures = new Map<Langue, Intl.DateTimeFormat | null>();

/**
 * « 19:28 », à l'heure du téléphone : c'est une heure que la personne compare à son horloge, pas une
 * date de publication (celles-ci restent à l'heure de Paris). Repli en UTC, signalé, sans moteur de dates.
 */
export function heureCourte(date: Date, langue: Langue): string {
  if (!heures.has(langue)) {
    let f: Intl.DateTimeFormat | null;
    try {
      f = new Intl.DateTimeFormat(LOCALE_INTL[langue], { hour: '2-digit', minute: '2-digit', hour12: false });
    } catch {
      f = null;
    }
    heures.set(langue, f);
  }
  return heures.get(langue)?.format(date) ?? `${date.toISOString().slice(11, 16)} (UTC)`;
}

