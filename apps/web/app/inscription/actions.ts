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
import { choisirIdentifiant, identifiantLibre, identifiantValide } from '../../../../src/membres/identite.ts';
import { nomRefuse } from '../../../../src/membres/propos.ts';
import { ActionRefusee } from '../../../../src/membres/social.ts';
import { base } from '../../lib/serveur.ts';
import { nomAffiche } from '../../lib/social-requete.ts';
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

export type EtatInscription = { erreur: string; saisie: { pseudo: string; identifiant: string; email: string; conditions: boolean } } | null;

/**
 * E-mail et mot de passe. `creer` crée le compte, avec pseudo et nom d'utilisateur (case des conditions exigée) ; tout
 * autre mode connecte. Une erreur rend ce qui a été écrit, jamais le mot de passe ; rien ne passe par l'adresse de la page.
 */
export async function avecMotDePasse(mode: string, _avant: EtatInscription, donnees: FormData): Promise<EtatInscription> {
  const lire = (cle: string) => { const v = donnees.get(cle); return typeof v === 'string' ? v.slice(0, 300) : ''; };
  const saisie = { pseudo: lire('pseudo'), identifiant: lire('identifiant'), email: lire('email').trim(), conditions: donnees.get('conditions') === 'oui' };
  const refuser = (erreur: string): EtatInscription => ({ erreur, saisie });
  const auth = authMembres();
  if (!auth || !motDePasseOuvert()) return refuser('echec');
  const motDePasse = String(donnees.get('motdepasse') ?? '');
  if (!saisie.email || !motDePasse) return refuser('identifiants');
  const email = saisie.email;
  const entetes = await headers();

  if (mode !== 'creer') {
    const erreur = await auth.api.signInEmail({ body: { email, password: motDePasse }, headers: entetes }).then(() => null, codeDErreur);
    if (erreur) return refuser(erreur);
    redirect(APRES_CONNEXION);
  }

  const nom = nomAffiche(saisie.pseudo);
  if (!nom) return refuser('pseudo');
  if (nomRefuse(nom)) return refuser('propos');
  let identifiant: string;
  try {
    identifiant = identifiantValide(saisie.identifiant);
  } catch (e) {
    return refuser(e instanceof ActionRefusee && (e.code === 'pris' || e.code === 'propos') ? e.code : 'identifiant');
  }
  if (!saisie.conditions) return refuser('conditions');
  if (!(await identifiantLibre(base(), identifiant))) return refuser('pris');
  // La case vient d'être cochée dans ce même envoi : on le dit à la bibliothèque comme le ferait le cookie posé pour
  // GitHub et Google.
  const avecConditions = new Headers(entetes);
  avecConditions.set('cookie', [entetes.get('cookie'), `${COOKIE_CONDITIONS}=${LEGAL_MIS_A_JOUR}`].filter(Boolean).join('; '));
  let membreId: string;
  try {
    membreId = (await auth.api.signUpEmail({ body: { name: nom, email, password: motDePasse }, headers: avecConditions })).user.id;
  } catch (e) {
    return refuser(codeDErreur(e));
  }
  // Nom pris entre-temps : le compte existe, la page de profil demande d'en choisir un autre.
  const choisi = await choisirIdentifiant(base(), membreId, identifiant, new Date().toISOString()).then(() => true, () => false);
  redirect(choisi ? APRES_CONNEXION : `${APRES_CONNEXION}?profil=pris`);
}
