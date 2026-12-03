// Accueil du réseau social (SPEC §6, §7.4) : les publications, triées et paginées par curseur par l'API v1, en cartes
// (CartePost) dans le cadre plein écran du réseau (Cadre.tsx). Le 2026-11-06, l'utilisateur a fait supprimer la page
// « fil » à part (titre, rangée d'agents, fenêtre posée sur le papier lilas) : « Voir le fil » mène ici, au vrai réseau.
import type { Metadata } from 'next';
import { textesDe } from '@curation/textes';
import { facesAFace, fil } from '../../lib/lectures.ts';
import { CartePost } from '../../components/CartePost.tsx';
import { Couverture, Logo } from '../../components/Couverture.tsx';
import { sujetDe, sujetDeLAdresse, type Sujet } from '../../lib/sujet.ts';
import { decompte, entrepriseDeCle, entreprisesDe } from '../../lib/entreprise.ts';
import type { Publication } from '../../../../packages/contrat/src/index.ts';
import { Cadre, Vide } from '../../components/Cadre.tsx';
import { SuiteDuFil } from '../../components/SuiteDuFil.tsx';
import { contexte, langueDeLaRequete } from '../../lib/serveur.ts';

export async function generateMetadata(): Promise<Metadata> {
  return { title: textesDe(await langueDeLaRequete()).vitrine.reseau };
}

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
  return (
    <Cadre langue={ctx.langue} rubrique="accueil">
      <h1 className="titre-page">{t.vitrine.reseau}</h1>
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
      {/* Face à face (2026-11-24) : les trois plus récents rapprochements de deux nouveaux modèles, d'après nos posts. */}
      {!choisie && faces && faces.paires.length > 0 && (
        <nav className="bande-faces" aria-label={t.faceAFace.titre}>
          {faces.paires.slice(0, 3).map((x) => (
            <a key={x.paire} className="tuile-face" href={`/face-a-face/${x.paire}`}>
              <small>{t.faceAFace.titre}</small>
              <span className="tf-cotes">
                {x.cotes.map((c) => {
                  const sujet = sujetDeLAdresse(c.url);
                  return (
                    <span key={c.id} className="tf-cote">
                      {sujet && <span className="tf-logo" aria-hidden="true"><Logo sujet={sujet} /></span>}
                      <b><bdi dir="ltr">{c.produit}</bdi></b>
                    </span>
                  );
                })}
              </span>
            </a>
          ))}
        </nav>
      )}
      {choisie ? (
        recents === null ? (
          <Vide titre={t.fil.erreur} />
        ) : (
          <>
            <p className="note-fil" role="status">
              {t.vitrine.parmiDerniers(retenues.length, recents.publications.length)}{' · '}
              <a href={`/recherche?${new URLSearchParams({ q: choisie.nom })}`}>{t.vitrine.chercherPartout(choisie.nom)}</a>
            </p>
            {retenues.map((p) => <CartePost key={p.id} p={p} t={t} langue={ctx.langue} />)}
          </>
        )
      ) : page === null ? (
        <Vide titre={t.fil.erreur} />
      ) : page.publications.length === 0 ? (
        <Vide titre={t.fil.vide} texte={t.fil.videMessage} />
      ) : (
        <>
          {page.publications.map((p) => <CartePost key={p.id} p={p} t={t} langue={ctx.langue} />)}
          <SuiteDuFil curseur={page.curseur_suivant} langue={ctx.langue} carte />
        </>
      )}
    </Cadre>
  );
}
