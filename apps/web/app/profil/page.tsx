// /profil : le compte du membre connecté (ADR 0022) — ce que le site garde sur lui, la déconnexion et la suppression
// du compte. Sans connexion configurée, la rubrique reste « bientôt » ; sans session, retour à /inscription.
// Les publications, abonnements et commentaires des membres ne sont pas ouverts : la page le dit, sans rien simuler.
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LOCALE_INTL, textesDe } from '@curation/textes';
import { Cadre } from '../../components/Cadre.tsx';
import { LogoFournisseur, NOM_FOURNISSEUR } from '../../components/LogoFournisseur.tsx';
import { PageBientot } from '../../components/PageBientot.tsx';
import { authMembres, membreConnecte } from '../../lib/membres-serveur.ts';
import { contexte, langueDeLaRequete } from '../../lib/serveur.ts';
import { seDeconnecter, supprimerMonCompte } from './actions.ts';
import '../membres.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = textesDe(await langueDeLaRequete());
  return { title: authMembres() ? t.membre.titre : t.commun.profil, robots: { index: false } };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ echec?: string }> }) {
  if (!authMembres()) return <PageBientot rubrique="profil" />;
  const membre = await membreConnecte();
  if (!membre) redirect('/inscription');
  const [ctx, { echec }] = await Promise.all([contexte(), searchParams]);
  const t = textesDe(ctx.langue);
  const jour = new Intl.DateTimeFormat(LOCALE_INTL[ctx.langue], { dateStyle: 'long', timeZone: 'Europe/Paris' });
  return (
    <Cadre langue={ctx.langue} rubrique="profil">
      <section className="membre-carte" aria-labelledby="membre-titre">
        <div className="membre-tete">
          <span className="membre-avatar" aria-hidden="true">
            {membre.image ? <img src={membre.image} alt="" width={64} height={64} referrerPolicy="no-referrer" /> : membre.nom.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <h1 id="membre-titre" dir="auto">{membre.nom}</h1>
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
        <p className="membre-note">{t.membre.aVenir}</p>
        {echec && <p className="membre-avis alerte" role="alert">{t.membre.supprimerEchec}</p>}
        <form action={seDeconnecter}><button className="membre-bouton" type="submit">{t.membre.deconnexion}</button></form>
        <details className="membre-suppression">
          <summary>{t.membre.supprimer}</summary>
          <form action={supprimerMonCompte}>
            <p className="membre-note">{t.membre.supprimerTexte}</p>
            <label className="membre-case"><input type="checkbox" name="confirmer" value="oui" required /> <span>{t.membre.supprimerConfirmer}</span></label>
            <button className="membre-bouton danger" type="submit">{t.membre.supprimer}</button>
          </form>
        </details>
      </section>
    </Cadre>
  );
}
