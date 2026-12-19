// GET /api/v1/social/etats?cibles=p:12,m:3 : compteurs réels et état du lecteur pour 50 cibles au plus (ADR 0026).
import { etats } from '../../../../../../../src/membres/social.ts';
import { corpsJson, lecteur, maintenant, membreRequis, repondreSocial } from '../../../../../lib/social-api.ts';
import { base } from '../../../../../lib/serveur.ts';

export async function GET(requete: Request): Promise<Response> {
  return repondreSocial(async () => {
    const cibles = (new URL(requete.url).searchParams.get('cibles') ?? '').split(',').filter(Boolean);
    const membre = await lecteur();
    return { connecte: membre !== null, etats: await etats(base(), membre?.id ?? null, cibles) };
  });
}
