'use server';
// Déconnexion et suppression du compte, depuis la page de profil du membre (ADR 0022).
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { authMembres } from '../../lib/membres-serveur.ts';

export async function seDeconnecter(): Promise<void> {
  await authMembres()?.api.signOut({ headers: await headers() }).catch(() => null);
  redirect('/');
}

/** Suppression immédiate : le membre, ses liens de connexion et ses sessions. La case de confirmation est exigée ici aussi. */
export async function supprimerMonCompte(donnees: FormData): Promise<void> {
  const auth = authMembres();
  if (!auth || donnees.get('confirmer') !== 'oui') redirect('/profil?echec=1');
  const fait = await auth.api.deleteUser({ body: {}, headers: await headers() }).then(() => true, () => false);
  redirect(fait ? '/inscription?supprime=1' : '/profil?echec=1');
}
