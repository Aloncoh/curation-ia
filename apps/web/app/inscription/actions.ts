'use server';
// Actions du formulaire de la page d'inscription (ADR 0022) : « Continuer avec GitHub / Google », et l'e-mail avec mot
// de passe (demande de l'utilisateur du 2026-12-06).
// Un compte n'est créé que si la case des conditions est cochée (lib/membres.ts). Pour GitHub et Google, un cookie de
// dix minutes le dit au retour du fournisseur ; pour l'e-mail, tout se passe dans le même envoi.
// Le mot de passe est transmis tel quel à la bibliothèque, qui n'en garde qu'une empreinte ; ce fichier ne l'écrit ni
// ne le journalise nulle part.
import { LEGAL_MIS_A_JOUR } from '@curation/textes';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { APRES_CONNEXION, COOKIE_CONDITIONS, DUREE_CONDITIONS_S, EN_CAS_D_ERREUR, estFournisseur } from '../../lib/membres.ts';
import { authMembres, fournisseursOuverts, motDePasseOuvert } from '../../lib/membres-serveur.ts';

/**
 * `fournisseur` et, plus bas, `mode` sont liés à chaque bouton par la page (`action.bind`) : un bouton qui porte une
 * action ne peut pas, en plus, envoyer son propre nom et sa valeur. Ils sont revérifiés ici.
 */
export async function continuerAvec(fournisseur: string, donnees: FormData): Promise<void> {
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

/** Code montré par la page (`?erreur=…`), tiré du code d'erreur de la bibliothèque ; jamais son message brut. */
function codeDErreur(e: unknown): string {
  const corps = typeof e === 'object' && e !== null && 'body' in e ? (e as { body?: { code?: unknown } }).body : undefined;
  const code = typeof corps?.code === 'string' ? corps.code : '';
  if (code.startsWith('USER_ALREADY_EXISTS')) return 'existe';
  if (code === 'PASSWORD_TOO_SHORT' || code === 'PASSWORD_TOO_LONG') return 'motdepasse';
  if (code === 'INVALID_EMAIL') return 'email';
  if (code === 'INVALID_EMAIL_OR_PASSWORD') return 'identifiants';
  return 'echec';
}

/** E-mail et mot de passe : `creer` crée le compte (case des conditions exigée), tout autre mode connecte. */
export async function avecMotDePasse(mode: string, donnees: FormData): Promise<void> {
  const auth = authMembres();
  if (!auth || !motDePasseOuvert()) redirect('/inscription?erreur=echec');
  const email = String(donnees.get('email') ?? '').trim();
  const motDePasse = String(donnees.get('motdepasse') ?? '');
  if (!email || !motDePasse) redirect('/inscription?erreur=identifiants');

  const entetes = await headers();
  let erreur: string | null;
  if (mode === 'creer') {
    if (donnees.get('conditions') !== 'oui') redirect('/inscription?erreur=conditions');
    // La case vient d'être cochée dans ce même envoi : on le dit à la bibliothèque comme le ferait le cookie posé pour
    // GitHub et Google. Le nom affiché part de l'adresse ; il sera modifiable quand les profils ouvriront.
    const avecConditions = new Headers(entetes);
    avecConditions.set('cookie', [entetes.get('cookie'), `${COOKIE_CONDITIONS}=${LEGAL_MIS_A_JOUR}`].filter(Boolean).join('; '));
    erreur = await auth.api
      .signUpEmail({ body: { name: email.split('@')[0] || email, email, password: motDePasse }, headers: avecConditions })
      .then(() => null, codeDErreur);
  } else {
    erreur = await auth.api.signInEmail({ body: { email, password: motDePasse }, headers: entetes }).then(() => null, codeDErreur);
  }
  redirect(erreur ? `/inscription?erreur=${erreur}` : APRES_CONNEXION);
}
