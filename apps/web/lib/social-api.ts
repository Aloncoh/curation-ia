// Routes /api/v1/social (ADR 0026) : activité des membres. Règles communes à toutes ces routes :
//  - comptes fermés sur ce site (pas de clés) : 404 `ferme`, et aucune table des membres n'est lue ;
//  - toute écriture exige une session et une requête partie du site lui-même (en-tête Origin) ou de l'application
//    mobile (ADR 0027, lib/social-requete.ts) ;
//  - le corps est un petit objet JSON ; tout le reste est validé par src/membres/social.ts ;
//  - les erreurs ont la forme des autres routes v1 (`{ erreur: { code, message } }`).
import { ActionRefusee } from '../../../src/membres/social.ts';
import { corpsJson, origineAcceptee } from './social-requete.ts';

export { corpsJson };
import { membreDeSession, socialOuvert, type MembreDeSession } from './membres-serveur.ts';

class Arret extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const STATUTS: Record<ActionRefusee['code'], number> = { invalide: 400, introuvable: 404, interdit: 403, trop_vite: 429, pris: 409, propos: 422 };

const json = (corps: unknown, status = 200) => Response.json(corps, { status, headers: { 'Cache-Control': 'no-store' } });
const erreur = (status: number, code: string, message: string) => json({ erreur: { code, message } }, status);

/** Lecture : le lecteur peut être absent. */
export async function lecteur(): Promise<MembreDeSession | null> {
  return membreDeSession();
}

/** Écriture : session et origine (une page du site ou l'application mobile) exigées. */
export async function membreRequis(requete: Request): Promise<MembreDeSession> {
  if (!origineAcceptee(requete)) throw new Arret(403, 'origine', 'Requête refusée.');
  const m = await membreDeSession();
  if (!m) throw new Arret(401, 'connexion', 'Connexion requise.');
  return m;
}

export async function repondreSocial(calcul: () => Promise<unknown>): Promise<Response> {
  if (!socialOuvert()) return erreur(404, 'ferme', 'Les comptes ne sont pas ouverts.');
  try {
    return json(await calcul());
  } catch (e) {
    if (e instanceof Arret) return erreur(e.status, e.code, e.message);
    if (e instanceof ActionRefusee) return erreur(STATUTS[e.code], e.code, e.message);
    console.error('API sociale :', e instanceof Error ? e.message : e);
    return erreur(500, 'interne', 'Erreur interne.');
  }
}

export const maintenant = (): string => new Date().toISOString();
