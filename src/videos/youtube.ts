// Dernières vidéos des chaînes suivies, lues par la YouTube Data API v3 (ADR 0021). Le flux RSS des chaînes n'est pas
// utilisé : le robots.txt de youtube.com l'interdit (« Disallow: /feeds/videos.xml », relu le 2026-12-03).
//
// Documentation officielle lue le 2026-12-03 : `channels.list` (`forHandle`, `part=contentDetails` pour la liste des
// vidéos mises en ligne), `playlistItems.list` (`playlistId`, `maxResults` de 0 à 50, `snippet.title`,
// `snippet.resourceId.videoId`), quota par défaut de 10 000 unités par jour, une lecture de liste coûtant en général
// une unité ; clé passée par l'en-tête `x-goog-api-key` (documentation Google Cloud), jamais dans l'adresse.
// Non vérifié sur ces pages : les champs de date. Le code lit `contentDetails.videoPublishedAt`, puis
// `snippet.publishedAt`, et écarte une vidéo sans date lisible.
//
// Règles de collecte du projet : un seul hôte, https, aucune redirection suivie, délai et taille bornés, la clé n'entre
// dans aucun message d'erreur. Les réponses sont des données non fiables : chaque champ est validé avant d'être servi.
import type { Chaine } from './chaines.ts';

export interface VideoDeChaine {
  /** Identifiant YouTube de la vidéo (11 caractères). */
  id: string;
  titre: string;
  /** Nom de la chaîne, tel qu'il est au registre (src/videos/chaines.ts). */
  chaine: string;
  /** Instant de mise en ligne (ISO 8601, UTC). */
  publie_le: string;
  /** Page de la vidéo sur YouTube. */
  url: string;
}

export interface LectureVideos {
  videos: VideoDeChaine[];
  /** Chaînes qui n'ont rien donné, avec le motif (sans la clé). */
  echecs: { chaine: string; motif: string }[];
}

/** La clé est refusée ou le quota est atteint : inutile d'interroger les autres chaînes. */
export class AccesRefuse extends Error {}

type Aller = (url: string, init: RequestInit) => Promise<Response>;

const API = 'https://www.googleapis.com/youtube/v3';
const DELAI_MS = 10_000;
const TAILLE_MAX = 512_000;
export const VIDEOS_PAR_CHAINE = 5;

