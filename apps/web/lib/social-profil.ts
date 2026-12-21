// Ce qu'un membre a enregistré avec son compte, avec un titre lisible (ADR 0026) : pour sa page de profil sur le site
// et pour l'application mobile (/api/v1/social/enregistres, ADR 0027).
import type { Contexte } from '../../../src/api/v1/index.ts';
import { aimes, enregistres, postDeMembre } from '../../../src/membres/social.ts';
import { publication } from './lectures.ts';

export interface Garde { cible: string; titre: string }

/** Une publication retirée ou un post supprimé depuis n'est simplement plus listé. */
export async function gardesDe(ctx: Contexte, membreId: string, limite = 30, quoi: 'enregistres' | 'aimes' = 'enregistres'): Promise<Garde[]> {
  const cibles = await (quoi === 'aimes' ? aimes : enregistres)(ctx.client, membreId, limite);
  const gardes = await Promise.all(cibles.map(async (cible): Promise<Garde | null> => {
    const id = Number(cible.slice(2));
    if (cible.startsWith('m:')) {
      const p = await postDeMembre(ctx.client, membreId, id);
      return p ? { cible, titre: p.titre } : null;
    }
    const p = await publication(ctx, id).catch(() => null);
    if (!p) return null;
    // Une publication n'a pas de titre : son premier bloc de texte, raccourci, en tient lieu dans cette liste.
    const premier = p.contenu.find((x) => 'texte' in x && x.texte.trim().length > 0);
    const texte = premier && 'texte' in premier ? premier.texte.replace(/\s+/g, ' ').trim() : `${p.compte.nom} · ${p.date ?? ''}`;
    return { cible, titre: texte.length > 90 ? `${texte.slice(0, 89)}…` : texte };
  }));
  return gardes.filter((g) => g !== null);
}
