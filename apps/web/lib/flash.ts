// Bandeau « Flash » (demande de l'utilisateur du 2026-12-08 : « flash c'est les nouveaux modèles », « et nouveaux skills
// en résumé ») : les posts publiés depuis 72 heures au plus qui annoncent un nouveau modèle ou présentent un skill,
// du plus récent au plus ancien. Calculé sur les posts déjà lus pour la page, sans lecture de plus en base.
//
// Règles fixes, sans modèle :
// - modèle : une actualité d'un éditeur de modèles (lib/sujet.ts, domaine « modele ») dont le titre de la source annonce
//   une sortie de modèle (src/selection/modeles.ts, la règle qui fait passer ces sorties en tête de la rédaction) ;
// - skill : un dépôt dont l'accroche ou l'adresse parle de skill (thème « skills » d'Explorer, lib/gouts.ts).
// Le résumé affiché est l'accroche du post, déjà contrôlée mot pour mot : aucun texte n'est rédigé pour le bandeau.
import type { Publication } from '@curation/contrat';
import { annonceModele } from '../../../src/selection/modeles.ts';
import { themeDe } from './gouts.ts';
import { sujetDe } from './sujet.ts';

export const FENETRE_FLASH_MS = 72 * 60 * 60 * 1000;
export const TAILLE_FLASH = 6;

export type GenreFlash = 'modele' | 'skill';

export function genreFlash(p: Publication): GenreFlash | null {
  if (themeDe(p) === 'skills') return 'skill';
  if (p.nature !== 'actualite' || sujetDe(p)?.domaine !== 'modele') return null;
  const titres = p.sources.documents.map((d) => d.titre).filter((x): x is string => Boolean(x));
  return titres.some(annonceModele) ? 'modele' : null;
}

export function flash(publications: readonly Publication[], maintenant: Date, taille = TAILLE_FLASH): { p: Publication; genre: GenreFlash }[] {
  const fin = maintenant.getTime();
  return publications
    .flatMap((p) => {
      const t = p.statut === 'publie' && p.publie_le ? Date.parse(p.publie_le) : Number.NaN;
      if (Number.isNaN(t) || t > fin || fin - t > FENETRE_FLASH_MS) return [];
      const genre = genreFlash(p);
      return genre ? [{ p, genre, t }] : [];
    })
    .sort((a, b) => b.t - a.t || b.p.id - a.p.id)
    .slice(0, taille)
    .map(({ p, genre }) => ({ p, genre }));
}
