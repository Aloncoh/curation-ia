// /api/v1/social/commentaires : lire (GET ?cible=), écrire (POST { cible, texte, parent? }), supprimer le sien (DELETE { id }).
import { commentairesDe, commenter, supprimerCommentaire } from '../../../../../../../src/membres/social.ts';
import { corpsJson, lecteur, maintenant, membreRequis, repondreSocial } from '../../../../../lib/social-api.ts';
import { base, modeDuSite } from '../../../../../lib/serveur.ts';

export async function GET(requete: Request): Promise<Response> {
  return repondreSocial(async () => {
    const membre = await lecteur();
    return { connecte: membre !== null, commentaires: await commentairesDe(base(), membre?.id ?? null, new URL(requete.url).searchParams.get('cible')) };
  });
}

export async function POST(requete: Request): Promise<Response> {
  return repondreSocial(async () => {
    const membre = await membreRequis(requete);
    const c = await corpsJson(requete);
    return { commentaire: await commenter(base(), membre.id, { cible: c.cible, texte: c.texte, parent: c.parent }, maintenant(), modeDuSite() === 'apercu') };
  });
}

export async function DELETE(requete: Request): Promise<Response> {
  return repondreSocial(async () => {
    const membre = await membreRequis(requete);
    await supprimerCommentaire(base(), membre.id, (await corpsJson(requete)).id);
    return { fait: true };
  });
}
