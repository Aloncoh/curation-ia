// Tuile d'une vidéo d'une chaîne suivie (rubrique « Vidéos », accueil) : miniature servie par le site, durée, titre,
// chaîne, mention YouTube, vues et âge. Données de YouTube affichées telles quelles ; une donnée non lue est masquée.
// Styles : app/actus.css.
import type { CSSProperties } from 'react';
import type { Textes } from '@curation/textes';
import { ageRelatif } from '../lib/explorer.ts';
import { adresseMiniature, dureeAffichee } from '../lib/rubrique-videos.ts';
import { couleurDe } from '../lib/sujet.ts';
import type { VideoDeChaine } from '../lib/videos.ts';

export function TuileVideo({ v, t, locale, maintenant, une = false, rang = null }: { v: VideoDeChaine; t: Textes; locale: string; maintenant: Date; une?: boolean; rang?: number | null }) {
  const image = adresseMiniature(v, une ? 1000 : 480);
  const age = ageRelatif(v.publie_le, maintenant, locale);
  const vues = v.vues === null ? null : t.videos.vues(new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(v.vues));
  return (
    <a className={`tuile-yt${une ? ' une' : ''}`} href={v.url} target="_blank" rel="noopener noreferrer" style={{ '--c': couleurDe(v.chaine) } as CSSProperties}>
      <span className="yt-image">
        {image
          ? <img src={image} alt="" width={une ? 1280 : 480} height={une ? 720 : 270} loading={une ? 'eager' : 'lazy'} decoding="async" />
          : <bdi className="yt-sans" dir="ltr">{v.chaine}</bdi>}
        {rang !== null && <span className="yt-rang">{rang}</span>}
        {v.duree_s !== null && <span className="yt-duree">{dureeAffichee(v.duree_s)}</span>}
      </span>
      <span className="yt-texte">
        <b dir="auto">{v.titre}</b>
        <small className="yt-source">
          <i className="yt-pastille" aria-hidden="true">{v.chaine.slice(0, 1)}</i>
          <bdi dir="ltr">{v.chaine}</bdi>
          <span>· YouTube <span aria-hidden="true">↗</span><span className="sr-only">{t.commun.nouvelOnglet}</span></span>
        </small>
        {(vues || age) && <small>{[vues, age].filter(Boolean).join(' · ')}</small>}
      </span>
    </a>
  );
}
