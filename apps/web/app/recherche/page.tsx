// Recherche (SPEC §7.15), interactive depuis le 2026-11-07 : un champ qui propose des publications pendant la frappe et
// les sujets du moment en raccourcis (RechercheVivante.tsx) ; avec une requête, les publications trouvées, chacune avec
// la raison qui la fait remonter. Aucun résultat n'est inventé.
import type { Metadata } from 'next';
import { LOCALE_INTL, textesDe, type Textes } from '@curation/textes';
import type { ResultatRecherche } from '@curation/contrat';
import { fil, recherche, RequeteInvalide } from '../../lib/lectures.ts';
import { Cadre, Vide } from '../../components/Cadre.tsx';
import { CartePost } from '../../components/CartePost.tsx';
import { RechercheVivante } from '../../components/RechercheVivante.tsx';
import { Couverture } from '../../components/Couverture.tsx';
import { ageRelatif, avecVideo, topRecent } from '../../lib/explorer.ts';
import { sujetDe, sujetDeLAdresse } from '../../lib/sujet.ts';
import { contexte, langueDeLaRequete } from '../../lib/serveur.ts';

type Parametres = { searchParams: Promise<{ q?: string | string[]; tri?: string | string[] }> };

const premier = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

export async function generateMetadata({ searchParams }: Parametres): Promise<Metadata> {
  const t = textesDe(await langueDeLaRequete());
  const q = premier((await searchParams).q).trim();
  return { title: q ? `${q.slice(0, 60)} · ${t.recherche.titre}` : t.commun.rechercher };
}

function raison(r: ResultatRecherche, t: Textes): string | null {
  const c = r.correspondances[0];
  if (!c) return null;
  return c.champ === 'terme_proche' ? t.recherche.termeProche : t.recherche.trouveDans(t.recherche.champs[c.champ]);
}

export default async function Recherche({ searchParams }: Parametres) {
  const ctx = await contexte();
  const t = textesDe(ctx.langue);
  const sp = await searchParams;
  const q = premier(sp.q).trim().slice(0, 200);
  const tri = premier(sp.tri) === 'recents' ? 'recents' : 'pertinence';

  // Sujets du moment (les plus fréquents parmi les 50 derniers posts), proposés sous le champ.
  const compte = new Map<string, number>();
  const recents = (await fil(ctx, { limite: 50 }).catch(() => null))?.publications ?? [];
  for (const p of recents) {
    const s = sujetDe(p);
    if (s) compte.set(s.nom, (compte.get(s.nom) ?? 0) + 1);
  }
  const sujets = [...compte.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([nom]) => nom);
  const champ = (
    <RechercheVivante
      requete={q} langue={ctx.langue} sujets={sujets}
      l={{ champ: t.commun.rechercherPublications, indice: t.recherche.indice, propositions: t.vitrine.propositions, sujets: t.vitrine.sujetsPopulaires, aucune: t.vitrine.aucunePropositon, rechercher: t.commun.rechercher }}
    />
  );
  if (!q) {
    // Explorer sans requête (lib/explorer.ts) : le top des dernières 24 heures en classement serré, une miniature par
    // post (2026-12-04), puis les posts qui portent une vidéo. Les vidéos des chaînes ont leur rubrique : /videos.
    const top = topRecent(recents, new Date());
    const videos = avecVideo(recents);
    const maintenant = new Date();
    return (
      <Cadre langue={ctx.langue} rubrique="recherche">
        <h1 className="titre-page">{t.commun.rechercher}</h1>
        {champ}
        <section className="bloc-explorer" aria-labelledby="top-24h">
          <h2 className="titre-section" id="top-24h">{t.recherche.top24}</h2>
          <p className="note-fil">{top.length > 0 ? t.recherche.top24Regle : t.recherche.top24Vide}</p>
          {top.length > 0 && (
            <ol className="classement">
              {top.map(({ p, sources }, i) => {
                const sujet = sujetDe(p);
                const titre = p.contenu.find((b) => b.type === 'paragraphe' && b.cle === 'accroche');
                const age = p.publie_le ? ageRelatif(p.publie_le, maintenant, LOCALE_INTL[ctx.langue]) : null;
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
          )}
        </section>
        <section className="bloc-explorer" aria-labelledby="videos">
          <h2 className="titre-section" id="videos">{t.recherche.videos}</h2>
          {videos.length === 0 && <p className="note-fil">{t.recherche.videosVide}</p>}
          {videos.length > 0 && (
            <div className="grille-sujets">
              {videos.map((p) => {
                // Une sélection n'a pas de sujet unique : la couverture vient alors de la page d'origine de la vidéo.
                const sujet = sujetDe(p) ?? sujetDeLAdresse(p.video.page);
                return (
                  <a key={p.id} className="tuile-sujet tuile-video" href={`/p/${p.id}`} data-compte={p.compte.id}>
                    {sujet && <Couverture sujet={sujet} graine={p.id} agent={{ nom: p.compte.nom, avatar: p.compte.avatar }} format="grand" etiquette={t.post.couverture(sujet.nom)} domaine={t.post.domaines[sujet.domaine]} fond={p.fond} />}
                    <span><b>{p.video.titre ?? sujet?.nom ?? p.video.editeur}</b><small>{t.post.video.lecteur(p.video.editeur)}</small></span>
                  </a>
                );
              })}
            </div>
          )}
          <a className="lien-rubrique" href="/videos">{t.videos.voirRubrique} <span aria-hidden="true" className="icone-sens">→</span></a>
        </section>
      </Cadre>
    );
  }

  let reponse = null;
  let invalide = false;
  try {
    reponse = await recherche(ctx, q, { tri });
  } catch (e) {
    if (!(e instanceof RequeteInvalide)) throw e;
    invalide = true;
  }
  const lienTri = (valeur: 'pertinence' | 'recents', libelle: string) => (
    <a href={`/recherche?${new URLSearchParams({ q, tri: valeur })}`} aria-current={tri === valeur ? 'page' : undefined}>{libelle}</a>
  );
  return (
    <Cadre langue={ctx.langue} rubrique="recherche" requete={q}>
      <h1 className="titre-page">{t.recherche.titre}</h1>
      {champ}
      {invalide || !reponse ? (
        <Vide titre={t.recherche.invalide} />
      ) : reponse.resultats.length === 0 ? (
        <Vide titre={t.recherche.aucunResultat(q)} texte={t.recherche.aucunResultatMessage} />
      ) : (
        <>
          <nav className="onglets" aria-label={t.recherche.tri}>
            {lienTri('pertinence', t.recherche.pertinence)}
            {lienTri('recents', t.recherche.recents)}
          </nav>
          <p className="compte-resultats" role="status">{t.recherche.resultats(reponse.total)}</p>
          {reponse.resultats.map((r) => <CartePost key={r.publication.id} p={r.publication} t={t} langue={ctx.langue} raison={raison(r, t)} />)}
        </>
      )}
    </Cadre>
  );
}
