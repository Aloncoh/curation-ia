// GET  /api/v1/social/notifications : ce que d'autres membres ont fait sur les contenus du lecteur, et les décisions de
//      modération qui le concernent ; liste vide sans session.
// POST /api/v1/social/notifications : note que le membre les a ouvertes (elles deviennent lues).
import { marquerNotificationsVues, notificationsDe } from '../../../../../../../src/membres/compte.ts';
import { lecteur, maintenant, membreRequis, repondreSocial } from '../../../../../lib/social-api.ts';
import { prive } from '../../../../../lib/messagerie.ts';
import { base } from '../../../../../lib/serveur.ts';

export async function GET(): Promise<Response> {
  return repondreSocial(async () => {
    const membre = await lecteur();
    return membre ? { connecte: true, ...(await notificationsDe(base(), membre.id, undefined, await prive())) } : { connecte: false, nonLues: 0, notifications: [] };
  });
}

export async function POST(requete: Request): Promise<Response> {
  return repondreSocial(async () => {
    const membre = await membreRequis(requete);
    await marquerNotificationsVues(base(), membre.id, maintenant());
    return { fait: true };
  });
}
