// GET /medias/yt/<vidéo>/<fichier> : miniature d'une vidéo de la rubrique « Vidéos », lue chez YouTube par le serveur du
// site puis servie d'ici (révision de l'ADR 0021 du 2026-12-04). Le navigateur du visiteur ne contacte donc pas YouTube
// tant qu'il n'ouvre pas une vidéo, comme le disent les pages légales.
// Seules les miniatures annoncées par l'API pour les vidéos actuellement listées sont servies : ce n'est pas un relais
// ouvert. Copie gardée un jour au plus par le cache (les règles de l'API fixent trente jours au plus pour ses données).
import { lireMiniature } from '../../../../../../../src/videos/youtube.ts';
import { videosDesChainesSuivies } from '../../../../../lib/videos.ts';

export async function GET(_requete: Request, { params }: { params: Promise<{ id: string; fichier: string }> }): Promise<Response> {
  const { id, fichier } = await params;
  const video = (await videosDesChainesSuivies())?.find((v) => v.id === id);
  if (!video?.miniatures.some((m) => m.fichier === fichier)) return new Response(null, { status: 404 });
  const image = await lireMiniature(id, fichier);
  if (!image) return new Response(null, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  return new Response(image.octets, {
    headers: { 'Content-Type': image.type, 'Cache-Control': 'public, max-age=3600, s-maxage=86400', 'X-Content-Type-Options': 'nosniff' },
  });
}
