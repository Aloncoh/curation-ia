// /membres/<nom d'utilisateur> : la page publique d'un membre — pseudo, présentation et posts. Ni e-mail, ni date
// d'inscription, ni méthode de connexion. Comptes fermés sur ce site : la page n'existe pas (404).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { textesDe } from '@curation/textes';
import { pageDeMembre } from '../../../../../src/membres/identite.ts';
import { postsDeMembres } from '../../../../../src/membres/social.ts';
import { compteursAbonnements } from '../../../../../src/membres/abonnements.ts';
import { BoutonBloquer, BoutonPartager, BoutonSAbonner } from '../../../components/BoutonsMembre.tsx';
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

export default async function Page({ params }: { params: Promise<{ identifiant: string }> }) {
  if (!socialOuvert()) notFound();
  const [ctx, lecteur, { identifiant }] = await Promise.all([contexte(), membreDeSession(), params]);
  const p = await pageDeMembre(base(), lecteur?.id ?? null, identifiant);
  if (!p) notFound();
  const t = textesDe(ctx.langue);
  const m = p.membre;
  const [posts, compteurs] = await Promise.all([
    postsDeMembres(base(), lecteur?.id ?? null, { auteur: m.id, limite: 30 }),
    compteursAbonnements(base(), m.id, lecteur?.id ?? null),
  ]);
  const chemin = `/membres/${m.identifiant}`;
  return (
    <Cadre langue={ctx.langue} rubrique="communaute">
      <section className="soc-post page-membre" aria-labelledby="membre-nom">
        <header>
          <Avatar nom={m.nom} image={m.image} taille={72} />
          <div><h1 id="membre-nom" dir="auto">{m.nom}</h1><p><bdi dir="ltr">@{m.identifiant}</bdi></p></div>
        </header>
        {p.bio && <p className="soc-texte" dir="auto">{p.bio}</p>}
        <div className="soc-ligne">
          {p.aMoi || p.bloque
            ? <a className="soc-compteur" href={`${chemin}/abonnes`}>{compteurs.abonnes === 1 ? t.social.abonnesUn : t.social.abonnes.replace('{n}', String(compteurs.abonnes))}</a>
            : <BoutonSAbonner id={m.id} abonne={compteurs.jeSuis} abonnes={compteurs.abonnes} chemin={chemin} />}
          <a className="soc-compteur" href={`${chemin}/abonnements`}>{t.social.abonnements.replace('{n}', String(compteurs.abonnements))}</a>
        </div>
        <div className="soc-ligne">
          {p.aMoi ? <a className="soc-bouton" href="/profil">{t.membre.titre}</a> : !p.bloque && messagerieOuverte() && <a className="soc-bouton plein" href={lecteur ? `/messages/${m.identifiant}` : '/inscription?mode=connexion'}>{t.social.ecrireMessage}</a>}
          <BoutonPartager chemin={`/membres/${m.identifiant}`} />
          {!p.aMoi && <BoutonBloquer id={m.id} bloque={p.bloque} />}
        </div>
      </section>
      <h2 className="soc-sous-titre">{t.social.postsDe.replace('{nom}', m.nom)}</h2>
      {posts.length === 0 ? <p className="soc-intro">{t.social.postsDeVide.replace('{nom}', m.nom)}</p> : <ul className="soc-posts">{posts.map((x) => <li key={x.id}><PostMembre post={x} t={t} langue={ctx.langue} /></li>)}</ul>}
    </Cadre>
  );
}
