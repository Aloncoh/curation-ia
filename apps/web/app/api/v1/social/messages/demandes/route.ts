// POST /api/v1/social/messages/demandes { conversation, decision: 'accepter' | 'refuser' } : réponse à une demande reçue.
import { repondreDemande } from '../../../../../../../../src/membres/messages.ts';
import { corpsJson, membreRequis, repondreSocial } from '../../../../../../lib/social-api.ts';
import { bases } from '../../../../../../lib/messagerie.ts';

export async function POST(requete: Request): Promise<Response> {
  return repondreSocial(async () => {
    const membre = await membreRequis(requete);
    const c = await corpsJson(requete);
    await repondreDemande(await bases(), membre.id, { conversation: c.conversation, decision: c.decision });
    return { fait: true };
  });
}
