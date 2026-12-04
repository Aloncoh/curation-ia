// Rubrique « Vidéos » (demande de l'utilisateur du 2026-12-04, ADR 0021) : les vidéos des chaînes suivies, à part des
// posts. Une vidéo en tête puis une grille, par date ou par vues ; chaque tuile ouvre la vidéo sur YouTube.
// Titres, miniatures, vues et durées sont des données de YouTube, affichées telles quelles et attribuées ; rien n'est
// inventé : une donnée absente est masquée. Les miniatures passent par le serveur du site (app/medias/yt).
import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import { LOCALE_INTL, textesDe, type Textes } from '@curation/textes';
import type { Chaine } from '../../../../src/videos/chaines.ts';
import { CHAINES_VIDEO } from '../../../../src/videos/chaines.ts';
import { Cadre, Vide } from '../../components/Cadre.tsx';
import { ageRelatif } from '../../lib/explorer.ts';
import { adresseMiniature, chaineDe, dureeAffichee, videosAMontrer, type TriVideos } from '../../lib/rubrique-videos.ts';
import { couleurDe } from '../../lib/sujet.ts';
import { contexte, langueDeLaRequete } from '../../lib/serveur.ts';
import { videosDesChainesSuivies, type VideoDeChaine } from '../../lib/videos.ts';

type Parametres = { searchParams: Promise<{ tri?: string | string[]; chaine?: string | string[] }> };

const premier = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

export async function generateMetadata(): Promise<Metadata> {
  return { title: textesDe(await langueDeLaRequete()).videos.titre };
}

const adresse = (tri: TriVideos, chaine: Chaine | null) => {
  const q = new URLSearchParams();
  if (tri === 'vues') q.set('tri', 'vues');
  if (chaine) q.set('chaine', chaine.identifiant.slice(1));
  const s = q.toString();
  return s ? `/videos?${s}` : '/videos';
};

function Tuile({ v, t, locale, maintenant, une = false, rang = null }: { v: VideoDeChaine; t: Textes; locale: string; maintenant: Date; une?: boolean; rang?: number | null }) {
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

export default async function Videos({ searchParams }: Parametres) {
  const ctx = await contexte();
  const t = textesDe(ctx.langue);
  const sp = await searchParams;
  const tri: TriVideos = premier(sp.tri) === 'vues' ? 'vues' : 'recentes';
  const toutes = (await videosDesChainesSuivies()) ?? [];
  // Seules les chaînes dont une vidéo a été lue sont proposées ; une chaîne inconnue ou vide revient à « Toutes ».
  const presentes = CHAINES_VIDEO.filter((c) => toutes.some((v) => v.chaine === c.nom));
  const demandee = chaineDe(premier(sp.chaine));
  const chaine = demandee && presentes.includes(demandee) ? demandee : null;
  const maintenant = new Date();
  const locale = LOCALE_INTL[ctx.langue];
  const videos = videosAMontrer(toutes, tri, chaine, maintenant);
  const [tete, ...suite] = videos;
  const onglet = (valeur: TriVideos, libelle: string) => <a href={adresse(valeur, chaine)} aria-current={tri === valeur ? 'page' : undefined}>{libelle}</a>;
  return (
    <Cadre langue={ctx.langue} rubrique="videos" large>
      <h1 className="titre-page">{t.videos.titre}</h1>
      {presentes.length > 0 && <p className="intro-page">{t.videos.intro(presentes.length)}</p>}
      {toutes.length === 0 ? (
        <Vide titre={t.videos.vide} />
      ) : (
        <>
          <nav className="onglets" aria-label={t.videos.tri}>
            {onglet('recentes', t.videos.recentes)}
            {onglet('vues', t.videos.plusVues)}
          </nav>
          <nav className="entreprises chaines-video" aria-label={t.videos.chaines}>
            <a href={adresse(tri, null)} aria-current={chaine ? undefined : 'page'}>{t.videos.toutes}</a>
            {presentes.map((c) => (
              <a key={c.identifiant} href={adresse(tri, c)} aria-current={chaine === c ? 'page' : undefined} style={{ '--c': couleurDe(c.nom) } as CSSProperties}>
                <i className="yt-pastille" aria-hidden="true">{c.nom.slice(0, 1)}</i><bdi dir="ltr">{c.nom}</bdi>
              </a>
            ))}
          </nav>
          {tri === 'vues' && <p className="note-fil">{t.videos.regleVues}</p>}
          {!tete ? (
            <Vide titre={chaine ? t.videos.videChaine : t.videos.vide} />
          ) : (
            <>
              <Tuile v={tete} t={t} locale={locale} maintenant={maintenant} une rang={tri === 'vues' ? 1 : null} />
              {suite.length > 0 && (
                <div className="grille-videos">
                  {suite.map((v, i) => <Tuile key={v.id} v={v} t={t} locale={locale} maintenant={maintenant} rang={tri === 'vues' ? i + 2 : null} />)}
                </div>
              )}
            </>
          )}
          <p className="note-fil">
            {t.videos.donnees}{' '}
            <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">{t.recherche.conditionsYouTube}</a>
          </p>
        </>
      )}
    </Cadre>
  );
}
