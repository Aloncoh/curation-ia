// Vidéos des chaînes suivies pour la rubrique « Vidéos » (ADR 0021) : lues côté serveur par la YouTube Data API, avec la
// clé YOUTUBE_API_KEY saisie par l'utilisateur. Sans clé, rien n'est demandé à YouTube et la rubrique le dit.
//
// Cache : les vidéos, leurs vues et leurs durées une heure ; les listes des chaînes sept jours (les règles de l'API
// demandent de ne pas garder ses données plus de trente jours et de montrer des chiffres à jour). Avec 23 chaînes, cela
// fait environ 630 unités par jour sur un quota de 10 000 (26 lectures par heure : 23 listes, 3 lots de statistiques).
// Une erreur n'est jamais mise en cache ; une clé refusée arrête la lecture à la première chaîne.
import { readFileSync } from 'node:fs';
import { unstable_cache } from 'next/cache';
import { CHAINES_VIDEO } from '../../../src/videos/chaines.ts';
import { avecStatistiques, dernieresVideos, listesDesChaines, type VideoDeChaine } from '../../../src/videos/youtube.ts';

export type { VideoDeChaine };

const cleDeLEnvironnement = (): string | null => process.env.YOUTUBE_API_KEY?.trim() || null;

// La clé est lue dans l'environnement à l'intérieur des lectures : elle n'entre dans aucune clé de cache.
const listes = unstable_cache(async () => {
  const cle = cleDeLEnvironnement();
  if (!cle) throw new Error('clé absente');
  const r = await listesDesChaines(CHAINES_VIDEO, cle);
  if (r.listes.length === 0) throw new Error(`aucune chaîne résolue (${r.echecs.length} échecs)`);
  for (const e of r.echecs) console.error('Vidéos des chaînes :', e.chaine, '—', e.motif);
  return r.listes;
}, ['videos-chaines', 'listes'], { revalidate: 7 * 24 * 3600 });

const videos = unstable_cache(async () => {
  const cle = cleDeLEnvironnement();
  if (!cle) throw new Error('clé absente');
  const r = await dernieresVideos(await listes(), cle);
  if (r.videos.length === 0) throw new Error(`aucune vidéo lue (${r.echecs.length} échecs)`);
  const s = await avecStatistiques(r.videos, cle);
  for (const e of [...r.echecs, ...s.echecs]) console.error('Vidéos des chaînes :', e.chaine, '—', e.motif);
  return s.videos;
}, ['videos-chaines', 'videos-avec-statistiques'], { revalidate: 3600 });

/** Essai local sur fixtures (jamais en production) : un fichier JSON de vidéos, pour voir la mise en page sans clé. */
function fixtures(): VideoDeChaine[] | null {
  const fichier = process.env.NODE_ENV === 'production' ? undefined : process.env.CURATION_VIDEOS_ESSAI?.trim();
  if (!fichier) return null;
  const brut = JSON.parse(readFileSync(fichier, 'utf8')) as Partial<VideoDeChaine>[];
  return brut.flatMap((v) => (typeof v.id === 'string' && /^[A-Za-z0-9_-]{11}$/.test(v.id) && v.titre && v.chaine && typeof v.publie_le === 'string' && !Number.isNaN(Date.parse(v.publie_le))
    ? [{ id: v.id, titre: v.titre, chaine: v.chaine, publie_le: v.publie_le, url: `https://www.youtube.com/watch?v=${v.id}`, miniatures: Array.isArray(v.miniatures) ? v.miniatures : [], vues: typeof v.vues === 'number' ? v.vues : null, duree_s: typeof v.duree_s === 'number' ? v.duree_s : null }]
    : []));
}

/** Toutes les vidéos lues (cinq au plus par chaîne), de la plus récente à la plus ancienne ; null sans clé ou en cas d'échec. */
export async function videosDesChainesSuivies(): Promise<VideoDeChaine[] | null> {
  try {
    const essai = fixtures();
    if (essai) return essai;
    return cleDeLEnvironnement() ? await videos() : null;
  } catch (e) {
    console.error('Vidéos des chaînes :', e instanceof Error ? e.message : 'erreur');
    return null;
  }
}
