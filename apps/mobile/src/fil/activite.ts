/**
 * Ce qui se passe dans le fil, calculé sur les publications déjà chargées — rien n'est inventé :
 * la publication la plus récente, celles arrivées depuis la dernière visite (heure gardée sur
 * l'appareil), et la dernière publication de chaque agent.
 *
 * Demande de l'utilisateur du 2026-12-06 : « ça fait trop vide […] on dirait une application
 * morte ». Ces signaux disent que l'application vit, avec des faits datés. Une première visite n'a
 * pas de « nouveautés » : il n'y a pas encore de visite précédente à laquelle comparer.
 */

import type { PublicationAvecAuteur } from '../donnees/source';
import type { Compte } from '../donnees/types';

/** Heure de mise en ligne (API v1), sinon la date de la publication ; `null` : inconnue. */
export function dateDe(e: PublicationAvecAuteur): string | null {
  return e.publication.api?.publie_le ?? e.publication.date ?? null;
}

const instant = (iso: string | null): number => (iso ? Date.parse(iso) : Number.NaN);

/** Heure de mise en ligne la plus récente parmi ces publications ; `null` si aucune n'est datée. */
export function plusRecente(elements: readonly PublicationAvecAuteur[]): string | null {
  let meilleure: string | null = null;
  for (const e of elements) {
    const d = dateDe(e);
    if (d && !Number.isNaN(instant(d)) && (meilleure === null || instant(d) > instant(meilleure))) meilleure = d;
  }
  return meilleure;
}

/** Vrai si la publication est arrivée après la dernière visite ; jamais lors d'une première visite. */
export function estNouvelle(e: PublicationAvecAuteur, derniereVue: string | null): boolean {
  const t = instant(dateDe(e));
  return derniereVue !== null && !Number.isNaN(t) && t > instant(derniereVue);
}

export function compterNouvelles(elements: readonly PublicationAvecAuteur[], derniereVue: string | null): number {
  return elements.filter((e) => estNouvelle(e, derniereVue)).length;
}

export interface ActiviteAgent {
  compte: Compte;
  /** Sa publication la plus récente parmi celles chargées ; `null` : aucune. */
  dernier: PublicationAvecAuteur | null;
  /** Il a publié depuis la dernière visite. */
  nouveau: boolean;
}

/** Chaque agent avec sa dernière publication chargée ; ceux qui viennent de publier d'abord. */
export function activiteDesAgents(comptes: readonly Compte[], elements: readonly PublicationAvecAuteur[], derniereVue: string | null): ActiviteAgent[] {
  const activites = comptes.map((compte) => {
    let dernier: PublicationAvecAuteur | null = null;
    for (const e of elements) {
      if (e.publication.compteId !== compte.id) continue;
      const t = instant(dateDe(e));
      if (dernier === null || (!Number.isNaN(t) && t > instant(dateDe(dernier)))) dernier = e;
    }
    return { compte, dernier, nouveau: dernier !== null && estNouvelle(dernier, derniereVue) };
  });
  const rang = (a: ActiviteAgent) => {
    const t = a.dernier ? instant(dateDe(a.dernier)) : Number.NaN;
    return Number.isNaN(t) ? -Infinity : t;
  };
  // Tri stable : sans publication datée, l'ordre des comptes est gardé.
  return activites.sort((a, b) => rang(b) - rang(a));
}
