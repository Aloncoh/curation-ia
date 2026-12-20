// POST /api/v1/social/abonnements { membre, abonne } : s'abonne à un membre ou se désabonne (demande du 2026-12-21).
import { sAbonner } from '../../../../../../../src/membres/abonnements.ts';
import { corpsJson, maintenant, membreRequis, repondreSocial } from '../../../../../lib/social-api.ts';
import { base } from '../../../../../lib/serveur.ts';

export async function POST(requete: Request): Promise<Response> {
  return repondreSocial(async () => {
    const membre = await membreRequis(requete);
    const c = await corpsJson(requete);
    return sAbonner(base(), membre.id, c.membre, c.abonne !== false, maintenant());
  });
}
