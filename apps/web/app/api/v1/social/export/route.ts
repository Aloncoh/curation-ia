// GET /api/v1/social/export : tout ce que le site garde sur le membre connecté, dans un fichier JSON à télécharger.
// Lecture seule, réservée à sa propre session ; jamais mise en cache (lib/social-api.ts).
import { exporterMembre } from '../../../../../../../src/membres/compte.ts';
import { ActionRefusee } from '../../../../../../../src/membres/social.ts';
import { lecteur, maintenant, repondreSocial } from '../../../../../lib/social-api.ts';
import { prive } from '../../../../../lib/messagerie.ts';
import { base } from '../../../../../lib/serveur.ts';

export async function GET(): Promise<Response> {
  const le = maintenant();
  const reponse = await repondreSocial(async () => {
    const membre = await lecteur();
    if (!membre) throw new ActionRefusee('interdit', 'Connexion requise.');
    return exporterMembre(base(), membre.id, le, await prive());
  });
  if (reponse.ok) reponse.headers.set('Content-Disposition', `attachment; filename="curation-ai-mes-donnees-${le.slice(0, 10)}.json"`);
  return reponse;
}
