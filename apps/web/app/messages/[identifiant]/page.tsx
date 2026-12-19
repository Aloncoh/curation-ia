// /messages/<nom d'utilisateur> : la conversation avec ce membre (ADR 0028). Sans session, retour à la connexion.
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { textesDe } from '@curation/textes';
import { filAvec } from '../../../../../src/membres/messages.ts';
import { ActionRefusee } from '../../../../../src/membres/social.ts';
import { Cadre } from '../../../components/Cadre.tsx';
import { Fil } from '../../../components/Messages.tsx';
import { Avatar } from '../../../components/Social.tsx';
import { membreDeSession, socialOuvert } from '../../../lib/membres-serveur.ts';
import { bases, messagerieOuverte } from '../../../lib/messagerie.ts';
import { contexte, langueDeLaRequete } from '../../../lib/serveur.ts';

export async function generateMetadata(): Promise<Metadata> {
  return { title: textesDe(await langueDeLaRequete()).commun.messages, robots: { index: false } };
}

export default async function Page({ params }: { params: Promise<{ identifiant: string }> }) {
  if (!socialOuvert() || !messagerieOuverte()) notFound();
  const membre = await membreDeSession();
  if (!membre) redirect('/inscription?mode=connexion');
  const { identifiant } = await params;
  const [ctx, fil] = await Promise.all([contexte(), bases().then((b) => filAvec(b, membre.id, identifiant)).catch((e: unknown) => { if (e instanceof ActionRefusee) return null; throw e; })]);
  if (!fil?.avec.identifiant) notFound();
  const t = textesDe(ctx.langue);
  return (
    <Cadre langue={ctx.langue} rubrique="messages">
      <p className="soc-intro"><a href="/messages"><span aria-hidden="true" className="fleche-sens">←</span> {t.commun.messages}</a></p>
      <header className="msg-tete">
        <Avatar nom={fil.avec.nom} image={fil.avec.image} taille={44} />
        <h1><a href={`/membres/${fil.avec.identifiant}`} dir="auto">{fil.avec.nom}</a> <small><bdi dir="ltr">@{fil.avec.identifiant}</bdi></small></h1>
      </header>
      <Fil initial={fil} identifiant={fil.avec.identifiant} />
      <p className="soc-note">{t.social.messagesPrives}</p>
    </Cadre>
  );
}
