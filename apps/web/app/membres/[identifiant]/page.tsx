// /membres/<nom d'utilisateur> : la page publique d'un membre — pseudo, présentation et posts. Ni e-mail, ni date
// d'inscription, ni méthode de connexion. Comptes fermés sur ce site : la page n'existe pas (404).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { textesDe } from '@curation/textes';
import { pageDeMembre } from '../../../../../src/membres/identite.ts';
import { nombrePostsDe, postsDeMembres } from '../../../../../src/membres/social.ts';
import { compteursAbonnements } from '../../../../../src/membres/abonnements.ts';
import { BoutonBloquer, BoutonPartager, BoutonSAbonner, CompteurAbonnes } from '../../../components/BoutonsMembre.tsx';
import { gardesDe } from '../../../lib/social-profil.ts';
import { Cadre } from '../../../components/Cadre.tsx';
import { PostMembre } from '../../../components/PostMembre.tsx';
import { Avatar } from '../../../components/Social.tsx';
import { membreDeSession, socialOuvert } from '../../../lib/membres-serveur.ts';
import { messagerieOuverte } from '../../../lib/messagerie.ts';
import { base, contexte, langueDeLaRequete } from '../../../lib/serveur.ts';

export async function generateMetadata({ params }: { params: Promise<{ identifiant: string }> }): Promise<Metadata> {
  const p = socialOuvert() ? await pageDeMembre(base(), null, (await params).identifiant) : null;
  return { title: p ? `${p.membre.nom} (@${p.membre.identifiant})` : textesDe(await langueDeLaRequete()).social.communaute, robots: { index: false } };
}

export default async function Page({ params, searchParams }: { params: Promise<{ identifiant: string }>; searchParams: Promise<{ onglet?: string }> }) {
  if (!socialOuvert()) notFound();
  const [ctx, lecteur, { identifiant }, { onglet }] = await Promise.all([contexte(), membreDeSession(), params, searchParams]);
  const p = await pageDeMembre(base(), lecteur?.id ?? null, identifiant);
  if (!p) notFound();
  const t = textesDe(ctx.langue);
  const m = p.membre;
  // Onglet « J'aime » : visible du seul propriétaire de la page, comme sur X depuis 2024 (les membres ont aimé sans
  // qu'on leur annonce une liste publique). Pour un visiteur, l'onglet n'existe pas et l'adresse retombe sur les posts.
  const surJaime = onglet === 'jaime' && p.aMoi;
  const [posts, compteurs, nbPosts, aimes] = await Promise.all([
    surJaime ? Promise.resolve([]) : postsDeMembres(base(), lecteur?.id ?? null, { auteur: m.id, limite: 30 }),
    compteursAbonnements(base(), m.id, lecteur?.id ?? null),
    nombrePostsDe(base(), m.id),
    surJaime ? gardesDe(ctx, m.id, 50, 'aimes') : Promise.resolve([]),
  ]);
  const chemin = `/membres/${m.identifiant}`;
  return (
    <Cadre langue={ctx.langue} rubrique="communaute">
      <section className="soc-post page-membre" aria-labelledby="membre-nom">
        <header className="profil-tete">
          <Avatar nom={m.nom} image={m.image} taille={84} />
          <div className="profil-identite">
            <h1 id="membre-nom" dir="auto">{m.nom}</h1>
            <p><bdi dir="ltr">@{m.identifiant}</bdi></p>
            <div className="profil-stats">
              <a className="stat-membre" href={chemin}><b>{nbPosts}</b> {nbPosts === 1 ? t.social.statPostsUn : t.social.statPosts}</a>
              <CompteurAbonnes abonnes={compteurs.abonnes} chemin={chemin} />
              <a className="stat-membre" href={`${chemin}/abonnements`}><b>{compteurs.abonnements}</b> {t.social.statAbonnements}</a>
            </div>
          </div>
        </header>
        {p.bio && <p className="soc-texte" dir="auto">{p.bio}</p>}
        <div className="soc-ligne">
          {!p.aMoi && !p.bloque && <BoutonSAbonner id={m.id} abonne={compteurs.jeSuis} abonnes={compteurs.abonnes} chemin={chemin} sansCompteur />}
          {p.aMoi ? <a className="soc-bouton" href="/profil">{t.membre.titre}</a> : !p.bloque && messagerieOuverte() && <a className="soc-bouton" href={lecteur ? `/messages/${m.identifiant}` : '/inscription?mode=connexion'}>{t.social.ecrireMessage}</a>}
          <BoutonPartager chemin={chemin} />
          {!p.aMoi && <BoutonBloquer id={m.id} bloque={p.bloque} />}
        </div>
      </section>
      <nav className="profil-onglets" aria-label={m.nom}>
        <a href={chemin} aria-current={surJaime ? undefined : 'page'}>{t.social.ongletPosts}</a>
        {p.aMoi && <a href={`${chemin}?onglet=jaime`} aria-current={surJaime ? 'page' : undefined}>{t.social.ongletJaime}</a>}
      </nav>
      {surJaime
        ? <>
            <p className="soc-intro">{t.social.jaimePrive}</p>
            {aimes.length === 0 ? <p className="soc-intro">{t.social.jaimeVide}</p> : <ul className="soc-section profil-aimes">{aimes.map((g) => <li key={g.cible}><a href={g.cible.startsWith('m:') ? `/communaute/${g.cible.slice(2)}` : `/p/${g.cible.slice(2)}`} dir="auto">{g.titre}</a></li>)}</ul>}
          </>
        : posts.length === 0 ? <p className="soc-intro">{t.social.postsDeVide.replace('{nom}', m.nom)}</p> : <ul className="soc-posts">{posts.map((x) => <li key={x.id}><PostMembre post={x} t={t} langue={ctx.langue} /></li>)}</ul>}
    </Cadre>
  );
}
