// /communaute/ecrire : écrire un post de membre (ADR 0026). Sans session, retour à /inscription.
import type { Metadata } from 'next';
import { textesDe } from '@curation/textes';
import { notFound, redirect } from 'next/navigation';
import { BarreRetour, Cadre } from '../../../components/Cadre.tsx';
import { FormulairePost } from '../../../components/Social.tsx';
import { membreDeSession, socialOuvert } from '../../../lib/membres-serveur.ts';
import { contexte, langueDeLaRequete } from '../../../lib/serveur.ts';

export async function generateMetadata(): Promise<Metadata> {
  return { title: textesDe(await langueDeLaRequete()).social.ecrireTitre, robots: { index: false } };
}

export default async function Page() {
  if (!socialOuvert()) notFound();
  if (!(await membreDeSession())) redirect('/inscription');
  const ctx = await contexte();
  const t = textesDe(ctx.langue);
  return (
    <Cadre langue={ctx.langue} rubrique="communaute">
      <h1 className="titre-page">{t.social.ecrireTitre}</h1>
      <p className="soc-intro">{t.social.communauteTexte}</p>
      <FormulairePost />
    </Cadre>
  );
}
