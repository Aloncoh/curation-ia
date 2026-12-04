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
  /** Miniatures annoncées par l'API pour cette vidéo, de la plus étroite à la plus large ; vide si aucune n'est valide. */
  miniatures: Miniature[];
  /** Nombre de vues selon YouTube au moment de la lecture ; null s'il n'a pas été lu. */
  vues: number | null;
  /** Durée en secondes selon YouTube ; null si elle n'a pas été lue (ou pour un direct). */
  duree_s: number | null;
}

/** Une miniature de l'API : `https://i.ytimg.com/vi/<id>/<fichier>.jpg`, avec la taille annoncée. */
export interface Miniature {
  fichier: string;
  largeur: number;
  hauteur: number;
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

export const HOTE_MINIATURES = 'i.ytimg.com';
export const FICHIER_MINIATURE = /^[a-z0-9]{2,24}$/;

/**
 * Miniatures d'une vidéo (`snippet.thumbnails`, une table dont les clés ne sont pas décrites sur les pages lues le
 * 2026-12-04) : on ne garde que les adresses `https://i.ytimg.com/vi/<cette vidéo>/<fichier>.jpg` avec une taille lisible.
 */
export function miniaturesDe(brut: unknown, id: string): Miniature[] {
  return Object.values(objet(brut)).flatMap((v) => {
    const m = objet(v);
    const [largeur, hauteur] = [m.width, m.height];
    if (typeof m.url !== 'string' || typeof largeur !== 'number' || typeof hauteur !== 'number') return [];
    if (!Number.isInteger(largeur) || !Number.isInteger(hauteur) || largeur < 1 || hauteur < 1 || largeur > 4096 || hauteur > 4096) return [];
    const trouve = /^https:\/\/i\.ytimg\.com\/vi\/([A-Za-z0-9_-]{11})\/([a-z0-9]{2,24})\.jpg$/.exec(m.url);
    return trouve && trouve[1] === id ? [{ fichier: trouve[2]!, largeur, hauteur }] : [];
  }).sort((a, b) => a.largeur - b.largeur || a.fichier.localeCompare(b.fichier));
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
    return [{ id, titre, chaine: chaine.nom, publie_le, url: `https://www.youtube.com/watch?v=${id}`, miniatures: miniaturesDe(snippet.thumbnails, id), vues: null, duree_s: null }];
  });
}

/**
 * Miniature à afficher dans un cadre de `largeur` pixels : la plus petite image assez large, sinon la plus large.
 * Les images 4:3 de YouTube portent des bandes noires ; la mise en page les recadre en 16:9 sans modifier le fichier.
 */
export function miniaturePour(v: Pick<VideoDeChaine, 'miniatures'>, largeur: number): Miniature | null {
  return v.miniatures.find((m) => m.largeur >= largeur) ?? v.miniatures.at(-1) ?? null;
}

/** Durée ISO 8601 de l'API (`PT15M51S`, `PT1H2M3S`, `P1DT2H`) en secondes ; null si elle est illisible ou nulle. */
export function dureeEnSecondes(v: unknown): number | null {
  const d = typeof v === 'string' ? /^P(?:(\d{1,3})D)?(?:T(?:(\d{1,3})H)?(?:(\d{1,3})M)?(?:(\d{1,3})S)?)?$/.exec(v) : null;
  if (!d) return null;
  const s = Number(d[1] ?? 0) * 86_400 + Number(d[2] ?? 0) * 3600 + Number(d[3] ?? 0) * 60 + Number(d[4] ?? 0);
  return s > 0 ? s : null;
}

export const VIDEOS_PAR_LECTURE = 50;

/**
 * Ajoute à ces vidéos leur nombre de vues et leur durée (`videos.list`, `part=statistics,contentDetails`, 50 identifiants
 * au plus par appel, une unité de quota chacun — documentation lue le 2026-12-04). Un lot en échec laisse ses vidéos
 * sans chiffres, jamais avec des chiffres inventés ; une clé refusée arrête tout (AccesRefuse).
 */
export async function avecStatistiques(videos: readonly VideoDeChaine[], cle: string, aller: Aller = fetch): Promise<LectureVideos> {
  const lues = new Map<string, { vues: number | null; duree_s: number | null }>();
  const echecs: LectureVideos['echecs'] = [];
  for (let i = 0; i < videos.length; i += VIDEOS_PAR_LECTURE) {
    const lot = videos.slice(i, i + VIDEOS_PAR_LECTURE);
    try {
      const r = objet(await lire('videos', { part: 'statistics,contentDetails', id: lot.map((v) => v.id).join(','), maxResults: String(VIDEOS_PAR_LECTURE) }, cle, aller));
      for (const brut of liste(r.items)) {
        const item = objet(brut);
        const vues = objet(item.statistics).viewCount;
        if (typeof item.id !== 'string' || !ID_VIDEO.test(item.id)) continue;
        lues.set(item.id, { vues: typeof vues === 'string' && /^\d{1,15}$/.test(vues) ? Number(vues) : null, duree_s: dureeEnSecondes(objet(item.contentDetails).duration) });
      }
    } catch (e) {
      if (e instanceof AccesRefuse) throw e;
      echecs.push({ chaine: `vidéos ${i + 1} à ${i + lot.length}`, motif: e instanceof Error ? e.message : 'erreur' });
    }
  }
  return { videos: videos.map((v) => ({ ...v, ...(lues.get(v.id) ?? {}) })), echecs };
}

const TAILLE_MAX_MINIATURE = 600_000;

/**
 * Octets d'une miniature, lus chez YouTube par le serveur du site (le navigateur du visiteur ne contacte pas YouTube).
 * Un seul hôte, https, aucune redirection suivie, délai et taille bornés, type vérifié ; null si l'image est refusée.
 */
export async function lireMiniature(id: string, fichier: string, aller: Aller = fetch): Promise<{ octets: ArrayBuffer; type: string } | null> {
  if (!ID_VIDEO.test(id) || !FICHIER_MINIATURE.test(fichier)) return null;
  try {
    const reponse = await aller(`https://${HOTE_MINIATURES}/vi/${id}/${fichier}.jpg`, { headers: { accept: 'image/jpeg' }, redirect: 'error', signal: AbortSignal.timeout(DELAI_MS) });
    const type = (reponse.headers.get('content-type') ?? '').split(';')[0]!.trim().toLowerCase();
    if (!reponse.ok || !['image/jpeg', 'image/webp'].includes(type)) return null;
    const octets = await reponse.arrayBuffer();
    return octets.byteLength > 0 && octets.byteLength <= TAILLE_MAX_MINIATURE ? { octets, type } : null;
  } catch {
    return null;
  }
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
