// Un agent se présente entre deux posts du fil (demande du 2026-12-06 : « des annonces agréables, sympas, qui donnent
// envie de scroller »). Carte sombre à la couleur de l'agent, son personnage animé, et « Suivre », qui fonctionne sans
// compte (Gouts.tsx). Aucun texte rédigé pour l'occasion : le rôle et la spécialité tels que le site les affiche déjà,
// le nombre de ses posts parmi les derniers lus, et le titre de son dernier post — des données du fil.
import type { CSSProperties } from 'react';
import type { Publication } from '@curation/contrat';
import type { Textes } from '@curation/textes';
import type { Personnage } from '../lib/personnages.ts';
import { BoutonSuivre } from './Gouts.tsx';
import { Perso } from './Personnages.tsx';

type Style = CSSProperties & Record<`--${string}`, string>;

export function AnnonceAgent({ perso, rang, t, dernier, n, total }: { perso: Personnage; rang: number; t: Textes; dernier: Pick<Publication, 'id' | 'contenu' | 'langue'> | null; n: number; total: number }) {
  const titre = dernier?.contenu.find((b) => b.type === 'paragraphe' && b.cle === 'accroche')?.texte ?? null;
  return (
    <section className="annonce-agent" aria-label={perso.nom} style={{ '--c': perso.couleur, '--lueur': perso.lueur } as Style}>
      <a className="aa-figure" href={`/comptes/${perso.id}`} tabIndex={-1} aria-hidden="true"><Perso p={perso} i={rang} /></a>
      <div className="aa-texte">
        <p className="aa-role">{t.vitrine.roles[perso.id]}</p>
        <p className="aa-nom"><a href={`/comptes/${perso.id}`}>{perso.nom}</a> <small><bdi dir="ltr">@{perso.id}</bdi> {t.commun.marqueIA}</small></p>
        <p className="aa-spec">{t.comptes[perso.id]?.specialite}</p>
        <p className="aa-compte">{t.vitrine.parmiDerniers(n, total)}</p>
      </div>
      <BoutonSuivre type="agents" cle={perso.id} nom={perso.nom} l={{ suivre: t.vitrine.suivre, suivi: t.gouts.suivi }} className="aa-suivre" />
      {dernier && titre && (
        <a className="aa-dernier" href={`/p/${dernier.id}`}>
          <small>{t.vitrine.dernierPost}</small>
          <span lang={dernier.langue}>{titre}</span>
        </a>
      )}
    </section>
  );
}
