// POST /api/v1/social/blocages { membre, bloque } : bloque ou débloque un membre (ses contenus ne sont plus rendus au lecteur).
import { bloquer } from '../../../../../../../src/membres/social.ts';
import { corpsJson, lecteur, maintenant, membreRequis, repondreSocial } from '../../../../../lib/social-api.ts';
import { base } from '../../../../../lib/serveur.ts';

export async function POST(requete: Request): Promise<Response> {
  return repondreSocial(async () => {
    const membre = await membreRequis(requete);
    const c = await corpsJson(requete);
    await bloquer(base(), membre.id, c.membre, c.bloque !== false, maintenant());
    return { fait: true };
  });
}
