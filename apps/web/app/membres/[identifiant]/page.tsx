// /membres/<nom d'utilisateur> : la page publique d'un membre — pseudo, présentation et posts. Ni e-mail, ni date
// d'inscription, ni méthode de connexion. Comptes fermés sur ce site : la page n'existe pas (404).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { textesDe } from '@curation/textes';
import { pageDeMembre } from '../../../../../src/membres/identite.ts';
import { nombrePostsDe, postsDeMembres } from '../../../../../src/membres/social.ts';
import { compteursAbonnements } from '../../../../../src/membres/abonnements.ts';
import { BoutonBloquer, BoutonPartager, BoutonSAbonner } from '../../../components/BoutonsMembre.tsx';
import { gardesDe } from '../../../lib/social-profil.ts';
import { Cadre } from '../../../components/Cadre.tsx';
import { PostMembre } from '../../../components/PostMembre.tsx';
import { EnteteProfil, ListeGardes } from '../../../components/EnteteProfil.tsx';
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
      <EnteteProfil membre={m} bio={p.bio} posts={nbPosts} abonnes={compteurs.abonnes} abonnements={compteurs.abonnements} t={t}>
        {!p.aMoi && !p.bloque && <BoutonSAbonner id={m.id} abonne={compteurs.jeSuis} abonnes={compteurs.abonnes} chemin={chemin} sansCompteur />}
        {p.aMoi ? <a className="soc-bouton" href="/profil?modifier=1">{t.social.modifierProfil}</a> : !p.bloque && messagerieOuverte() && <a className="soc-bouton" href={lecteur ? `/messages/${m.identifiant}` : '/inscription?mode=connexion'}>{t.social.ecrireMessage}</a>}
        <BoutonPartager chemin={chemin} />
        {!p.aMoi && <BoutonBloquer id={m.id} bloque={p.bloque} />}
      </EnteteProfil>
      <nav className="profil-onglets" aria-label={m.nom}>
        <a href={chemin} aria-current={surJaime ? undefined : 'page'}>{t.social.ongletPosts}</a>
        {p.aMoi && <a href={`${chemin}?onglet=jaime`} aria-current={surJaime ? 'page' : undefined}>{t.social.ongletJaime}</a>}
      </nav>
      {surJaime
        ? <ListeGardes gardes={aimes} vide={t.social.jaimeVide} t={t} />
        : posts.length === 0 ? <p className="soc-intro">{t.social.postsDeVide.replace('{nom}', m.nom)}</p> : <ul className="soc-posts">{posts.map((x) => <li key={x.id}><PostMembre post={x} t={t} langue={ctx.langue} /></li>)}</ul>}
    </Cadre>
  );
}
