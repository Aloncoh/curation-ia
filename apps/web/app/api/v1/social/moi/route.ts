// /api/v1/social/moi : le compte du membre connecté, pour l'application mobile (ADR 0027) — ce que montre /profil.
//  - GET : `{ connecte, membre, inscription }` ; `inscription` dit quelles méthodes de connexion sont ouvertes ;
//  - POST { nom, bio, identifiant?, messagesFermes? } : nom affiché, présentation, nom d'utilisateur, réglage des messages ;
//  - DELETE { confirmer: 'oui' } : suppression immédiate du compte et de toute son activité, comme sur /profil.
import { headers } from 'next/headers';
import { nomRefuse } from '../../../../../../../src/membres/propos.ts';
import { ActionRefusee, ecrireBio, effacerActivite, lireBio, refuserPropos } from '../../../../../../../src/membres/social.ts';
import { choisirIdentifiant, lireIdentifiant } from '../../../../../../../src/membres/identite.ts';
import { messagesFermes, reglerMessages } from '../../../../../../../src/membres/messages.ts';
import { authMembres, fournisseursOuverts, membreConnecte, motDePasseOuvert } from '../../../../../lib/membres-serveur.ts';
import { corpsJson, maintenant, membreRequis, repondreSocial } from '../../../../../lib/social-api.ts';
import { nomAffiche } from '../../../../../lib/social-requete.ts';
import { prive } from '../../../../../lib/messagerie.ts';
import { base } from '../../../../../lib/serveur.ts';

export async function GET(): Promise<Response> {
  return repondreSocial(async () => {
    const inscription = { motDePasse: motDePasseOuvert(), fournisseurs: fournisseursOuverts() };
    const m = await membreConnecte();
    if (!m) return { connecte: false, membre: null, inscription };
    return {
      connecte: true,
      membre: { id: m.id, nom: m.nom, email: m.email, image: m.image, depuis: m.depuis.toISOString(), bio: await lireBio(base(), m.id), identifiant: await lireIdentifiant(base(), m.id), messagesFermes: await messagesFermes(base(), m.id), fournisseurs: m.fournisseurs },
      inscription,
    };
  });
}

export async function POST(requete: Request): Promise<Response> {
  return repondreSocial(async () => {
    const membre = await membreRequis(requete);
    const c = await corpsJson(requete);
    const nom = nomAffiche(c.nom);
    if (!nom) throw new ActionRefusee('invalide', 'Nom invalide.');
    // Contrôlés ensemble avant la première écriture : un refus ne laisse pas un profil à moitié enregistré.
    if (nomRefuse(nom)) throw new ActionRefusee('propos', 'Ce nom contient une injure ou un propos haineux.');
    refuserPropos(String(c.bio ?? ''));
    const identifiant = c.identifiant === undefined ? await lireIdentifiant(base(), membre.id) : await choisirIdentifiant(base(), membre.id, c.identifiant, maintenant());
    if (typeof c.messagesFermes === 'boolean') await reglerMessages(base(), membre.id, c.messagesFermes, maintenant());
    const bio = await ecrireBio(base(), membre.id, c.bio ?? '', maintenant());
    // Le nom passe par la bibliothèque de connexion, qui tient la session à jour.
    if (nom !== membre.nom) await authMembres()!.api.updateUser({ body: { name: nom }, headers: await headers() });
    return { nom, bio, identifiant };
  });
}

export async function DELETE(requete: Request): Promise<Response> {
  return repondreSocial(async () => {
    const membre = await membreRequis(requete);
    if ((await corpsJson(requete)).confirmer !== 'oui') throw new ActionRefusee('invalide', 'Confirmation requise.');
    // L'activité du membre (« J'aime », enregistrements, commentaires, posts, signalements, blocages) part avec lui.
    await effacerActivite(base(), membre.id, await prive());
    await authMembres()!.api.deleteUser({ body: {}, headers: await headers() });
    return { fait: true };
  });
}
