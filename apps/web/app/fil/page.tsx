// Accueil du réseau social (SPEC §6, §7.4) : les publications, triées et paginées par curseur par l'API v1, en cartes
// (CartePost) dans le cadre plein écran du réseau (Cadre.tsx). Le 2026-11-06, l'utilisateur a fait supprimer la page
// « fil » à part (titre, rangée d'agents, fenêtre posée sur le papier lilas) : « Voir le fil » mène ici, au vrai réseau.
// Depuis le 2026-12-06 (« des fils personnalisés », « des annonces agréables ») : ce fil est l'onglet « Tout » de
// FilVivant.tsx, à côté de « Pour vous » et « Enregistrés », et un agent s'y présente tous les cinq posts.
import { Fragment } from 'react';
import type { Metadata } from 'next';
import { LOCALE_INTL, textesDe } from '@curation/textes';
import { BandeauFlash } from '../../components/BandeauFlash.tsx';
import { flash } from '../../lib/flash.ts';
import { facesAFace, fil } from '../../lib/lectures.ts';
import { AnnonceAgent } from '../../components/AnnonceAgent.tsx';
import { CartePost } from '../../components/CartePost.tsx';
import { Couverture, Logo } from '../../components/Couverture.tsx';
import { FilVivant } from '../../components/FilVivant.tsx';
import { BoutonSuivre } from '../../components/Gouts.tsx';
import { Perso } from '../../components/Personnages.tsx';
import { PERSONNAGES } from '../../lib/personnages.ts';
import { sujetDe, sujetDeLAdresse, type Sujet } from '../../lib/sujet.ts';
import { decompte, entrepriseDeCle, entreprisesDe } from '../../lib/entreprise.ts';
import type { Publication } from '../../../../packages/contrat/src/index.ts';
import { Cadre, Vide } from '../../components/Cadre.tsx';
import { SuiteDuFil } from '../../components/SuiteDuFil.tsx';
import { contexte, langueDeLaRequete } from '../../lib/serveur.ts';

export async function generateMetadata(): Promise<Metadata> {
  return { title: textesDe(await langueDeLaRequete()).vitrine.reseau };
}

/** Rang, dans la page, du premier post suivi d'un agent qui se présente, puis écart entre deux présentations. */
const PREMIERE_ANNONCE = 2;
const ECART_ANNONCES = 5;

