// /communaute/<id> : un post de membre et ses commentaires (ADR 0026).
import type { Metadata } from 'next';
import { textesDe } from '@curation/textes';
import { notFound } from 'next/navigation';
import { postDeMembre } from '../../../../../src/membres/social.ts';
import { Cadre } from '../../../components/Cadre.tsx';
import { PostMembre } from '../../../components/PostMembre.tsx';
import { membreDeSession, socialOuvert } from '../../../lib/membres-serveur.ts';
import { base, contexte, langueDeLaRequete } from '../../../lib/serveur.ts';

export async function generateMetadata(): Promise<Metadata> {
  return { title: textesDe(await langueDeLaRequete()).social.communaute, robots: { index: false } };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  if (!socialOuvert()) notFound();
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) notFound();
  const [ctx, membre] = await Promise.all([contexte(), membreDeSession()]);
  const post = await postDeMembre(base(), membre?.id ?? null, Number(id));
  if (!post) notFound();
  const t = textesDe(ctx.langue);
  return (
    <Cadre langue={ctx.langue} rubrique="communaute">
      <p className="soc-intro"><a href="/communaute">← {t.social.communaute}</a></p>
      <PostMembre post={post} t={t} langue={ctx.langue} complet />
    </Cadre>
  );
}
