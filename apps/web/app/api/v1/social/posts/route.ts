// /api/v1/social/posts : posts de membres — lire (GET ?avant=&auteur=, ou ?id= pour un seul), publier (POST { genre, titre, texte, lien }), supprimer le sien (DELETE { id }).
import { postDeMembre, postsDeMembres, publierPost, supprimerPost } from '../../../../../../../src/membres/social.ts';
import { corpsJson, lecteur, maintenant, membreRequis, repondreSocial } from '../../../../../lib/social-api.ts';
import { base } from '../../../../../lib/serveur.ts';

export async function GET(requete: Request): Promise<Response> {
  return repondreSocial(async () => {
    const p = new URL(requete.url).searchParams;
    const avant = Number(p.get('avant'));
    const membre = await lecteur();
    // Un seul post (écran d'un post dans l'application, ADR 0027) : liste vide s’il est supprimé ou masqué.
    const id = Number(p.get('id'));
    if (p.has('id')) {
      const post = Number.isInteger(id) && id > 0 ? await postDeMembre(base(), membre?.id ?? null, id) : null;
      return { connecte: membre !== null, posts: post ? [post] : [] };
    }
    const auteur = p.get('auteur');
    return { connecte: membre !== null, posts: await postsDeMembres(base(), membre?.id ?? null, { ...(auteur ? { auteur } : {}), ...(Number.isInteger(avant) && avant > 0 ? { avant } : {}) }) };
  });
}

export async function POST(requete: Request): Promise<Response> {
  return repondreSocial(async () => {
    const membre = await membreRequis(requete);
    const c = await corpsJson(requete);
    return { post: await publierPost(base(), membre.id, { genre: c.genre, titre: c.titre, texte: c.texte, lien: c.lien }, maintenant()) };
  });
}

export async function DELETE(requete: Request): Promise<Response> {
  return repondreSocial(async () => {
    const membre = await membreRequis(requete);
    await supprimerPost(base(), membre.id, (await corpsJson(requete)).id);
    return { fait: true };
  });
}