export default async function Fil({ searchParams }: { searchParams: Promise<{ entreprise?: string | string[] }> }) {
  const ctx = await contexte();
  const t = textesDe(ctx.langue);
  // Entreprise choisie (2026-12-03, lib/entreprise.ts) : son fil vient des 50 derniers posts lus plus bas pour les
  // sujets, sans lecture de plus en base ; la recherche couvre tout le réseau.
  const demande = (await searchParams).entreprise;
  const choisie = entrepriseDeCle(Array.isArray(demande) ? demande[0] : demande);
  const page = choisie ? null : await fil(ctx).catch((e: unknown) => {
    console.error('Fil :', e instanceof Error ? e.message : e);
    return null;
  });
  // Les sujets (anciennement la page Explorer, fusionnée ici le 2026-11-06) : un rendu par sujet, avec le nombre de posts.
  const recents = await fil(ctx, { limite: 50 }).catch(() => null);
  const faces = choisie ? null : await facesAFace(ctx).catch(() => null);
  // eslint-disable-next-line react-hooks/purity -- page rendue à chaque requête : l'heure du rendu est voulue.
  const maintenant = new Date(Date.now());
  const presentes = decompte(recents?.publications ?? []);
  const retenues = choisie ? (recents?.publications ?? []).filter((p) => entreprisesDe(p).includes(choisie.cle)) : [];
  const sujets = new Map<string, { sujet: Sujet; p: Publication; n: number }>();
  for (const p of recents?.publications ?? []) {
    const sujet = sujetDe(p);
    if (!sujet) continue;
    const deja = sujets.get(sujet.nom);
    if (deja) deja.n++;
    else sujets.set(sujet.nom, { sujet, p, n: 1 });
  }
  // Fils personnalisés : les six agents et les entreprises des posts récents, à suivre sans compte (FilVivant.tsx).
  const libellesSuivre = { suivre: t.vitrine.suivre, suivi: t.gouts.suivi };
  const agentsDuFil = PERSONNAGES.map((x, i) => ({ id: x.id, nom: x.nom, couleur: x.couleur, role: t.vitrine.roles[x.id] ?? '', figure: <Perso p={x} i={i} /> }));
  const entreprisesDuFil = presentes.map(({ entreprise: e }) => {
    const sujet = sujetDeLAdresse(e.adresse);
    return { cle: e.cle, nom: e.nom, logo: sujet ? <Logo sujet={sujet} /> : null };
  });
  // Les agents qui se présentent dans le fil (AnnonceAgent.tsx) : ceux qui ont publié parmi les posts récents, du plus
  // actif au moins actif, avec leur dernier post (les posts récents sont lus du plus récent au plus ancien).
  const parAgent = new Map<string, { n: number; dernier: Publication }>();
  for (const p of recents?.publications ?? []) {
    const deja = parAgent.get(p.compte.id);
    if (deja) deja.n++;
    else parAgent.set(p.compte.id, { n: 1, dernier: p });
  }
  const presentations = PERSONNAGES.flatMap((perso, rang) => {
    const a = parAgent.get(perso.id);
    return a ? [{ perso, rang, ...a }] : [];
  }).sort((a, b) => b.n - a.n);
  return (
    <Cadre langue={ctx.langue} rubrique="accueil">
      <h1 className="titre-page">{t.vitrine.reseau}</h1>
      {/* Flash (2026-12-08, « flash c'est les nouveaux modèles », « et nouveaux skills en résumé ») : lib/flash.ts. */}
      {!choisie && <BandeauFlash lignes={flash(recents?.publications ?? [], maintenant)} t={t} locale={LOCALE_INTL[ctx.langue]} maintenant={maintenant} />}
      {/* Versus de modèles, tout en haut (2026-12-06, « je veux que tu fasses en haut des versus des modèles IA ») : les six
          plus récents rapprochements de deux nouveaux modèles, d'après nos posts (face à face du 2026-11-24). Avant, trois
          petites tuiles sous les sujets. Rien n'est classé ni testé : chaque carte mène à la fiche comparée. */}
      {!choisie && faces && faces.paires.length > 0 && (
        <nav className="versus" aria-label={t.faceAFace.titre}>
          {faces.paires.slice(0, 6).map((x) => (
            <a key={x.paire} className="carte-versus" href={`/face-a-face/${x.paire}`}>
              <small>{t.faceAFace.titre}</small>
              <span className="cv-duel">
                {x.cotes.map((c, i) => {
                  const sujet = sujetDeLAdresse(c.url);
                  return (
                    <Fragment key={c.id}>
                      {i === 1 && <span className="cv-vs" aria-hidden="true">VS</span>}
                      <span className="cv-cote">
                        {sujet && <span className="tf-logo" aria-hidden="true"><Logo sujet={sujet} /></span>}
                        <b><bdi dir="ltr">{c.produit}</bdi></b>
                      </span>
                    </Fragment>
                  );
                })}
              </span>
            </a>
          ))}
        </nav>
      )}
      <FilVivant langue={ctx.langue} agents={agentsDuFil} entreprises={entreprisesDuFil} force={choisie ? 'tout' : null}>
        {(presentes.length > 0 || choisie) && (
          <nav className="entreprises" aria-label={t.vitrine.entreprises}>
            <a href="/fil" aria-current={choisie ? undefined : 'page'}>{t.vitrine.toutesEntreprises}</a>
            {presentes.map(({ entreprise: e, n }) => {
              const sujet = sujetDeLAdresse(e.adresse);
              return (
                <a key={e.cle} href={`/fil?entreprise=${e.cle}`} aria-current={choisie?.cle === e.cle ? 'page' : undefined}>
                  {sujet && <span className="tf-logo" aria-hidden="true"><Logo sujet={sujet} /></span>}
                  <bdi dir="ltr">{e.nom}</bdi>
                  <small>{n}</small>
                </a>
              );
            })}
          </nav>
        )}
        {!choisie && sujets.size > 0 && (
          <nav className="grille-sujets bande-sujets" aria-label={t.commun.explorer}>
            {[...sujets.values()].map(({ sujet, p, n }) => (
              <a key={sujet.nom} className="tuile-sujet" href={`/recherche?${new URLSearchParams({ q: sujet.nom })}`} data-compte={p.compte.id}>
                <Couverture sujet={sujet} graine={p.id} agent={{ nom: p.compte.nom, avatar: p.compte.avatar }} format="grand" etiquette={t.post.couverture(sujet.nom)} domaine={t.post.domaines[sujet.domaine]} fond={p.fond} />
                <span><b>{sujet.nom}</b><small>{t.vitrine.nPosts(n)}</small></span>
              </a>
            ))}
          </nav>
        )}
        {choisie ? (
          recents === null ? (
            <Vide titre={t.fil.erreur} />
          ) : (
            <>
              <div className="tete-entreprise">
                <p className="note-fil" role="status">
                  {t.vitrine.parmiDerniers(retenues.length, recents.publications.length)}{' · '}
                  <a href={`/recherche?${new URLSearchParams({ q: choisie.nom })}`}>{t.vitrine.chercherPartout(choisie.nom)}</a>
                </p>
                <BoutonSuivre type="entreprises" cle={choisie.cle} nom={choisie.nom} l={libellesSuivre} />
              </div>
              {retenues.map((p) => <CartePost key={p.id} p={p} t={t} langue={ctx.langue} />)}
            </>
          )
        ) : page === null ? (
          <Vide titre={t.fil.erreur} />
        ) : page.publications.length === 0 ? (
          <Vide titre={t.fil.vide} texte={t.fil.videMessage} />
        ) : (
          <>
            {page.publications.map((p, i) => {
              const a = i >= PREMIERE_ANNONCE && (i - PREMIERE_ANNONCE) % ECART_ANNONCES === 0 ? presentations[(i - PREMIERE_ANNONCE) / ECART_ANNONCES] : undefined;
              return (
                <Fragment key={p.id}>
                  <CartePost p={p} t={t} langue={ctx.langue} />
                  {a && <AnnonceAgent perso={a.perso} rang={a.rang} t={t} dernier={a.dernier} n={a.n} total={recents?.publications.length ?? a.n} />}
                </Fragment>
              );
            })}
            <SuiteDuFil curseur={page.curseur_suivant} langue={ctx.langue} carte />
          </>
        )}
      </FilVivant>
    </Cadre>
  );
}
