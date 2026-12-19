// Contrôles d'une requête d'écriture de /api/v1/social (ADR 0026), sans dépendance à Next.js : ils se testent seuls
// (apps/web/tests/social.test.ts).
import { ActionRefusee } from '../../../src/membres/social.ts';
import { ORIGINE_APPLICATION, configurationMembres } from './membres.ts';

const TAILLE_MAX = 8 * 1024;

/** Vrai si la requête part d'une page de ce site : son en-tête Origin est l'adresse configurée du site. */
export function memeOrigine(requete: Request, env: Record<string, string | undefined> = process.env): boolean {
  const attendue = configurationMembres(env)?.url;
  return Boolean(attendue) && requete.headers.get('origin') === attendue;
}

/**
 * Vrai si une écriture peut être acceptée : elle part d'une page du site (ci-dessus), ou de l'application mobile
 * (ADR 0027). L'application ne passe pas par un navigateur : sa requête n'a pas d'en-tête Origin et porte
 * `expo-origin`, posé par son client de connexion. Un navigateur ajoute toujours Origin à un POST ou un DELETE, et une
 * page d'un autre site ne peut pas lui faire ajouter `expo-origin` sans un contrôle préalable (CORS) que ce site
 * n'accorde jamais : le contrôle des navigateurs reste donc entier. La session est exigée en plus, à part.
 */
export function origineAcceptee(requete: Request, env: Record<string, string | undefined> = process.env): boolean {
  if (memeOrigine(requete, env)) return true;
  if (requete.headers.has('origin') || !configurationMembres(env)) return false;
  const application = requete.headers.get('expo-origin') ?? '';
  return application.startsWith(ORIGINE_APPLICATION) || (env.NODE_ENV === 'development' && application.startsWith('exp://'));
}

/** Nom affiché d'un membre : caractères de contrôle retirés, espaces resserrés, 2 à 50 caractères ; sinon `null`. */
export function nomAffiche(valeur: unknown): string | null {
  const nom = String(valeur ?? '').replace(/[\u0000-\u001f\u007f\p{Bidi_Control}]/gu, '').replace(/\s+/g, ' ').trim();
  return nom.length >= 2 && nom.length <= 50 ? nom : null;
}

export async function corpsJson(requete: Request): Promise<Record<string, unknown>> {
  const brut = await requete.text();
  if (brut.length > TAILLE_MAX) throw new ActionRefusee('invalide', 'Requête trop longue.');
  try {
    const v: unknown = JSON.parse(brut);
    if (typeof v === 'object' && v !== null && !Array.isArray(v)) return v as Record<string, unknown>;
  } catch { /* refusé plus bas */ }
  throw new ActionRefusee('invalide', 'Requête invalide.');
}

