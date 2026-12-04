// Vidéos des chaînes suivies pour Explorer (ADR 0021) : lues côté serveur par la YouTube Data API, avec la clé
// YOUTUBE_API_KEY saisie par l'utilisateur. Sans clé, rien n'est demandé à YouTube et le bloc n'affiche pas de chaînes.
//
// Cache : les vidéos une heure, les listes des chaînes sept jours (les règles de l'API demandent de ne pas garder ses
// données plus de trente jours). Avec 23 chaînes, cela fait environ 550 unités par jour sur un quota de 10 000.
// Une erreur n'est jamais mise en cache ; une clé refusée arrête la lecture à la première chaîne.
import { readFileSync } from 'node:fs';
import { unstable_cache } from 'next/cache';
import { CHAINES_VIDEO } from '../../../src/videos/chaines.ts';
import { dernieresVideos, listesDesChaines, plafonnees, type VideoDeChaine } from '../../../src/videos/youtube.ts';

export type { VideoDeChaine };

export const NOMBRE_DE_VIDEOS = 12;
/** Une seule vidéo par chaîne : la plus récente (demande de l'utilisateur du 2026-12-04). */
export const VIDEOS_AFFICHEES_PAR_CHAINE = 1;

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
  for (const e of r.echecs) console.error('Vidéos des chaînes :', e.chaine, '—', e.motif);
  return plafonnees(r.videos, VIDEOS_AFFICHEES_PAR_CHAINE, NOMBRE_DE_VIDEOS);
}, ['videos-chaines', 'videos-une-par-chaine'], { revalidate: 3600 });

/** Essai local sur fixtures (jamais en production) : un fichier JSON de vidéos, pour voir la mise en page sans clé. */
function fixtures(): VideoDeChaine[] | null {
  const fichier = process.env.NODE_ENV === 'production' ? undefined : process.env.CURATION_VIDEOS_ESSAI?.trim();
  if (!fichier) return null;
  const brut = JSON.parse(readFileSync(fichier, 'utf8')) as VideoDeChaine[];
  const valides = brut.filter((v) => /^[A-Za-z0-9_-]{11}$/.test(v.id) && v.titre && v.chaine && !Number.isNaN(Date.parse(v.publie_le))).map((v) => ({ ...v, url: `https://www.youtube.com/watch?v=${v.id}` }));
  return plafonnees(valides, VIDEOS_AFFICHEES_PAR_CHAINE, NOMBRE_DE_VIDEOS);
}

/** Les dernières vidéos des chaînes suivies ; null sans clé ou en cas d'échec (le bloc se passe alors des chaînes). */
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
