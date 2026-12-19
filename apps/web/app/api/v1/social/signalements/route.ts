// POST /api/v1/social/signalements { objet: 'c:<id>' | 'm:<id>', motif } : signale un commentaire ou un post de membre.
import { signaler } from '../../../../../../../src/membres/social.ts';
import { corpsJson, lecteur, maintenant, membreRequis, repondreSocial } from '../../../../../lib/social-api.ts';
import { prive } from '../../../../../lib/messagerie.ts';
import { base } from '../../../../../lib/serveur.ts';

export async function POST(requete: Request): Promise<Response> {
  return repondreSocial(async () => {
    const membre = await membreRequis(requete);
    const c = await corpsJson(requete);
    await signaler(base(), membre.id, { objet: c.objet, motif: c.motif }, maintenant(), await prive());
    return { fait: true };
  });
}
