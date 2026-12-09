// Rubrique « Vidéos » : choix et présentation des vidéos lues par lib/videos.ts. Fonctions pures, sans lecture ni cache.
import { CHAINES_VIDEO, type Chaine } from '../../../src/videos/chaines.ts';
import { miniaturePour, plafonnees, type VideoDeChaine } from '../../../src/videos/youtube.ts';

/** Une seule vidéo par chaîne dans les vues d'ensemble (demande de l'utilisateur du 2026-12-04). */
export const VIDEOS_AFFICHEES_PAR_CHAINE = 1;
export const NOMBRE_DE_VIDEOS = 24;
/** « Les plus vues » ne classe que des vidéos récentes : une vidéo ancienne a eu plus de temps pour être vue. */
export const FENETRE_PLUS_VUES_MS = 7 * 24 * 3600 * 1000;

export type TriVideos = 'recentes' | 'vues';

/** Chaîne du registre désignée par son identifiant, avec ou sans arobase ; null si elle n'y est pas. */
export function chaineDe(identifiant: string): Chaine | null {
  const cherche = identifiant.replace(/^@/, '').toLowerCase();
  return CHAINES_VIDEO.find((c) => c.identifiant.slice(1).toLowerCase() === cherche) ?? null;
}

/**
 * Vidéos à montrer. Sans chaîne choisie : une vidéo par chaîne, la plus récente (« recentes ») ou la plus vue des sept
 * derniers jours (« vues », classées par vues selon YouTube ; une vidéo sans chiffre lu n'y entre pas). Avec une chaîne :
 * toutes ses vidéos lues, dans l'ordre demandé.
 */
export function videosAMontrer(toutes: readonly VideoDeChaine[], tri: TriVideos, chaine: Chaine | null, maintenant: Date): VideoDeChaine[] {
  const base = chaine ? toutes.filter((v) => v.chaine === chaine.nom) : [...toutes];
  if (tri === 'recentes') return chaine ? base : plafonnees(base, VIDEOS_AFFICHEES_PAR_CHAINE, NOMBRE_DE_VIDEOS);
  const vues = base
    .filter((v): v is VideoDeChaine & { vues: number } => v.vues !== null && maintenant.getTime() - Date.parse(v.publie_le) <= FENETRE_PLUS_VUES_MS)
    .sort((a, b) => b.vues - a.vues || b.publie_le.localeCompare(a.publie_le) || a.id.localeCompare(b.id));
  if (chaine) return vues;
  const vuesParChaine = new Set<string>();
  return vues.filter((v) => !vuesParChaine.has(v.chaine) && vuesParChaine.add(v.chaine)).slice(0, NOMBRE_DE_VIDEOS);
}

/** Adresse de la miniature d'une vidéo sur le site (app/medias/yt), pour un cadre de `largeur` pixels ; null sans miniature. */
export function adresseMiniature(v: VideoDeChaine, largeur: number): string | null {
  const m = miniaturePour(v, largeur);
  return m ? `/medias/yt/${v.id}/${m.fichier}` : null;
}

/** Durée affichée : « 15:51 », « 1:02:03 ». */
export function dureeAffichee(secondes: number): string {
  const [h, m, s] = [Math.floor(secondes / 3600), Math.floor((secondes % 3600) / 60), secondes % 60];
  const deux = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${deux(m)}:${deux(s)}` : `${m}:${deux(s)}`;
}

/** Vidéos servies par l'API v1 (`/api/v1/videos`) : douze au plus de chaque liste de la rubrique, miniature en 480 pixels. */
export const VIDEOS_API = 12;

export function reponseVideos(toutes: readonly VideoDeChaine[], maintenant: Date): { recentes: VideoApi[]; plus_vues: VideoApi[] } {
  const enApi = (v: VideoDeChaine): VideoApi => ({ id: v.id, titre: v.titre, chaine: v.chaine, publie_le: v.publie_le, url: v.url, miniature: adresseMiniature(v, 480), vues: v.vues, duree_s: v.duree_s });
  return {
    recentes: videosAMontrer(toutes, 'recentes', null, maintenant).slice(0, VIDEOS_API).map(enApi),
    plus_vues: videosAMontrer(toutes, 'vues', null, maintenant).slice(0, VIDEOS_API).map(enApi),
  };
}

export interface VideoApi {
  id: string;
  titre: string;
  chaine: string;
  publie_le: string;
  url: string;
  miniature: string | null;
  vues: number | null;
  duree_s: number | null;
}

