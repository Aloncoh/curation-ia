// Visuel d'un post groupé « Les N skills pour … » (demande de l'utilisateur du 2026-12-21 : « comme ça », planche de fiches).
// Dessiné par le site à partir des éléments du post : le titre est la première phrase de l'accroche, chaque fiche porte le
// nom de la ressource et son créateur (tiré de l'adresse GitHub vérifiée). Aucune image reprise ni générée, aucun texte ajouté.
import type { Bloc, Publication } from '@curation/contrat';

type Element = Extract<Bloc, { type: 'element' }>;

export const FICHES_MAX = 6;

/** Créateur d'un dépôt GitHub, lu dans son adresse ; null pour un autre site. */
export function createurDe(url: string | null): string | null {
  if (!url) return null;
  const m = /^https:\/\/github\.com\/([^/]+)\/[^/]+/i.exec(url);
  return m ? m[1]! : null;
}

/** Première phrase de l'accroche : c'est le titre calculé (nombre réel et thème). */
export function titreDe(blocs: Bloc[]): string | null {
  const accroche = blocs.find((b) => b.type === 'paragraphe');
  if (!accroche) return null;
  const phrase = accroche.texte.split(/(?<=[.!?。])\s+/)[0]!.replace(/[.。]$/, '').trim();
  return phrase.length > 0 ? phrase : null;
}

/** Teinte stable par créateur : deux fiches du même créateur ont la même couleur. */
function teinte(texte: string): number {
  let h = 0;
  for (const c of texte) h = (h * 31 + c.codePointAt(0)!) % 360;
  return h;
}

/** Visuel à dessiner : seulement pour un post groupé sans image, avec au moins trois ressources GitHub. */
export function elementsDeCollection(p: Publication): Element[] | null {
  if (p.nature !== 'selection' || p.media) return null;
  const elements = p.contenu.filter((b): b is Element => b.type === 'element');
  return elements.length >= 3 && elements.every((e) => createurDe(e.url) !== null) ? elements : null;
}

export function FichesCollection({ p, marqueIA }: { p: Publication; marqueIA: string }) {
  const elements = elementsDeCollection(p);
  const titre = titreDe(p.contenu);
  if (!elements || !titre) return null;
  const visibles = elements.length > FICHES_MAX ? elements.slice(0, FICHES_MAX - 1) : elements;
  const reste = elements.length - visibles.length;
  return (
    <figure className="fiches-collection" aria-label={titre}>
      <header className="fc-tete">
        <img src={p.compte.avatar} alt="" width={30} height={30} />
        <span className="fc-agent">{p.compte.nom}</span>
        <span className="fc-badge">{marqueIA.replace(/^[\s·]+/, '')}</span>
      </header>
      <p className="fc-titre">{titre}</p>
      <ul className="fc-grille" data-nombre={visibles.length + (reste > 0 ? 1 : 0)}>
        {visibles.map((e) => {
          const createur = createurDe(e.url)!;
          return (
            <li key={e.cle} className="fc-fiche" style={{ ['--teinte' as string]: String(teinte(createur.toLowerCase())) }}>
              <span className="fc-monogramme" aria-hidden="true">{e.nom.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 1).toUpperCase() || '·'}</span>
              <span className="fc-nom"><bdi dir="ltr">{e.nom}</bdi></span>
              <span className="fc-createur"><bdi dir="ltr">@{createur}</bdi></span>
            </li>
          );
        })}
        {reste > 0 && <li className="fc-fiche fc-reste" aria-hidden="true"><span className="fc-plus">+{reste}</span></li>}
      </ul>
    </figure>
  );
}
