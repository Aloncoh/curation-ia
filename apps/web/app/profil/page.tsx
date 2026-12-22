// /profil : le compte du membre connecté (ADR 0022) — ce que le site garde sur lui, la déconnexion et la suppression
// du compte. Sans connexion configurée, la rubrique reste « bientôt » ; sans session, retour à /inscription.
// Depuis le 2026-12-22, façon Instagram et X : en-tête avec compteurs, puis les rubriques Posts, J'aime et Enregistrés
// (`?onglet=`). Le formulaire, les données et la suppression du compte sont derrière « Modifier le profil » (`?modifier=1`).
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LOCALE_INTL, textesDe } from '@curation/textes';
import { Cadre } from '../../components/Cadre.tsx';
import { LogoFournisseur, NOM_FOURNISSEUR } from '../../components/LogoFournisseur.tsx';
import { PageBientot } from '../../components/PageBientot.tsx';
import { compteursAbonnements } from '../../../../src/membres/abonnements.ts';
import { lireBio, nombrePostsDe, postsDeMembres, LIMITES } from '../../../../src/membres/social.ts';
import { MOTIF_IDENTIFIANT, attribuerIdentifiant, lireIdentifiant, membresBloques } from '../../../../src/membres/identite.ts';
import { messagesFermes } from '../../../../src/membres/messages.ts';
import { EnteteProfil, ListeGardes } from '../../components/EnteteProfil.tsx';
import { PostMembre } from '../../components/PostMembre.tsx';
import { BoutonBloquer, BoutonPartager } from '../../components/BoutonsMembre.tsx';
import { gardesDe } from '../../lib/social-profil.ts';
import { authMembres, membreConnecte } from '../../lib/membres-serveur.ts';
import { base, contexte, langueDeLaRequete } from '../../lib/serveur.ts';
import { enregistrerProfil, seDeconnecter, supprimerMonCompte } from './actions.ts';
import '../membres.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = textesDe(await langueDeLaRequete());
  return { title: authMembres() ? t.membre.titre : t.commun.profil, robots: { index: false } };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ echec?: string; profil?: string; modifier?: string; onglet?: string }> }) {
  if (!authMembres()) return <PageBientot rubrique="profil" />;
  const membre = await membreConnecte();
  if (!membre) redirect('/inscription');
  const [ctx, { echec, profil, modifier, onglet: demande }] = await Promise.all([contexte(), searchParams]);
  const t = textesDe(ctx.langue);
  const identifiant = await lireIdentifiant(base(), membre.id) ?? await attribuerIdentifiant(base(), membre.id, membre.nom);
  if (!modifier && !profil && !echec) {
    const onglet = demande === 'jaime' || demande === 'enregistres' ? demande : 'posts';
    const [bio, compteurs, nbPosts, posts, gardes] = await Promise.all([
      lireBio(base(), membre.id),
      compteursAbonnements(base(), membre.id, membre.id),
      nombrePostsDe(base(), membre.id),
      onglet === 'posts' ? postsDeMembres(base(), membre.id, { auteur: membre.id, limite: 30 }) : Promise.resolve([]),
      onglet === 'posts' ? Promise.resolve([]) : gardesDe(ctx, membre.id, 50, onglet === 'jaime' ? 'aimes' : 'enregistres'),
    ]);
    const lien = (o: typeof onglet, libelle: string) => <a href={o === 'posts' ? '/profil' : `/profil?onglet=${o}`} aria-current={o === onglet ? 'page' : undefined}>{libelle}</a>;
    return (
      <Cadre langue={ctx.langue} rubrique="profil">
        <EnteteProfil membre={{ nom: membre.nom, image: membre.image, identifiant }} bio={bio} posts={nbPosts} abonnes={compteurs.abonnes} abonnements={compteurs.abonnements} t={t}>
          <a className="soc-bouton" href="/profil?modifier=1">{t.social.modifierProfil}</a>
          {identifiant && <BoutonPartager chemin={`/membres/${identifiant}`} />}
          <a className="soc-bouton plein" href="/communaute/ecrire">{t.social.ecrire}</a>
        </EnteteProfil>
        <nav className="profil-onglets" aria-label={t.membre.titre}>
          {lien('posts', t.social.ongletPosts)}
          {lien('jaime', t.social.ongletJaime)}
          {lien('enregistres', t.social.ongletEnregistres)}
        </nav>
        {onglet !== 'posts'
          ? <ListeGardes gardes={gardes} vide={onglet === 'jaime' ? t.social.jaimeVide : t.social.enregistresVide} t={t} />
          : posts.length === 0 ? <p className="soc-intro">{t.social.mesPostsVide}</p> : <ul className="soc-posts">{posts.map((x) => <li key={x.id}><PostMembre post={x} t={t} langue={ctx.langue} /></li>)}</ul>}
      </Cadre>
    );
  }
  const [fermes, bloques, bio] = await Promise.all([messagesFermes(base(), membre.id), membresBloques(base(), membre.id), lireBio(base(), membre.id)]);
  const jour = new Intl.DateTimeFormat(LOCALE_INTL[ctx.langue], { dateStyle: 'long', timeZone: 'Europe/Paris' });
  const refus = profil === 'pris' ? t.social.erreurPris : profil === 'trop_vite' ? t.social.erreurAttendre : profil === 'propos' ? t.social.erreurPropos : profil === 'echec' ? t.social.profilEchec : null;
  return (
    <Cadre langue={ctx.langue} rubrique="profil">
      <p className="soc-mention"><a href="/profil">{t.social.retourProfil}</a></p>
      <section className="membre-carte" aria-labelledby="membre-titre">
        <div className="membre-tete">
          <span className="membre-avatar" aria-hidden="true">
            {membre.image ? <img src={membre.image} alt="" width={64} height={64} referrerPolicy="no-referrer" /> : membre.nom.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <h1 id="membre-titre" dir="auto">{membre.nom}</h1>
            {identifiant && <p><a href={`/membres/${identifiant}`} aria-label={t.social.voirMaPage}><bdi dir="ltr">@{identifiant}</bdi></a></p>}
            <p dir="ltr">{membre.email}</p>
          </div>
        </div>
        <ul className="membre-faits">
          {membre.fournisseurs.map((f) => (
            <li key={f} className="membre-lien"><LogoFournisseur fournisseur={f} /> {t.membre.connecteAvec(NOM_FOURNISSEUR[f])}</li>
          ))}
          <li>{t.membre.depuis(jour.format(membre.depuis))}</li>
          {membre.conditionsLe && <li>{t.membre.conditionsAcceptees(jour.format(membre.conditionsLe))}</li>}
        </ul>
        {!identifiant && <p className="membre-avis" role="status"><b>{t.social.choisirNom}</b><br />{t.social.choisirNomTexte}</p>}
        <form action={enregistrerProfil} className="soc-form">
          <label><span>{t.social.profilNom}</span><input type="text" name="nom" defaultValue={membre.nom} minLength={2} maxLength={50} required dir="auto" autoComplete="nickname" /></label>
          <label><span>{t.inscription.identifiant}</span><input type="text" name="identifiant" defaultValue={identifiant ?? ''} pattern={MOTIF_IDENTIFIANT} maxLength={21} required dir="ltr" autoComplete="username" autoCapitalize="none" spellCheck={false} aria-describedby="identifiant-aide" /><small id="identifiant-aide">{t.inscription.identifiantAide}</small></label>
          <label><span>{t.social.profilBio}</span><textarea name="bio" defaultValue={bio} maxLength={LIMITES.bio} rows={3} dir="auto" aria-describedby="bio-aide" /><small id="bio-aide">{t.social.profilBioAide}</small></label>
          <label className="soc-case"><input type="checkbox" name="messages_fermes" value="oui" defaultChecked={fermes} /> <span>{t.social.reglageMessages}<br /><small>{t.social.reglageMessagesAide}</small></span></label>
          {profil === 'ok' && <p className="membre-avis" role="status">{t.social.profilEnregistre}</p>}
          {refus && <p className="membre-avis alerte" role="alert">{refus}</p>}
          <button className="membre-bouton" type="submit">{t.social.profilEnregistrer}</button>
        </form>
        {echec && <p className="membre-avis alerte" role="alert">{t.membre.supprimerEchec}</p>}
        <form action={seDeconnecter}><button className="membre-bouton" type="submit">{t.membre.deconnexion}</button></form>
        <p className="membre-note"><a href="/api/v1/social/export" download>{t.social.exporter}</a><br />{t.social.exporterTexte}</p>
        <details className="membre-suppression">
          <summary>{t.membre.supprimer}</summary>
          <form action={supprimerMonCompte}>
            <p className="membre-note">{t.membre.supprimerTexte}</p>
            <label className="membre-case"><input type="checkbox" name="confirmer" value="oui" required /> <span>{t.membre.supprimerConfirmer}</span></label>
            <button className="membre-bouton danger" type="submit">{t.membre.supprimer}</button>
          </form>
        </details>
      </section>
      {bloques.length > 0 && (
        <section className="soc-section" aria-labelledby="mes-blocages">
          <h2 id="mes-blocages">{t.social.membresBloques}</h2>
          <ul>{bloques.map((b) => <li key={b.id} className="soc-ligne"><span dir="auto">{b.nom}</span><BoutonBloquer id={b.id} bloque /></li>)}</ul>
        </section>
      )}
    </Cadre>
  );
}
