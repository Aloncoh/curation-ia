// GET /api/v1/social/enregistres?langue=fr : ce que le membre connecté a enregistré, avec un titre (ADR 0026, 0027).
import { langueDeLAppel } from '../../../../../lib/api.ts';
import { membreDeSession } from '../../../../../lib/membres-serveur.ts';
import { repondreSocial } from '../../../../../lib/social-api.ts';
import { gardesDe } from '../../../../../lib/social-profil.ts';
import { contexte } from '../../../../../lib/serveur.ts';

export async function GET(requete: Request): Promise<Response> {
  return repondreSocial(async () => {
    const membre = await membreDeSession();
    if (!membre) return { connecte: false, enregistres: [] };
    const ctx = await contexte(await langueDeLAppel(new URL(requete.url)));
    return { connecte: true, enregistres: await gardesDe(ctx, membre.id, 100) };
  });
}
