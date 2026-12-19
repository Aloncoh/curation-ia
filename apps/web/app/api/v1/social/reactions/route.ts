// POST /api/v1/social/reactions { reaction: 'like' | 'save', cible } : pose ou retire la réaction du membre.
import { basculer } from '../../../../../../../src/membres/social.ts';
import { corpsJson, lecteur, maintenant, membreRequis, repondreSocial } from '../../../../../lib/social-api.ts';
import { base, modeDuSite } from '../../../../../lib/serveur.ts';

export async function POST(requete: Request): Promise<Response> {
  return repondreSocial(async () => {
    const membre = await membreRequis(requete);
    const c = await corpsJson(requete);
    return basculer(base(), membre.id, c.reaction, c.cible, maintenant(), modeDuSite() === 'apercu');
  });
}
