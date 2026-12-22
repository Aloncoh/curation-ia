'use server';
// Déconnexion et suppression du compte, depuis la page de profil du membre (ADR 0022).
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { nomRefuse, proposRefuses } from '../../../../src/membres/propos.ts';
import { ActionRefusee, ecrireBio, effacerActivite } from '../../../../src/membres/social.ts';
import { choisirIdentifiant } from '../../../../src/membres/identite.ts';
import { reglerMessages } from '../../../../src/membres/messages.ts';
import { authMembres, membreDeSession } from '../../lib/membres-serveur.ts';
import { nomAffiche } from '../../lib/social-requete.ts';
import { prive } from '../../lib/messagerie.ts';
import { base } from '../../lib/serveur.ts';

export async function seDeconnecter(): Promise<void> {
  await authMembres()?.api.signOut({ headers: await headers() }).catch(() => null);
  redirect('/');
}

/** Nom affiché, nom d'utilisateur, présentation et réglage des messages (ADR 0026 et 0028). Le nom passe par la bibliothèque de connexion, qui tient la session à jour. */
export async function enregistrerProfil(donnees: FormData): Promise<void> {
  const auth = authMembres();
  const membre = await membreDeSession();
  if (!auth || !membre) redirect('/inscription');
  const nom = nomAffiche(donnees.get('nom'));
  if (!nom) redirect('/profil?profil=echec');
  if (nomRefuse(nom) || proposRefuses(String(donnees.get('bio') ?? ''))) redirect('/profil?profil=propos');
  const maintenant = new Date().toISOString();
  const refus = await choisirIdentifiant(base(), membre.id, donnees.get('identifiant'), maintenant)
    .then(() => ecrireBio(base(), membre.id, donnees.get('bio') ?? '', maintenant))
    .then(() => reglerMessages(base(), membre.id, donnees.get('messages_fermes') === 'oui', maintenant))
    .then(() => null, (e: unknown) => (e instanceof ActionRefusee && (e.code === 'pris' || e.code === 'trop_vite' || e.code === 'propos') ? e.code : 'echec'));
  if (refus) redirect(`/profil?profil=${refus}`);
  if (nom !== membre.nom) {
    const change = await auth.api.updateUser({ body: { name: nom }, headers: await headers() }).then(() => true, () => false);
    if (!change) redirect('/profil?profil=echec');
  }
  redirect('/profil?profil=ok');
}

/** Suppression immédiate : le membre, ses liens de connexion, ses sessions et son activité. La case de confirmation est exigée ici aussi. */
export async function supprimerMonCompte(donnees: FormData): Promise<void> {
  const auth = authMembres();
  const membre = await membreDeSession();
  if (!auth || !membre || donnees.get('confirmer') !== 'oui') redirect('/profil?echec=1');
  // L'activité du membre (« J'aime », enregistrements, commentaires, posts, signalements, blocages) part avec lui.
  await effacerActivite(base(), membre.id, await prive());
  const fait = await auth.api.deleteUser({ body: {}, headers: await headers() }).then(() => true, () => false);
  redirect(fait ? '/inscription?supprime=1' : '/profil?echec=1');
}
