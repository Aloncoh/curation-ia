// Connexion des membres, branchée au site (ADR 0022) : la base du site, les variables d'environnement, les cookies de
// Next.js. Les règles sont dans membres.ts.
// Tant que la connexion n'est pas configurée (pas de clés), `authMembres()` rend `null` : les pages montrent
// « bientôt » et aucune table des membres n'est lue.
import { LEGAL_MIS_A_JOUR } from '@curation/textes';
import { nextCookies } from 'better-auth/next-js';
import { cookies, headers } from 'next/headers';
import { FOURNISSEURS, configurationMembres, creerAuth, estFournisseur, type AuthMembres, type Fournisseur } from './membres.ts';
import { base } from './serveur.ts';

let auth: AuthMembres | null | undefined;

export function authMembres(): AuthMembres | null {
  if (auth === undefined) {
    const config = configurationMembres(process.env);
    auth = config ? creerAuth(base(), config, LEGAL_MIS_A_JOUR, [nextCookies()]) : null;
  }
  return auth;
}

/** Fournisseurs dont les clés sont présentes : leurs boutons sont actifs sur la page d'inscription. */
export function fournisseursOuverts(): Fournisseur[] {
  const config = configurationMembres(process.env);
  return config ? FOURNISSEURS.filter((f) => config.fournisseurs[f]) : [];
}

/** Vrai si l'inscription par e-mail et mot de passe est ouverte (`CURATION_MEMBRES_EMAIL=oui`). */
export function motDePasseOuvert(): boolean {
  return configurationMembres(process.env)?.motDePasse ?? false;
}

export interface Membre {
  id: string;
  nom: string;
  email: string;
  image: string | null;
  depuis: Date;
  conditionsLe: Date | null;
  fournisseurs: Fournisseur[];
}

/**
 * La session du visiteur, ou `null`. Sans cookie de session, la base n'est pas interrogée ; avec lui, la session est
 * relue dans son cookie signé pendant cinq minutes (lib/membres.ts) avant de revenir à la base.
 */
async function sessionLue() {
  const a = authMembres();
  if (!a) return null;
  if (!(await cookies()).getAll().some((c) => c.name.endsWith('curation.session_token'))) return null;
  const entetes = await headers();
  const lue = await a.api.getSession({ headers: entetes }).catch(() => null);
  return lue ? { a, entetes, user: lue.user } : null;
}

/** Vrai quand les comptes sont ouverts sur ce site : l'activité des membres (ADR 0026) n'est lue que dans ce cas. */
export const socialOuvert = (): boolean => authMembres() !== null;

export interface MembreDeSession { id: string; nom: string; image: string | null; email: string; emailVerifie: boolean }

/** Le membre de la session, pour les actions (« J'aime », commentaire, post) ; `null` sans session. */
export async function membreDeSession(): Promise<MembreDeSession | null> {
  const s = await sessionLue();
  return s ? { id: s.user.id, nom: s.user.name, image: s.user.image ?? null, email: s.user.email, emailVerifie: s.user.emailVerified === true } : null;
}

/** Ce que le cadre du réseau montre d'un membre connecté : son nom et son avatar ; `id` sert à compter ses messages non lus. */
export async function membreDuCadre(): Promise<{ id: string; nom: string; image: string | null } | null> {
  const s = await sessionLue();
  return s ? { id: s.user.id, nom: s.user.name, image: s.user.image ?? null } : null;
}

/** Le membre connecté avec ses liens de connexion, pour sa page de profil ; `null` sans session. */
export async function membreConnecte(): Promise<Membre | null> {
  const s = await sessionLue();
  if (!s) return null;
  const { a, entetes, user } = s;
  const liens = await a.api.listUserAccounts({ headers: entetes }).catch(() => []);
  return {
    id: user.id,
    nom: user.name,
    email: user.email,
    image: user.image ?? null,
    depuis: new Date(user.createdAt),
    conditionsLe: user.termsAcceptedAt ? new Date(user.termsAcceptedAt) : null,
    fournisseurs: liens.map((l) => l.providerId).filter(estFournisseur),
  };
}
