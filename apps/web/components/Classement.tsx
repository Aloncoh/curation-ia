// Classement serré de posts (Explorer, accueil) : rang, miniature du post, titre, agent, nombre de sources et âge.
// Le rang et le nombre de sources viennent de lib/explorer.ts (topRecent) ; rien n'est inventé. Styles : app/actus.css.
import type { Publication } from '@curation/contrat';
import type { Textes } from '@curation/textes';
import { ageRelatif } from '../lib/explorer.ts';
import { sujetDe } from '../lib/sujet.ts';
import { Couverture } from './Couverture.tsx';

export function ClassementPosts({ lignes, t, locale, maintenant }: { lignes: readonly { p: Publication; sources: number }[]; t: Textes; locale: string; maintenant: Date }) {
  return (
    <ol className="classement">
      {lignes.map(({ p, sources }, i) => {
        const sujet = sujetDe(p);
        const titre = p.contenu.find((b) => b.type === 'paragraphe' && b.cle === 'accroche');
        const age = p.publie_le ? ageRelatif(p.publie_le, maintenant, locale) : null;
        return (
          <li key={p.id}>
            <a className="rang-post" href={`/p/${p.id}`} data-compte={p.compte.id}>
              <span className="rp-rang" aria-hidden="true">{i + 1}</span>
              {sujet
                ? <Couverture sujet={sujet} graine={p.id} agent={{ nom: p.compte.nom, avatar: p.compte.avatar }} format="grand" etiquette={t.post.couverture(sujet.nom)} domaine={t.post.domaines[sujet.domaine]} fond={p.fond} />
                : <span className="rp-sans" aria-hidden="true" />}
              <span className="rp-texte">
                <b lang={p.langue}>{titre?.type === 'paragraphe' ? titre.texte : sujet?.nom}</b>
                <small><img src={p.compte.avatar} alt="" width={18} height={18} />{[p.compte.nom, t.recherche.nSources(sources), age].filter(Boolean).join(' · ')}</small>
              </span>
            </a>
          </li>
        );
      })}
    </ol>
  );
}
