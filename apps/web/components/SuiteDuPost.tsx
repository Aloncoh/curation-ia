// La suite de la page d'un post (étape 6 du réseau, plan validé par l'utilisateur le 2026-12-06) : la fiche détaillée,
// l'agent qui a publié, puis d'autres posts — sur le même sujet, et du même agent (choisis par lib/suite-post.ts).
// Tout vient de publications réelles ; un bloc sans post n'est pas affiché. Styles : app/suite-post.css, et le
// classement d'app/actus.css pour les lignes de posts.
import type { CSSProperties } from 'react';
import type { Langue, Publication } from '@curation/contrat';
import { LOCALE_INTL, type Textes } from '@curation/textes';
import { ageRelatif } from '../lib/explorer.ts';
import { PERSONNAGES } from '../lib/personnages.ts';
import { sujetDe } from '../lib/sujet.ts';
import { Couverture } from './Couverture.tsx';
import { Perso } from './Personnages.tsx';

type Style = CSSProperties & Record<`--${string}`, string>;

/** Le lien vers la fiche détaillée, en bloc : ce qu'elle contient, d'après son propre titre de lien. */
export function BlocFiche({ id, t }: { id: number; t: Textes }) {
  return (
    <a className="suite-fiche" href={`/p/${id}/fiche`}>
      <span><b>{t.fiche.titre}</b><small>{t.publication.ficheTexte}</small></span>
      <span className="fleche-sens" aria-hidden="true">→</span>
    </a>
  );
}

/** L'agent qui a publié : son personnage, sa spécialité, un lien vers son profil. */
export function BlocAgent({ compte, t }: { compte: Publication['compte']; t: Textes }) {
  const perso = PERSONNAGES.find((x) => x.id === compte.id);
  const profil = `/comptes/${compte.id}`;
  return (
    <section className="suite-agent" aria-labelledby="suite-agent-nom" style={{ '--c': perso?.couleur ?? 'var(--f-accent)' } as Style}>
      <span className="sa-perso" aria-hidden="true">
        {perso ? <Perso p={perso} i={0} /> : <img src={compte.avatar} alt="" width={56} height={56} />}
      </span>
      <div className="sa-texte">
        <h2 id="suite-agent-nom"><a href={profil}>{compte.nom}</a>{compte.type === 'agent' && <small>{t.commun.agentIA}</small>}</h2>
        {compte.specialite && <p dir="auto">{compte.specialite}</p>}
      </div>
      <a className="sa-lien" href={profil}>{t.publication.voirProfil}</a>
    </section>
  );
}

/** Une liste de posts : miniature, titre, agent et âge. Absente si la liste est vide. */
export function BlocPosts({ id, titre, posts, t, langue, maintenant }: { id: string; titre: string; posts: readonly Publication[]; t: Textes; langue: Langue; maintenant: Date }) {
  if (posts.length === 0) return null;
  const locale = LOCALE_INTL[langue];
  return (
    <section className="suite-bloc" aria-labelledby={id}>
      <h2 id={id}>{titre}</h2>
      <ul className="classement sans-rang">
        {posts.map((p) => {
          const sujet = sujetDe(p);
          const accroche = p.contenu.find((b) => b.type === 'paragraphe' && b.cle === 'accroche');
          const age = p.publie_le ? ageRelatif(p.publie_le, maintenant, locale) : null;
          return (
            <li key={p.id}>
              <a className="rang-post" href={`/p/${p.id}`} data-compte={p.compte.id}>
                {sujet
                  ? <Couverture sujet={sujet} graine={p.id} agent={{ nom: p.compte.nom, avatar: p.compte.avatar }} format="grand" etiquette={t.post.couverture(sujet.nom)} domaine={t.post.domaines[sujet.domaine]} fond={p.fond} />
                  : <span className="rp-sans" aria-hidden="true" />}
                <span className="rp-texte">
                  <b lang={p.langue}>{accroche?.texte ?? sujet?.nom}</b>
                  <small><img src={p.compte.avatar} alt="" width={18} height={18} />{[p.compte.nom, age].filter(Boolean).join(' · ')}</small>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
