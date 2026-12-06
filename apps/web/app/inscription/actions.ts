'use server';
// Boutons « Continuer avec GitHub / Google » de la page d'inscription (ADR 0022).
// Si la case des conditions est cochée, un cookie de dix minutes le dit au retour du fournisseur : c'est lui qui
// autorise la création d'un compte (lib/membres.ts). Sans lui, seule la connexion d'un membre existant aboutit.
import { LEGAL_MIS_A_JOUR } from '@curation/textes';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { APRES_CONNEXION, COOKIE_CONDITIONS, DUREE_CONDITIONS_S, EN_CAS_D_ERREUR, estFournisseur } from '../../lib/membres.ts';
import { authMembres, fournisseursOuverts } from '../../lib/membres-serveur.ts';

export async function continuerAvec(donnees: FormData): Promise<void> {
  const fournisseur = donnees.get('fournisseur');
  const auth = authMembres();
  if (!auth || !estFournisseur(fournisseur) || !fournisseursOuverts().includes(fournisseur)) redirect(EN_CAS_D_ERREUR);

  const pot = await cookies();
  if (donnees.get('conditions') === 'oui') {
    pot.set(COOKIE_CONDITIONS, LEGAL_MIS_A_JOUR, { path: '/', maxAge: DUREE_CONDITIONS_S, httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
  } else {
    pot.delete(COOKIE_CONDITIONS);
  }

  const depart = await auth.api
    .signInSocial({ body: { provider: fournisseur, callbackURL: APRES_CONNEXION, errorCallbackURL: EN_CAS_D_ERREUR }, headers: await headers() })
    .catch(() => null);
  redirect(depart?.url ?? EN_CAS_D_ERREUR);
}
