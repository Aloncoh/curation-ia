// Connexion des membres par GitHub et Google (ADR 0022, méthode choisie par l'utilisateur le 2026-12-06).
// Bibliothèque : Better Auth 1.7.29 (MIT), sur les tables de src/membres/schema.ts. Ce fichier ne dépend pas de
// Next.js : il se teste sur une base temporaire (tests/membres.test.ts). Le branchement au site est dans
// membres-serveur.ts.
// Règles tenues ici :
//  - sans secret, sans adresse du site ou sans aucun fournisseur configuré, la connexion n'existe pas : aucune table
//    des membres n'est lue (la base en ligne ne les a pas tant que la migration n'a pas été acceptée) ;
//  - un compte n'est créé que si la case des conditions a été cochée juste avant (cookie posé par la page
//    d'inscription) ; l'instant et la version acceptée sont enregistrés ;
//  - données gardées : nom, e-mail, avatar, identifiant chez le fournisseur. Les jetons du fournisseur, l'adresse IP
//    et le navigateur ne sont jamais écrits en base ;
//  - aucune télémétrie.
import type { Client } from '@libsql/client';
import { betterAuth, type BetterAuthPlugin } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { drizzle } from 'drizzle-orm/libsql';
import * as tables from '../../../src/membres/schema.ts';

export const FOURNISSEURS = ['github', 'google'] as const;
export type Fournisseur = (typeof FOURNISSEURS)[number];
export const estFournisseur = (x: unknown): x is Fournisseur => typeof x === 'string' && (FOURNISSEURS as readonly string[]).includes(x);

/** Cookie posé quand la case des conditions est cochée ; sa valeur est la version des pages légales acceptée. */
export const COOKIE_CONDITIONS = 'curation_conditions';
/** Durée de ce cookie : le temps d'aller chez le fournisseur et d'en revenir. */
export const DUREE_CONDITIONS_S = 10 * 60;
export const APRES_CONNEXION = '/profil';
export const EN_CAS_D_ERREUR = '/inscription?erreur=1';
const LONGUEUR_MIN_SECRET = 32;

export interface ConfigurationMembres {
  secret: string;
  /** Origine du site (`https://…`), d'où partent et où reviennent les connexions. */
  url: string;
  fournisseurs: Partial<Record<Fournisseur, { clientId: string; clientSecret: string }>>;
}

const VARIABLES: Record<Fournisseur, [identifiant: string, secret: string]> = {
  github: ['CURATION_GITHUB_ID', 'CURATION_GITHUB_SECRET'],
  google: ['CURATION_GOOGLE_ID', 'CURATION_GOOGLE_SECRET'],
};

/** Origine acceptée : https, ou http seulement sur la machine locale. */
function origineDuSite(valeur: string): string | null {
  try {
    const u = new URL(valeur);
    const local = u.hostname === 'localhost' || u.hostname === '127.0.0.1';
    return u.protocol === 'https:' || (u.protocol === 'http:' && local) ? u.origin : null;
  } catch {
    return null;
  }
}

/** Configuration lue dans l'environnement ; `null` si la connexion ne peut pas fonctionner (voir l'en-tête). */
export function configurationMembres(env: Record<string, string | undefined>): ConfigurationMembres | null {
  const lire = (nom: string) => env[nom]?.trim() || null;
  const secret = lire('CURATION_MEMBRES_SECRET');
  const url = origineDuSite(lire('CURATION_MEMBRES_URL') ?? '');
  if (!secret || secret.length < LONGUEUR_MIN_SECRET || !url) return null;
  const fournisseurs: ConfigurationMembres['fournisseurs'] = {};
  for (const f of FOURNISSEURS) {
    const clientId = lire(VARIABLES[f][0]);
    const clientSecret = lire(VARIABLES[f][1]);
    if (clientId && clientSecret) fournisseurs[f] = { clientId, clientSecret };
  }
  return Object.keys(fournisseurs).length > 0 ? { secret, url, fournisseurs } : null;
}

/** Le lien vers le fournisseur, sans ses jetons : ils ne servent qu'à lire le profil au moment de la connexion. */
const sansJetons = <T extends Record<string, unknown>>(lien: T) => ({
  ...lien,
  accessToken: null,
  refreshToken: null,
  idToken: null,
  accessTokenExpiresAt: null,
  refreshTokenExpiresAt: null,
});

export function creerAuth(client: Client, config: ConfigurationMembres, versionConditions: string, plugins: BetterAuthPlugin[] = []) {
  return betterAuth({
    appName: 'Curation AI',
    baseURL: config.url,
    secret: config.secret,
    telemetry: { enabled: false },
    database: drizzleAdapter(drizzle(client, { schema: tables }), {
      provider: 'sqlite',
      schema: { user: tables.members, session: tables.memberSessions, account: tables.memberIdentities, verification: tables.memberVerifications },
    }),
    socialProviders: config.fournisseurs,
    user: {
      // Remplis par nous à la création (plus bas), jamais par une requête. « Facultatifs » pour la bibliothèque, qui
      // contrôle les champs avant notre garde-fou ; obligatoires en base (colonnes NOT NULL).
      additionalFields: {
        termsAcceptedAt: { type: 'date', required: false, input: false },
        termsVersion: { type: 'string', required: false, input: false },
      },
      // Suppression immédiate, par le membre lui-même, depuis sa page de profil.
      deleteUser: { enabled: true },
    },
    // La session est relue dans son cookie signé pendant cinq minutes : pas de lecture de la base à chaque page.
    session: { cookieCache: { enabled: true, maxAge: 5 * 60 } },
    account: {
      // L'aller-retour chez le fournisseur est suivi dans un cookie : un clic sur un bouton n'écrit rien en base.
      storeStateStrategy: 'cookie',
      updateAccountOnSignIn: false,
    },
    advanced: { cookiePrefix: 'curation' },
    databaseHooks: {
      user: {
        create: {
          // Pas de compte sans conditions acceptées à l'instant : rendre `false` annule la création.
          before: async (membre, contexte) => {
            if (contexte?.getCookie(COOKIE_CONDITIONS) !== versionConditions) return false;
            return { data: { ...membre, termsAcceptedAt: new Date(), termsVersion: versionConditions } };
          },
        },
      },
      session: { create: { before: async (session) => ({ data: { ...session, ipAddress: null, userAgent: null } }) } },
      account: {
        create: { before: async (lien) => ({ data: sansJetons(lien) }) },
        update: { before: async (lien) => ({ data: sansJetons(lien) }) },
      },
    },
    plugins,
  });
}

export type AuthMembres = ReturnType<typeof creerAuth>;
