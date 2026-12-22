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
import { expo } from '@better-auth/expo';
import { betterAuth, type BetterAuthPlugin } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { drizzle } from 'drizzle-orm/libsql';
import { attribuerIdentifiant } from '../../../src/membres/identite.ts';
import { nomRefuse } from '../../../src/membres/propos.ts';
import * as tables from '../../../src/membres/schema.ts';

export const FOURNISSEURS = ['github', 'google'] as const;
export type Fournisseur = (typeof FOURNISSEURS)[number];
export const estFournisseur = (x: unknown): x is Fournisseur => typeof x === 'string' && (FOURNISSEURS as readonly string[]).includes(x);

/** Cookie posé quand la case des conditions est cochée ; sa valeur est la version des pages légales acceptée. */
export const COOKIE_CONDITIONS = 'curation_conditions';
/**
 * Même valeur, envoyée par l'application mobile quand la case des conditions est cochée sur son écran d'inscription :
 * elle n'a pas de cookie de page à poser (ADR 0027).
 */
export const ENTETE_CONDITIONS = 'curation-conditions';
/** Schéma de l'application mobile (apps/mobile/app.json) : son client de connexion se présente avec cette origine. */
export const ORIGINE_APPLICATION = 'curationai://';
/** Durée de ce cookie : le temps d'aller chez le fournisseur et d'en revenir. */
export const DUREE_CONDITIONS_S = 10 * 60;
export const APRES_CONNEXION = '/profil';
export const EN_CAS_D_ERREUR = '/inscription?erreur=1';
const LONGUEUR_MIN_SECRET = 32;
/** Mot de passe : dix caractères au moins (la bibliothèque en demande huit par défaut). */
export const LONGUEUR_MIN_MOT_DE_PASSE = 10;

export interface ConfigurationMembres {
  secret: string;
  /** Origine du site (`https://…`), d'où partent et où reviennent les connexions. */
  url: string;
  fournisseurs: Partial<Record<Fournisseur, { clientId: string; clientSecret: string }>>;
  /**
   * Inscription et connexion par e-mail et mot de passe (`CURATION_MEMBRES_EMAIL=oui`, demande de l'utilisateur du
   * 2026-12-06). Sans service d'envoi d'e-mails, l'adresse n'est pas vérifiée et un mot de passe oublié ne peut pas
   * être refait : à n'activer en ligne qu'une fois ce point réglé (ADR 0022, révision du même jour).
   */
  motDePasse: boolean;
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
  const motDePasse = lire('CURATION_MEMBRES_EMAIL') === 'oui';
  return Object.keys(fournisseurs).length > 0 || motDePasse ? { secret, url, fournisseurs, motDePasse } : null;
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
    appName: 'Orvyx',
    baseURL: config.url,
    // L'application mobile (ADR 0027) : son client envoie `expo-origin`, que l'extension `expo()` reprend comme origine
    // quand la requête n'en a pas ; elle doit alors être celle de l'application. En développement seulement, Expo Go
    // se présente avec `exp://` suivi de l'adresse du poste.
    trustedOrigins: [ORIGINE_APPLICATION, ...(process.env.NODE_ENV === 'development' ? ['exp://**'] : [])],
    secret: config.secret,
    telemetry: { enabled: false },
    database: drizzleAdapter(drizzle(client, { schema: tables }), {
      provider: 'sqlite',
      schema: { user: tables.members, session: tables.memberSessions, account: tables.memberIdentities, verification: tables.memberVerifications },
    }),
    socialProviders: config.fournisseurs,
    // E-mail et mot de passe : le mot de passe n'est gardé que sous forme d'empreinte, calculée par la bibliothèque.
    emailAndPassword: { enabled: config.motDePasse, minPasswordLength: LONGUEUR_MIN_MOT_DE_PASSE, autoSignIn: true },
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
    // Contrôle d'origine toujours actif : c'est déjà la valeur hors tests, mais la bibliothèque le coupe d'office
    // pendant les tests ; l'écrire le garde vérifié par eux (tests/membres.test.ts).
    advanced: { cookiePrefix: 'curation', disableOriginCheck: false },
    databaseHooks: {
      user: {
        create: {
          // Pas de compte sans conditions acceptées à l'instant : rendre `false` annule la création.
          before: async (membre, contexte) => {
            const acceptees = contexte?.getCookie(COOKIE_CONDITIONS) ?? contexte?.headers?.get(ENTETE_CONDITIONS) ?? null;
            if (acceptees !== versionConditions) return false;
            // Le nom vient ici de GitHub, de Google ou de l'application : un nom injurieux est remplacé, le membre peut le changer.
            return { data: { ...membre, name: nomRefuse(membre.name) ? 'Membre' : membre.name, termsAcceptedAt: new Date(), termsVersion: versionConditions } };
          },
          // Tout inscrit a son nom d'utilisateur, donc sa page de profil (2026-12-22) ; il peut le changer aussitôt.
          after: async (membre) => { await attribuerIdentifiant(client, membre.id, membre.name); },
        },
        // Dernière garde si le nom est changé sans passer par nos formulaires, qui l'expliquent au membre.
        update: { before: async (membre) => (typeof membre.name === 'string' && nomRefuse(membre.name) ? false : { data: membre }) },
      },
      session: { create: { before: async (session) => ({ data: { ...session, ipAddress: null, userAgent: null } }) } },
      account: {
        create: {
          before: async (lien) => {
            // Un compte créé par mot de passe n'a pas prouvé que l'adresse est la sienne. Tant que c'est le cas, on n'y
            // rattache pas une connexion GitHub ou Google de la même adresse : sinon, quelqu'un qui aurait créé ce
            // compte avec l'adresse d'un autre garderait la main dessus.
            if (lien.providerId !== 'credential') {
              const deja = await client.execute({
                sql: "select 1 from member m join member_identity i on i.member_id = m.id where m.id = ? and m.email_verified = 0 and i.provider_id = 'credential' limit 1",
                args: [String(lien.userId)],
              });
              if (deja.rows.length > 0) return false;
            }
            return { data: sansJetons(lien) };
          },
        },
        update: { before: async (lien) => ({ data: sansJetons(lien) }) },
      },
    },
    plugins: [expo(), ...plugins],
  });
}

export type AuthMembres = ReturnType<typeof creerAuth>;
