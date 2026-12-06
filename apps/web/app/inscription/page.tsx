// /inscription : créer un compte ou se connecter, avec GitHub ou Google (ADR 0022, plan validé le 2026-12-06).
// Deux boutons, la phrase sur les données gardées, la case des conditions non cochée, « Continuer sans compte ».
// Un bouton n'est actif que si les clés de son fournisseur sont configurées ; sinon la page dit « bientôt ».
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { textesDe } from '@curation/textes';
import { Cadre } from '../../components/Cadre.tsx';
import { LogoFournisseur, NOM_FOURNISSEUR } from '../../components/LogoFournisseur.tsx';
import { APRES_CONNEXION, FOURNISSEURS } from '../../lib/membres.ts';
import { fournisseursOuverts, membreConnecte } from '../../lib/membres-serveur.ts';
import { contexte, langueDeLaRequete } from '../../lib/serveur.ts';
import { continuerAvec } from './actions.ts';
import '../membres.css';

export async function generateMetadata(): Promise<Metadata> {
  return { title: textesDe(await langueDeLaRequete()).inscription.titre, robots: { index: false } };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ erreur?: string; supprime?: string }> }) {
  if (await membreConnecte()) redirect(APRES_CONNEXION);
  const [ctx, { erreur, supprime }] = await Promise.all([contexte(), searchParams]);
  const t = textesDe(ctx.langue);
  const ouverts = fournisseursOuverts();
  return (
    <Cadre langue={ctx.langue} rubrique="profil">
      <section className="membre-carte" aria-labelledby="inscription-titre">
        <h1 id="inscription-titre">{t.inscription.titre}</h1>
        <p className="membre-intro">{t.inscription.intro}</p>
        {supprime && <p className="membre-avis" role="status">{t.inscription.supprime}</p>}
        {erreur && <p className="membre-avis alerte" role="alert">{t.inscription.erreur}</p>}
        <form action={continuerAvec} className="membre-form">
          {FOURNISSEURS.map((f) => (
            <button key={f} className="membre-fournisseur" type="submit" name="fournisseur" value={f} disabled={!ouverts.includes(f)}>
              <LogoFournisseur fournisseur={f} />
              <span>{t.inscription.continuerAvec(NOM_FOURNISSEUR[f])}</span>
            </button>
          ))}
          {ouverts.length === 0 && <p className="membre-avis" role="status">{t.vitrine.bientot}</p>}
          <label className="membre-case">
            <input type="checkbox" name="conditions" value="oui" />
            <span>{t.inscription.conditions} <a href="/legal/cgu">{t.inscription.conditionsLien}</a></span>
          </label>
          <p className="membre-note">{t.inscription.dejaMembre}</p>
        </form>
        <p className="membre-note">{t.inscription.donnees} <a href="/legal/confidentialite">{t.inscription.confidentialite}</a></p>
        <a className="membre-sans" href="/fil">{t.inscription.sansCompte} <span aria-hidden="true" className="fleche-sens">→</span></a>
      </section>
    </Cadre>
  );
}
