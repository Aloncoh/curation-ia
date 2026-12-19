// /api/v1/social/messages : messages privés du membre connecté (ADR 0028). Rien n'est rendu sans session.
//  - GET : ses conversations ; GET ?avec=<nom d'utilisateur> : le fil avec ce membre, dont les messages deviennent lus ;
//  - POST { a, texte } : envoie un message ; DELETE { id } : supprime un de ses messages.
import { conversationsDe, envoyerMessage, filAvec, supprimerMessage } from '../../../../../../../src/membres/messages.ts';
import { ActionRefusee } from '../../../../../../../src/membres/social.ts';
import { corpsJson, lecteur, maintenant, membreRequis, repondreSocial } from '../../../../../lib/social-api.ts';
import { bases } from '../../../../../lib/messagerie.ts';

export async function GET(requete: Request): Promise<Response> {
  return repondreSocial(async () => {
    const membre = await lecteur();
    const avec = new URL(requete.url).searchParams.get('avec');
    if (avec !== null) {
      if (!membre) throw new ActionRefusee('introuvable', 'Conversation introuvable.');
      return filAvec(await bases(), membre.id, avec);
    }
    if (!membre) return { connecte: false, nonLus: 0, conversations: [] };
    const conversations = await conversationsDe(await bases(), membre.id);
    return { connecte: true, nonLus: conversations.filter((c) => c.nonLus > 0).length, conversations };
  });
}

export async function POST(requete: Request): Promise<Response> {
  return repondreSocial(async () => {
    const membre = await membreRequis(requete);
    const c = await corpsJson(requete);
    return { message: await envoyerMessage(await bases(), membre.id, { a: c.a, texte: c.texte }, maintenant()) };
  });
}

export async function DELETE(requete: Request): Promise<Response> {
  return repondreSocial(async () => {
    const membre = await membreRequis(requete);
    await supprimerMessage(await bases(), membre.id, (await corpsJson(requete)).id);
    return { fait: true };
  });
}
