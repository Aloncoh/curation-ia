// /messages : les conversations privées du membre connecté (ADR 0028), et un champ pour écrire à quelqu'un par son nom
// d'utilisateur. Comptes fermés sur ce site : la rubrique reste « bientôt », rien n'est lu.
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { textesDe } from '@curation/textes';
import { MOTIF_IDENTIFIANT, lireIdentifiant, pageDeMembre } from '../../../../src/membres/identite.ts';
import { conversationsDe } from '../../../../src/membres/messages.ts';
import { Cadre, Vide } from '../../components/Cadre.tsx';
import { PageBientot } from '../../components/PageBientot.tsx';
import { Avatar } from '../../components/Social.tsx';
import { dateCourte } from '../../lib/format.ts';
import { membreDeSession, socialOuvert } from '../../lib/membres-serveur.ts';
import { bases, messagerieOuverte } from '../../lib/messagerie.ts';
import { base, contexte, langueDeLaRequete } from '../../lib/serveur.ts';

export async function generateMetadata(): Promise<Metadata> {
  return { title: textesDe(await langueDeLaRequete()).commun.messages, robots: { index: false } };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ a?: string | string[] }> }) {
  if (!socialOuvert() || !messagerieOuverte()) return <PageBientot rubrique="messages" />;
  const [ctx, membre, { a }] = await Promise.all([contexte(), membreDeSession(), searchParams]);
  const t = textesDe(ctx.langue);
  if (!membre) {
    return (
      <Cadre langue={ctx.langue} rubrique="messages">
        <h1 className="titre-page">{t.commun.messages}</h1>
        <Vide titre={t.social.messagesConnexion} />
        <p className="soc-ligne msg-centre"><a className="soc-bouton plein" href="/inscription?mode=connexion">{t.inscription.connecter}</a><a className="soc-bouton" href="/inscription">{t.social.creerCompte}</a></p>
      </Cadre>
    );
  }
  const demande = typeof a === 'string' ? a : '';
  const trouve = demande ? await pageDeMembre(base(), membre.id, demande) : null;
  if (trouve && !trouve.aMoi) redirect(`/messages/${trouve.membre.identifiant}`);
  const [conversations, monNom] = await Promise.all([conversationsDe(await bases(), membre.id), lireIdentifiant(base(), membre.id)]);
  return (
    <Cadre langue={ctx.langue} rubrique="messages">
      <h1 className="titre-page">{t.commun.messages}</h1>
      {monNom ? (
        <form className="soc-form msg-nouveau" action="/messages">
          <label><span>{t.social.destinataire}</span><input type="text" name="a" defaultValue={demande} pattern={MOTIF_IDENTIFIANT} maxLength={21} required dir="ltr" autoCapitalize="none" autoComplete="off" spellCheck={false} /></label>
          <button className="soc-bouton plein" type="submit">{t.social.ouvrir}</button>
        </form>
      ) : <p className="soc-mention"><a href="/profil">{t.social.nomRequis}</a></p>}
      {demande && <p className="soc-erreur" role="alert">{t.social.destinataireIntrouvable}</p>}
      {conversations.length === 0 ? <Vide titre={t.social.messagesVide} texte={t.social.messagesVideTexte} /> : (
        <ul className="msg-liste">
          {conversations.map((c) => {
            const corps = (
              <>
                <Avatar nom={c.avec.nom} image={c.avec.image} taille={44} />
                <span className="msg-resume">
                  <b dir="auto">{c.avec.nom}</b>
                  <span dir="auto">{c.deMoi && `${t.social.vous} : `}{c.extrait || '…'}</span>
                </span>
                <span className="msg-cote"><time dateTime={c.le}>{dateCourte(c.le, ctx.langue)}</time>{c.etat !== 'ouverte' && <small>{t.social.demande}</small>}{c.nonLus > 0 && <span className="pastille">{c.nonLus}</span>}</span>
              </>
            );
            return <li key={c.id}>{c.avec.identifiant ? <a href={`/messages/${c.avec.identifiant}`}>{corps}</a> : <div>{corps}</div>}</li>;
          })}
        </ul>
      )}
      <p className="soc-note">{t.social.messagesPrives}</p>
    </Cadre>
  );
}
