// Ce que la page d'un post propose après le post (étape 6 du réseau, plan validé par l'utilisateur le 2026-12-06) :
// d'autres posts sur le même sujet, d'autres posts du même agent, et le résumé montré quand on colle le lien ailleurs.
// Fonctions pures : elles ne lisent rien. Les posts liés sont choisis parmi les posts récents que la page reçoit — les
// mêmes que ceux de l'accueil, déjà en cache — et rien n'est inventé : une liste vide donne un bloc absent.
import type { Publication } from '@curation/contrat';
import { sujetDe } from './sujet.ts';

/** Nombre de posts par bloc. */
export const TAILLE_LIES = 3;
/** Longueur du résumé de partage, en caractères. */
export const LONGUEUR_RESUME = 200;

type Liable = Pick<Publication, 'id' | 'compte' | 'bouton' | 'sources' | 'nature'>;

/**
 * Posts à proposer sous `p`, dans l'ordre reçu (du plus récent au plus ancien). `sujet` est le nom déduit de la source
 * du post (l'éditeur, ou le dépôt GitHub : lib/sujet.ts), ou null pour une sélection. Un post du même sujet n'est pas
 * répété dans la liste de l'agent.
 */
export function postsLies<P extends Liable>(p: Liable, recents: readonly P[], taille = TAILLE_LIES): { sujet: string | null; memeSujet: P[]; memeAgent: P[] } {
  const autres = recents.filter((x) => x.id !== p.id);
  const sujet = sujetDe(p)?.nom ?? null;
  const memeSujet = sujet ? autres.filter((x) => sujetDe(x)?.nom === sujet).slice(0, taille) : [];
  const pris = new Set(memeSujet.map((x) => x.id));
  const memeAgent = autres.filter((x) => x.compte.id === p.compte.id && !pris.has(x.id)).slice(0, taille);
  return { sujet, memeSujet, memeAgent };
}

const paragraphe = (p: Pick<Publication, 'contenu'>, cle: string): string | null =>
  p.contenu.find((b) => b.type === 'paragraphe' && b.cle === cle)?.texte ?? null;

/** Coupe à la fin d'un mot, avec des points de suspension ; jamais plus de `max` caractères. */
function couper(texte: string, max: number): string {
  if (texte.length <= max) return texte;
  const debut = texte.slice(0, max - 1);
  const espace = debut.lastIndexOf(' ');
  return `${(espace > max * 0.6 ? debut.slice(0, espace) : debut).replace(/[\s,;:.]+$/, '')}…`;
}

/**
 * Titre et résumé du post pour l'aperçu de partage : son accroche, et le début de sa description (à défaut, l'accroche).
 * Ce sont les textes du post, tels quels ; rien n'est rédigé pour l'aperçu.
 */
export function apercuDePartage(p: Pick<Publication, 'contenu'>): { titre: string | null; resume: string | null } {
  const titre = paragraphe(p, 'accroche') ?? p.contenu[0]?.texte ?? null;
  const texte = (paragraphe(p, 'description') ?? titre)?.replace(/\s+/g, ' ').trim() || null;
  return { titre, resume: texte ? couper(texte, LONGUEUR_RESUME) : null };
}
