// GET /api/v1/social/profils?identifiant=<nom> : page publique d'un membre pour l'application (demande du 2026-12-22) ;
// sans `identifiant`, celle du membre connecté. Avec `liste=abonnes|abonnements` : les membres de cette liste.
// Mêmes règles que /membres/<nom> : ni e-mail, ni date d'inscription ; les membres bloqués par le lecteur sont omis.
import { compteursAbonnements, listeAbonnements } from '../../../../../../../src/membres/abonnements.ts';
import { attribuerIdentifiant, lireIdentifiant, pageDeMembre } from '../../../../../../../src/membres/identite.ts';
import { ActionRefusee, nombrePostsDe } from '../../../../../../../src/membres/social.ts';
import { membreDeSession } from '../../../../../lib/membres-serveur.ts';
import { repondreSocial } from '../../../../../lib/social-api.ts';
import { base } from '../../../../../lib/serveur.ts';

export async function GET(requete: Request): Promise<Response> {
  return repondreSocial(async () => {
    const q = new URL(requete.url).searchParams;
    const lecteur = await membreDeSession();
    const demande = q.get('identifiant') ?? (lecteur ? await lireIdentifiant(base(), lecteur.id) ?? await attribuerIdentifiant(base(), lecteur.id, lecteur.nom) : null);
    const p = await pageDeMembre(base(), lecteur?.id ?? null, demande);
    if (!p) throw new ActionRefusee('introuvable', 'Membre introuvable.');
    const liste = q.get('liste');
    if (liste === 'abonnes' || liste === 'abonnements') {
      return { connecte: lecteur !== null, membres: (await listeAbonnements(base(), p.membre.id, liste, lecteur?.id ?? null)).map((l) => l.membre) };
    }
    if (liste !== null) throw new ActionRefusee('invalide', 'Liste inconnue.');
    const [c, posts] = await Promise.all([compteursAbonnements(base(), p.membre.id, lecteur?.id ?? null), nombrePostsDe(base(), p.membre.id)]);
    return { connecte: lecteur !== null, profil: { membre: p.membre, bio: p.bio, posts, abonnes: c.abonnes, abonnements: c.abonnements, jeSuis: c.jeSuis, aMoi: p.aMoi, bloque: p.bloque } };
  });
}
