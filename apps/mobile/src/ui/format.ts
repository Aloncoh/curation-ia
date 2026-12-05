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
