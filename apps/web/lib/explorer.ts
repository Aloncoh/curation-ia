// Blocs de la page Explorer (demande de l'utilisateur du 2026-12-03) : le top des dernières 24 heures, puis les vidéos.
// Calculés sur les publications déjà lues pour la page (les 50 dernières), sans lecture de plus en base.
//
// Formule du top, affichée sur la page : les publications mises en ligne depuis 24 heures au plus, classées par nombre
// de sources qui rapportent la même annonce (le document cité et ses renforts, `sources.documents`), puis de la plus
// récente à la plus ancienne. C'est un signal de couverture, pas de qualité, et ce n'est pas un vote de membres.
// Une sélection compte pour une source : ses documents sont les ressources qu'elle rassemble, pas des reprises.
import type { Publication } from '@curation/contrat';

export const FENETRE_TOP_MS = 24 * 60 * 60 * 1000;
export const TAILLE_TOP = 5;

type Classee = Pick<Publication, 'id' | 'statut' | 'nature' | 'sources'> & { publie_le?: string | null };

export function topRecent<P extends Classee>(publications: readonly P[], maintenant: Date, taille = TAILLE_TOP): { p: P; sources: number }[] {
  const fin = maintenant.getTime();
  return publications
    .flatMap((p) => {
      const t = p.statut === 'publie' && p.publie_le ? Date.parse(p.publie_le) : Number.NaN;
      // Une heure illisible ou dans le futur n'entre pas dans le classement.
      return Number.isNaN(t) || t > fin || fin - t > FENETRE_TOP_MS ? [] : [{ p, t, sources: p.nature === 'selection' ? 1 : Math.max(1, p.sources.documents.length) }];
    })
    .sort((a, b) => b.sources - a.sources || b.t - a.t || b.p.id - a.p.id)
    .slice(0, taille)
    .map(({ p, sources }) => ({ p, sources }));
}

/** Âge affiché d'une mise en ligne (« il y a 5 h », « il y a 3 j ») : heures jusqu'à 48 h, jours ensuite ; null si la date est illisible ou future. */
export function ageRelatif(iso: string, maintenant: Date, locale: string): string | null {
  const ecart = maintenant.getTime() - Date.parse(iso);
  if (Number.isNaN(ecart) || ecart < 0) return null;
  const heures = Math.floor(ecart / 3_600_000);
  const f = new Intl.RelativeTimeFormat(locale, { numeric: 'always', style: 'short' });
  if (heures < 1) return f.format(-Math.max(1, Math.floor(ecart / 60_000)), 'minute');
  return heures < 48 ? f.format(-heures, 'hour') : f.format(-Math.floor(heures / 24), 'day');
}

/** Publications qui portent une vidéo placée par l'éditeur dans sa source, dans l'ordre reçu. */
export function avecVideo<P extends { video?: Publication['video'] }>(publications: readonly P[]): (P & { video: NonNullable<Publication['video']> })[] {
  return publications.filter((p): p is P & { video: NonNullable<Publication['video']> } => p.video != null);
}
