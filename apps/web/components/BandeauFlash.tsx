// Bandeau « Flash » (2026-12-08) : nouveaux modèles et nouveaux skills des 72 dernières heures (lib/flash.ts), en haut
// du réseau et de l'accueil. Chaque carte : le logo, le genre, le nom, l'accroche du post en une ou deux lignes (déjà
// contrôlée, jamais réécrite) et l'âge. Rien quand la liste est vide. Styles : app/flash.css.
import type { Publication } from '@curation/contrat';
import type { Textes } from '@curation/textes';
import { ageRelatif } from '../lib/explorer.ts';
import type { GenreFlash } from '../lib/flash.ts';
import { sujetDe, titreAnnonce } from '../lib/sujet.ts';
import { Logo } from './Couverture.tsx';
import '../app/flash.css';

export function BandeauFlash({ lignes, t, locale, maintenant }: { lignes: readonly { p: Publication; genre: GenreFlash }[]; t: Textes; locale: string; maintenant: Date }) {
  if (lignes.length === 0) return null;
  return (
    <section className="flash" aria-labelledby="flash-titre">
      <h2 id="flash-titre" className="flash-titre">
        <span className="flash-eclair" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 9-12h-7z" /></svg>
        </span>
        {t.flash.titre}
        <small>{t.flash.regle}</small>
      </h2>
      <ul className="flash-liste">
        {lignes.map(({ p, genre }) => {
          const sujet = sujetDe(p);
          const nom = titreAnnonce(p, sujet) ?? sujet?.nom ?? p.compte.nom;
          const accroche = p.contenu.find((b) => b.type === 'paragraphe' && b.cle === 'accroche');
          const age = p.publie_le ? ageRelatif(p.publie_le, maintenant, locale) : null;
          return (
            <li key={p.id}>
              <a className={`carte-flash flash-${genre}`} href={`/p/${p.id}`}>
                <span className="cf-tete">
                  {sujet && <span className="cf-logo" aria-hidden="true"><Logo sujet={sujet} /></span>}
                  <span className="cf-genre">{genre === 'modele' ? t.flash.modele : t.flash.skill}</span>
                  {age && <time dateTime={p.publie_le ?? undefined}>{age}</time>}
                </span>
                <b><bdi dir="ltr">{nom}</bdi></b>
                {accroche?.type === 'paragraphe' && <span className="cf-resume" lang={p.langue}>{accroche.texte}</span>}
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
