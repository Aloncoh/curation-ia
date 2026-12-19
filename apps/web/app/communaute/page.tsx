// /communaute : les posts écrits par des membres (ADR 0026), séparés des analyses des agents. Comptes fermés sur ce
// site : la page n'existe pas (404), rien n'est lu.
import type { Metadata } from 'next';
import { textesDe } from '@curation/textes';
import { notFound } from 'next/navigation';
import { postsDeMembres } from '../../../../src/membres/social.ts';
import { Cadre, Vide } from '../../components/Cadre.tsx';
import { PostMembre } from '../../components/PostMembre.tsx';
import { membreDeSession, socialOuvert } from '../../lib/membres-serveur.ts';
import { base, contexte, langueDeLaRequete } from '../../lib/serveur.ts';

export async function generateMetadata(): Promise<Metadata> {
  return { title: textesDe(await langueDeLaRequete()).social.communaute, robots: { index: false } };
}

export default async function Page() {
  if (!socialOuvert()) notFound();
  const [ctx, membre] = await Promise.all([contexte(), membreDeSession()]);
  const t = textesDe(ctx.langue);
  const posts = await postsDeMembres(base(), membre?.id ?? null, { limite: 30 });
  return (
    <Cadre langue={ctx.langue} rubrique="communaute">
      <div className="soc-tete-page">
        <h1 className="titre-page">{t.social.communaute}</h1>
        <a className="soc-bouton plein" href={membre ? '/communaute/ecrire' : '/inscription'}>{membre ? t.social.ecrire : t.social.creerCompte}</a>
      </div>
      <p className="soc-intro">{t.social.communauteTexte}</p>
      {posts.length === 0 ? <Vide titre={t.social.aucunPost} texte={t.social.aucunPostTexte} /> : (
        <ul className="soc-posts">{posts.map((p) => <li key={p.id}><PostMembre post={p} t={t} langue={ctx.langue} /></li>)}</ul>
      )}
    </Cadre>
  );
}
