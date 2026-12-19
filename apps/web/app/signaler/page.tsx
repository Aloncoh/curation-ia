// /signaler?objet=c:<id>|m:<id> : signaler un commentaire ou un post de membre sans avoir de compte (ADR 0026,
// révision). Le contenu visé est montré avant l'envoi. Comptes fermés : page introuvable, aucune table de membre lue.
import type { Metadata } from 'next';
import { textesDe } from '@curation/textes';
import { notFound } from 'next/navigation';
import { contenuSignalable } from '../../../../src/membres/social.ts';
import { Cadre, Vide } from '../../components/Cadre.tsx';
import { FormulaireSignalement } from '../../components/FormulaireSignalement.tsx';
import { socialOuvert } from '../../lib/membres-serveur.ts';
import { base, langueDeLaRequete } from '../../lib/serveur.ts';

export async function generateMetadata(): Promise<Metadata> {
  return { title: textesDe(await langueDeLaRequete()).social.signalerTitre, robots: { index: false } };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ objet?: string | string[] }> }) {
  if (!socialOuvert()) notFound();
  const [langue, { objet }] = await Promise.all([langueDeLaRequete(), searchParams]);
  const l = textesDe(langue).social;
  const contenu = await contenuSignalable(base(), objet);
  return (
    <Cadre langue={langue} rubrique={null}>
      <h1 className="titre-page">{l.signalerTitre}</h1>
      {!contenu ? <Vide titre={l.signalerIntrouvable} /> : (
        <>
          <p className="soc-intro">{l.signalerIntro}</p>
          <div className="soc-signalement">
            <p>{l.signalerContenu} · <span dir="auto">{l.auteur.replace('{nom}', contenu.auteur)}</span></p>
            <blockquote dir="auto">{contenu.texte}</blockquote>
          </div>
          <FormulaireSignalement objet={contenu.objet} l={l} />
        </>
      )}
    </Cadre>
  );
}