async function lire(chemin: string, parametres: Record<string, string>, cle: string, aller: Aller): Promise<unknown> {
  const url = `${API}/${chemin}?${new URLSearchParams(parametres)}`;
  let reponse: Response;
  try {
    reponse = await aller(url, { headers: { 'x-goog-api-key': cle, accept: 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(DELAI_MS) });
  } catch (e) {
    throw new Error(`${chemin} : ${e instanceof Error ? e.name : 'erreur réseau'}`);
  }
  if ([400, 401, 403, 429].includes(reponse.status)) throw new AccesRefuse(`${chemin} : réponse ${reponse.status}`);
  if (!reponse.ok) throw new Error(`${chemin} : réponse ${reponse.status}`);
  const texte = await reponse.text();
  if (texte.length > TAILLE_MAX) throw new Error(`${chemin} : réponse trop grande`);
  try {
    return JSON.parse(texte) as unknown;
  } catch {
    throw new Error(`${chemin} : réponse illisible`);
  }
}

const objet = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const liste = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const ID_LISTE = /^[A-Za-z0-9_-]{10,64}$/;
const ID_VIDEO = /^[A-Za-z0-9_-]{11}$/;

/** Identifiant de la liste des vidéos mises en ligne par une chaîne ; null si la chaîne est introuvable. */
export async function listeDesVideos(chaine: Chaine, cle: string, aller: Aller = fetch): Promise<string | null> {
  const r = objet(await lire('channels', { part: 'contentDetails', forHandle: chaine.identifiant, maxResults: '1' }, cle, aller));
  const id = objet(objet(objet(liste(r.items)[0]).contentDetails).relatedPlaylists).uploads;
  return typeof id === 'string' && ID_LISTE.test(id) ? id : null;
}

function instant(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const t = Date.parse(v);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

/** Vidéos d'une liste, validées une à une ; une vidéo privée, supprimée ou mal formée est écartée. */
export async function videosDeLaListe(chaine: Chaine, idListe: string, cle: string, aller: Aller = fetch, n = VIDEOS_PAR_CHAINE): Promise<VideoDeChaine[]> {
  const r = objet(await lire('playlistItems', { part: 'snippet,contentDetails', playlistId: idListe, maxResults: String(n) }, cle, aller));
  return liste(r.items).flatMap((brut) => {
    const item = objet(brut);
    const snippet = objet(item.snippet);
    const id = objet(snippet.resourceId).videoId;
    const titre = typeof snippet.title === 'string' ? snippet.title.trim() : '';
    const publie_le = instant(objet(item.contentDetails).videoPublishedAt) ?? instant(snippet.publishedAt);
    if (typeof id !== 'string' || !ID_VIDEO.test(id) || !titre || titre.length > 300 || /^(private|deleted) video$/i.test(titre) || !publie_le) return [];
    return [{ id, titre, chaine: chaine.nom, publie_le, url: `https://www.youtube.com/watch?v=${id}` }];
  });
}

/**
 * Dernières vidéos de ces listes, de la plus récente à la plus ancienne, sans doublon. Une chaîne en échec n'empêche pas
 * les autres ; une clé refusée ou un quota atteint arrête tout (AccesRefuse).
 */
export async function dernieresVideos(listes: readonly { chaine: Chaine; liste: string }[], cle: string, aller: Aller = fetch): Promise<LectureVideos> {
  const videos = new Map<string, VideoDeChaine>();
  const echecs: LectureVideos['echecs'] = [];
  for (const { chaine, liste: id } of listes) {
    try {
      for (const v of await videosDeLaListe(chaine, id, cle, aller)) if (!videos.has(v.id)) videos.set(v.id, v);
    } catch (e) {
      if (e instanceof AccesRefuse) throw e;
      echecs.push({ chaine: chaine.nom, motif: e instanceof Error ? e.message : 'erreur' });
    }
  }
  return { videos: [...videos.values()].sort((a, b) => b.publie_le.localeCompare(a.publie_le) || a.id.localeCompare(b.id)), echecs };
}

/**
 * Les `total` vidéos les plus récentes, avec au plus `parChaine` vidéos par chaîne (demande de l'utilisateur du
 * 2026-12-04 : une chaîne qui publie une série ne doit pas occuper le bloc). Le bloc change ainsi au fil des mises en ligne.
 */
export function plafonnees(videos: readonly VideoDeChaine[], parChaine: number, total: number): VideoDeChaine[] {
  const compte = new Map<string, number>();
  const retenues: VideoDeChaine[] = [];
  for (const v of [...videos].sort((a, b) => b.publie_le.localeCompare(a.publie_le) || a.id.localeCompare(b.id))) {
    if (retenues.length >= total) break;
    const n = compte.get(v.chaine) ?? 0;
    if (n >= parChaine) continue;
    compte.set(v.chaine, n + 1);
    retenues.push(v);
  }
  return retenues;
}

/** Listes des chaînes, résolues une à une ; une chaîne introuvable ou en échec est signalée, pas inventée. */
export async function listesDesChaines(chaines: readonly Chaine[], cle: string, aller: Aller = fetch): Promise<{ listes: { chaine: Chaine; liste: string }[]; echecs: LectureVideos['echecs'] }> {
  const listes: { chaine: Chaine; liste: string }[] = [];
  const echecs: LectureVideos['echecs'] = [];
  for (const chaine of chaines) {
    try {
      const id = await listeDesVideos(chaine, cle, aller);
      if (id) listes.push({ chaine, liste: id });
      else echecs.push({ chaine: chaine.nom, motif: 'chaîne introuvable' });
    } catch (e) {
      if (e instanceof AccesRefuse) throw e;
      echecs.push({ chaine: chaine.nom, motif: e instanceof Error ? e.message : 'erreur' });
    }
  }
  return { listes, echecs };
}
