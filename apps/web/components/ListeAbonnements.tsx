// Liste des abonnés ou des abonnements d'un membre (demande du 2026-12-21), rendue sur le serveur.
import { notFound } from 'next/navigation';
import { textesDe } from '@curation/textes';
import { listeAbonnements } from '../../../src/membres/abonnements.ts';
import { pageDeMembre } from '../../../src/membres/identite.ts';
import { Cadre } from './Cadre.tsx';
import { Avatar } from './Social.tsx';
import { membreDeSession, socialOuvert } from '../lib/membres-serveur.ts';
import { base, contexte } from '../lib/serveur.ts';

export async function ListeAbonnements({ identifiant, sens }: { identifiant: string; sens: 'abonnes' | 'abonnements' }) {
  if (!socialOuvert()) notFound();
  const [ctx, lecteur] = await Promise.all([contexte(), membreDeSession()]);
  const p = await pageDeMembre(base(), lecteur?.id ?? null, identifiant);
  if (!p) notFound();
  const t = textesDe(ctx.langue).social;
  const m = p.membre;
  const liste = await listeAbonnements(base(), m.id, sens, lecteur?.id ?? null);
  return (
    <Cadre langue={ctx.langue} rubrique="communaute">
      <section className="soc-post page-membre" aria-labelledby="liste-titre">
        <p><a href={`/membres/${m.identifiant}`}>{t.retourPage.replace('{nom}', m.nom)}</a></p>
        <h1 id="liste-titre" dir="auto">{(sens === 'abonnes' ? t.abonnesDe : t.abonnementsDe).replace('{nom}', m.nom)}</h1>
        {liste.length === 0 ? <p className="soc-intro">{sens === 'abonnes' ? t.abonnesVide : t.abonnementsVide}</p> : (
          <ul className="soc-liste-membres">
            {liste.map(({ membre }) => (
              <li key={membre.id}>
                {membre.identifiant
                  ? <a href={`/membres/${membre.identifiant}`}><Avatar nom={membre.nom} image={membre.image} taille={40} /> <span dir="auto">{membre.nom}</span> <bdi dir="ltr">@{membre.identifiant}</bdi></a>
                  : <span><Avatar nom={membre.nom} image={membre.image} taille={40} /> <span dir="auto">{membre.nom}</span></span>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </Cadre>
  );
}
