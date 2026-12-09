// GET /api/v1/videos : les vidéos des chaînes suivies, pour l'application mobile (packages/contrat, ReponseVideos).
// Mêmes données que la rubrique « Vidéos » (lib/videos.ts, cache d'une heure, clé YouTube lue côté serveur seulement) ;
// sans clé ou en cas d'échec, deux listes vides. Rien n'est écrit, aucune donnée du visiteur n'est lue.
import { repondre } from '../../../../lib/api.ts';
import { reponseVideos } from '../../../../lib/rubrique-videos.ts';
import { videosDesChainesSuivies } from '../../../../lib/videos.ts';

export async function GET(): Promise<Response> {
  return repondre(async () => reponseVideos((await videosDesChainesSuivies()) ?? [], new Date()));
}
