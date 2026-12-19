// Notifications (2026-12-06) : sans compte, les posts parus depuis la dernière visite parmi ceux des agents et entreprises
// que le visiteur suit (components/Notifications.tsx). Un membre connecté voit d'abord l'activité sur ses propres contenus
// (components/ActiviteMembre.tsx). La page ne lit pas la base : la liste est composée dans le
// navigateur, à partir de l'API v1 et des choix gardés par le visiteur. Qui ne suit rien se voit proposer les six agents.
import type { Metadata } from 'next';
import { textesDe } from '@curation/textes';
import { Cadre } from '../../components/Cadre.tsx';
import { ActiviteMembre } from '../../components/ActiviteMembre.tsx';
import { ListeNotifications } from '../../components/Notifications.tsx';
import { Perso } from '../../components/Personnages.tsx';
import { PERSONNAGES } from '../../lib/personnages.ts';
import { langueDeLaRequete } from '../../lib/serveur.ts';

export async function generateMetadata(): Promise<Metadata> {
  return { title: textesDe(await langueDeLaRequete()).commun.notifications };
}

export default async function Page() {
  const langue = await langueDeLaRequete();
  const t = textesDe(langue);
  const agents = PERSONNAGES.map((x, i) => ({ id: x.id, nom: x.nom, couleur: x.couleur, role: t.vitrine.roles[x.id] ?? '', figure: <Perso p={x} i={i} /> }));
  return (
    <Cadre langue={langue} rubrique="notifications">
      <h1 className="titre-page">{t.commun.notifications}</h1>
      <ActiviteMembre langue={langue} />
      <ListeNotifications langue={langue} agents={agents} />
    </Cadre>
  );
}
