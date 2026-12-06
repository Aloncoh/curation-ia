// /api/auth/… : adresses de la connexion des membres (ADR 0022), dont le retour de GitHub et de Google
// (/api/auth/callback/github, /api/auth/callback/google). Tout est traité par la bibliothèque, avec les règles de
// lib/membres.ts. Sans configuration, ces adresses n'existent pas (404) et la base n'est pas touchée.
import { authMembres } from '../../../../lib/membres-serveur.ts';

async function traiter(requete: Request): Promise<Response> {
  const auth = authMembres();
  if (!auth) return new Response(null, { status: 404 });
  return auth.handler(requete);
}

export { traiter as GET, traiter as POST };
