// Vidéos des chaînes suivies (ADR 0021) : lecture par la YouTube Data API, sur fixtures. Aucun appel réel ici.
import { describe, expect, it } from 'vitest';
import { CHAINES_VIDEO, type Chaine } from '../src/videos/chaines.ts';
import { AccesRefuse, avecStatistiques, dernieresVideos, dureeEnSecondes, lireMiniature, listeDesVideos, listesDesChaines, miniaturePour, miniaturesDe, plafonnees, videosDeLaListe, type VideoDeChaine } from '../src/videos/youtube.ts';
import { adresseMiniature, chaineDe, dureeAffichee, reponseVideos, videosAMontrer, VIDEOS_API } from '../apps/web/lib/rubrique-videos.ts';
import { ReponseVideos } from '../packages/contrat/src/index.ts';
import { ageRelatif } from '../apps/web/lib/explorer.ts';

const CLE = 'cle-de-test';
const A: Chaine = { identifiant: '@alpha', nom: 'Alpha' };
const B: Chaine = { identifiant: '@beta', nom: 'Beta' };
type Appel = { url: URL; init: RequestInit };

function faux(reponses: (url: URL) => { statut?: number; corps?: unknown; texte?: string } | Error) {
  const appels: Appel[] = [];
  const aller = async (adresse: string, init: RequestInit) => {
    const url = new URL(adresse);
    appels.push({ url, init });
    const r = reponses(url);
    if (r instanceof Error) throw r;
    return new Response(r.texte ?? JSON.stringify(r.corps ?? {}), { status: r.statut ?? 200 });
  };
  return { aller, appels };
}

const item = (id: string, titre: string, date: string | null, dateAjout = '2026-01-01T00:00:00Z') => ({ snippet: { title: titre, publishedAt: dateAjout, resourceId: { videoId: id } }, contentDetails: date ? { videoPublishedAt: date } : {} });
const chaineTrouvee = (liste: string) => ({ corps: { items: [{ contentDetails: { relatedPlaylists: { uploads: liste } } }] } });

describe('registre des chaînes', () => {
  it('liste des chaînes distinctes, chacune avec son identifiant à arobase', () => {
    expect(CHAINES_VIDEO.length).toBe(23);
    expect(new Set(CHAINES_VIDEO.map((c) => c.identifiant.toLowerCase())).size).toBe(CHAINES_VIDEO.length);
    for (const c of CHAINES_VIDEO) { expect(c.identifiant).toMatch(/^@[A-Za-z0-9_.-]{3,30}$/); expect(c.nom.trim()).toBe(c.nom); expect(c.nom).not.toBe(''); }
  });
});

describe('listeDesVideos', () => {
  it('demande la chaîne par son identifiant, la clé dans un en-tête, jamais dans l’adresse, sans suivre de redirection', async () => {
    const { aller, appels } = faux(() => chaineTrouvee('UUabcdefghijklmnopqrstuv'));
    expect(await listeDesVideos(A, CLE, aller)).toBe('UUabcdefghijklmnopqrstuv');
    const { url, init } = appels[0]!;
    expect(url.origin + url.pathname).toBe('https://www.googleapis.com/youtube/v3/channels');
    expect(url.searchParams.get('forHandle')).toBe('@alpha');
    expect(url.searchParams.get('part')).toBe('contentDetails');
    expect(url.href).not.toContain(CLE);
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe(CLE);
    expect(init.redirect).toBe('error');
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it('rend null pour une chaîne introuvable ou une réponse mal formée', async () => {
    expect(await listeDesVideos(A, CLE, faux(() => ({ corps: { items: [] } })).aller)).toBeNull();
    expect(await listeDesVideos(A, CLE, faux(() => chaineTrouvee('pas un identifiant !')).aller)).toBeNull();
    expect(await listeDesVideos(A, CLE, faux(() => ({ corps: 'texte' })).aller)).toBeNull();
  });

  it('signale une clé refusée ou un quota atteint sans jamais citer la clé', async () => {
    for (const statut of [400, 401, 403, 429]) {
      const erreur = await listeDesVideos(A, CLE, faux(() => ({ statut, corps: { error: { message: `key ${CLE} invalid` } } })).aller).catch((e: unknown) => e);
      expect(erreur).toBeInstanceOf(AccesRefuse);
      expect((erreur as Error).message).not.toContain(CLE);
    }
  });
});

describe('videosDeLaListe', () => {
  it('valide chaque vidéo : identifiant, titre, date, et écarte les vidéos privées ou supprimées', async () => {
    const { aller, appels } = faux(() => ({ corps: { items: [
      item('aaaaaaaaaaa', '  Une vraie vidéo  ', '2026-12-03T10:00:00Z'),
      item('bbbbbbbbbbb', 'Private video', '2026-12-03T09:00:00Z'),
      item('trop-court', 'Identifiant invalide', '2026-12-03T09:00:00Z'),
      item('ccccccccccc', '', '2026-12-03T09:00:00Z'),
      item('ddddddddddd', 'Sans date lisible', null, 'hier'),
      item('eeeeeeeeeee', 'Date de repli', null, '2026-12-02T08:00:00+02:00'),
      'pas un objet',
    ] } }));
    expect(await videosDeLaListe(A, 'UUliste0000000', CLE, aller)).toEqual([
      { id: 'aaaaaaaaaaa', titre: 'Une vraie vidéo', chaine: 'Alpha', publie_le: '2026-12-03T10:00:00.000Z', url: 'https://www.youtube.com/watch?v=aaaaaaaaaaa', miniatures: [], vues: null, duree_s: null },
      { id: 'eeeeeeeeeee', titre: 'Date de repli', chaine: 'Alpha', publie_le: '2026-12-02T06:00:00.000Z', url: 'https://www.youtube.com/watch?v=eeeeeeeeeee', miniatures: [], vues: null, duree_s: null },
    ]);
    expect(appels[0]!.url.searchParams.get('playlistId')).toBe('UUliste0000000');
    expect(Number(appels[0]!.url.searchParams.get('maxResults'))).toBeLessThanOrEqual(50);
  });

  it('refuse une réponse trop grande ou illisible', async () => {
    await expect(videosDeLaListe(A, 'UUliste0000000', CLE, faux(() => ({ texte: 'x'.repeat(600_000) })).aller)).rejects.toThrow(/trop grande/);
    await expect(videosDeLaListe(A, 'UUliste0000000', CLE, faux(() => ({ texte: '<html>' })).aller)).rejects.toThrow(/illisible/);
  });
});

describe('dernieresVideos et listesDesChaines', () => {
  const listes = [{ chaine: A, liste: 'UUalpha00000000' }, { chaine: B, liste: 'UUbeta000000000' }];

  it('mêle les chaînes, de la plus récente à la plus ancienne, sans doublon', async () => {
    const { aller } = faux((url) => ({ corps: { items: url.searchParams.get('playlistId') === 'UUalpha00000000'
      ? [item('aaaaaaaaaaa', 'A1', '2026-12-03T10:00:00Z'), item('ccccccccccc', 'A2', '2026-12-01T10:00:00Z')]
      : [item('bbbbbbbbbbb', 'B1', '2026-12-02T10:00:00Z'), item('aaaaaaaaaaa', 'Doublon', '2026-12-03T10:00:00Z')] } }));
    const r = await dernieresVideos(listes, CLE, aller);
    expect(r.videos.map((v) => [v.id, v.chaine])).toEqual([['aaaaaaaaaaa', 'Alpha'], ['bbbbbbbbbbb', 'Beta'], ['ccccccccccc', 'Alpha']]);
    expect(r.echecs).toEqual([]);
  });

  it('garde les autres chaînes quand l’une échoue, et dit laquelle', async () => {
    const { aller } = faux((url) => (url.searchParams.get('playlistId') === 'UUalpha00000000' ? { statut: 500 } : { corps: { items: [item('bbbbbbbbbbb', 'B1', '2026-12-02T10:00:00Z')] } }));
    const r = await dernieresVideos(listes, CLE, aller);
    expect(r.videos.map((v) => v.id)).toEqual(['bbbbbbbbbbb']);
    expect(r.echecs).toEqual([{ chaine: 'Alpha', motif: 'playlistItems : réponse 500' }]);
  });

  it('s’arrête à la première réponse « clé refusée », sans interroger les chaînes suivantes', async () => {
    const { aller, appels } = faux(() => ({ statut: 403 }));
    await expect(dernieresVideos(listes, CLE, aller)).rejects.toBeInstanceOf(AccesRefuse);
    expect(appels.length).toBe(1);
    const autre = faux(() => ({ statut: 403 }));
    await expect(listesDesChaines([A, B], CLE, autre.aller)).rejects.toBeInstanceOf(AccesRefuse);
    expect(autre.appels.length).toBe(1);
  });

  it('résout les listes une à une et signale une chaîne introuvable ou une panne de réseau', async () => {
    const { aller } = faux((url) => (url.searchParams.get('forHandle') === '@alpha' ? chaineTrouvee('UUalpha00000000') : new TypeError('fetch failed')));
    const r = await listesDesChaines([A, B, { identifiant: '@gamma', nom: 'Gamma' }], CLE, aller);
    expect(r.listes).toEqual([{ chaine: A, liste: 'UUalpha00000000' }]);
    expect(r.echecs.map((e) => e.chaine)).toEqual(['Beta', 'Gamma']);
  });
});

describe('plafonnees', () => {
  const v = (id: string, chaine: string, publie_le: string): VideoDeChaine => ({ id, titre: id, chaine, publie_le, url: `https://www.youtube.com/watch?v=${id}`, miniatures: [], vues: null, duree_s: null });
  // Une série de trois épisodes d'une même chaîne, puis deux autres chaînes, dans le désordre.
  const videos = [
    v('serie000003', 'OpenAI', '2026-12-04T08:03:00Z'), v('autreB00001', 'Beta', '2026-12-04T06:00:00Z'),
    v('serie000001', 'OpenAI', '2026-12-04T08:01:00Z'), v('serie000005', 'OpenAI', '2026-12-04T08:05:00Z'),
    v('autreC00001', 'Gamma', '2026-12-03T20:00:00Z'), v('autreB00002', 'Beta', '2026-12-04T07:00:00Z'),
  ];

  it('garde la plus récente vidéo de chaque chaîne, de la plus récente à la plus ancienne', () => {
    expect(plafonnees(videos, 1, 12).map((x) => x.id)).toEqual(['serie000005', 'autreB00002', 'autreC00001']);
  });

  it('respecte le nombre total et un plafond plus large', () => {
    expect(plafonnees(videos, 1, 2).map((x) => x.id)).toEqual(['serie000005', 'autreB00002']);
    expect(plafonnees(videos, 2, 12).map((x) => x.id)).toEqual(['serie000005', 'serie000003', 'autreB00002', 'autreB00001', 'autreC00001']);
  });
});

describe('miniatures, vues et durées', () => {
  const mini = (id: string) => ({
    high: { url: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, width: 480, height: 360 },
    default: { url: `https://i.ytimg.com/vi/${id}/default.jpg`, width: 120, height: 90 },
    maxres: { url: `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`, width: 1280, height: 720 },
  });

  it('ne garde que les miniatures de cette vidéo, chez i.ytimg.com, avec une taille lisible', () => {
    expect(miniaturesDe({
      ...mini('aaaaaaaaaaa'),
      autreHote: { url: 'https://exemple.test/vi/aaaaaaaaaaa/hqdefault.jpg', width: 480, height: 360 },
      autreVideo: { url: 'https://i.ytimg.com/vi/bbbbbbbbbbb/hqdefault.jpg', width: 480, height: 360 },
      sansTaille: { url: 'https://i.ytimg.com/vi/aaaaaaaaaaa/sddefault.jpg' },
      chemin: { url: 'https://i.ytimg.com/vi/aaaaaaaaaaa/../x.jpg', width: 10, height: 10 },
      http: { url: 'http://i.ytimg.com/vi/aaaaaaaaaaa/mqdefault.jpg', width: 320, height: 180 },
    }, 'aaaaaaaaaaa')).toEqual([
      { fichier: 'default', largeur: 120, hauteur: 90 },
      { fichier: 'hqdefault', largeur: 480, hauteur: 360 },
      { fichier: 'maxresdefault', largeur: 1280, hauteur: 720 },
    ]);
    expect(miniaturesDe('pas une table', 'aaaaaaaaaaa')).toEqual([]);
  });

  it('lit les miniatures avec la liste, et choisit la plus petite assez large', async () => {
    const { aller } = faux(() => ({ corps: { items: [{ ...item('aaaaaaaaaaa', 'A1', '2026-12-03T10:00:00Z'), snippet: { title: 'A1', resourceId: { videoId: 'aaaaaaaaaaa' }, thumbnails: mini('aaaaaaaaaaa') } }] } }));
    const [video] = await videosDeLaListe(A, 'UUliste0000000', CLE, aller);
    expect(video!.miniatures.map((m) => m.fichier)).toEqual(['default', 'hqdefault', 'maxresdefault']);
    expect(miniaturePour(video!, 480)?.fichier).toBe('hqdefault');
    expect(miniaturePour(video!, 1000)?.fichier).toBe('maxresdefault');
    expect(miniaturePour(video!, 4000)?.fichier).toBe('maxresdefault');
    expect(miniaturePour({ miniatures: [] }, 480)).toBeNull();
    expect(adresseMiniature(video!, 480)).toBe('/medias/yt/aaaaaaaaaaa/hqdefault');
  });

  it('convertit les durées de l’API, et refuse ce qui n’en est pas', () => {
    expect(dureeEnSecondes('PT15M51S')).toBe(951);
    expect(dureeEnSecondes('PT1H2M3S')).toBe(3723);
    expect(dureeEnSecondes('P1DT2H')).toBe(93_600);
    expect(dureeEnSecondes('PT45S')).toBe(45);
    expect(dureeEnSecondes('P0D')).toBeNull();
    expect(dureeEnSecondes('15:51')).toBeNull();
    expect(dureeEnSecondes(951)).toBeNull();
    expect(dureeAffichee(951)).toBe('15:51');
    expect(dureeAffichee(3723)).toBe('1:02:03');
    expect(dureeAffichee(45)).toBe('0:45');
  });

  const v = (id: string, chaine: string, publie_le: string, vues: number | null = null): VideoDeChaine => ({ id, titre: id, chaine, publie_le, url: `https://www.youtube.com/watch?v=${id}`, miniatures: [], vues, duree_s: null });

  it('ajoute vues et durée par lots de 50, sans rien inventer pour une vidéo absente de la réponse', async () => {
    const videos = Array.from({ length: 52 }, (_, i) => v(`video${String(i).padStart(6, '0')}`, 'Alpha', '2026-12-03T10:00:00Z'));
    const { aller, appels } = faux((url) => ({ corps: { items: url.searchParams.get('id')!.split(',').filter((id) => id !== 'video000001').map((id) => ({
      id, statistics: { viewCount: id === 'video000002' ? 'beaucoup' : '12345' }, contentDetails: { duration: 'PT2M5S' },
    })) } }));
    const r = await avecStatistiques(videos, CLE, aller);
    expect(appels.map((a) => a.url.searchParams.get('id')!.split(',').length)).toEqual([50, 2]);
    expect(appels[0]!.url.pathname).toBe('/youtube/v3/videos');
    expect(appels[0]!.url.searchParams.get('part')).toBe('statistics,contentDetails');
    expect(appels[0]!.url.search).not.toContain(CLE);
    expect([r.videos[0]!.vues, r.videos[0]!.duree_s]).toEqual([12_345, 125]);
    expect([r.videos[1]!.vues, r.videos[1]!.duree_s]).toEqual([null, null]);
    expect([r.videos[2]!.vues, r.videos[2]!.duree_s]).toEqual([null, 125]);
    expect(r.echecs).toEqual([]);
  });

  it('garde les vidéos sans chiffres quand un lot échoue, et s’arrête si la clé est refusée', async () => {
    const r = await avecStatistiques([v('aaaaaaaaaaa', 'Alpha', '2026-12-03T10:00:00Z')], CLE, faux(() => ({ statut: 500 })).aller);
    expect(r.videos[0]!.vues).toBeNull();
    expect(r.echecs).toEqual([{ chaine: 'vidéos 1 à 1', motif: 'videos : réponse 500' }]);
    await expect(avecStatistiques([v('aaaaaaaaaaa', 'Alpha', '2026-12-03T10:00:00Z')], CLE, faux(() => ({ statut: 403 })).aller)).rejects.toBeInstanceOf(AccesRefuse);
  });

  it('lit une miniature chez i.ytimg.com seulement, sans redirection, et refuse ce qui n’est pas une image', async () => {
    const appels: { url: string; init: RequestInit }[] = [];
    const image = (type: string, taille = 4) => async (url: string, init: RequestInit) => { appels.push({ url, init }); return new Response(new Uint8Array(taille), { headers: { 'content-type': type } }); };
    const lue = await lireMiniature('aaaaaaaaaaa', 'hqdefault', image('image/jpeg'));
    expect(lue?.type).toBe('image/jpeg');
    expect(lue?.octets.byteLength).toBe(4);
    expect(appels[0]!.url).toBe('https://i.ytimg.com/vi/aaaaaaaaaaa/hqdefault.jpg');
    expect(appels[0]!.init.redirect).toBe('error');
    expect(await lireMiniature('aaaaaaaaaaa', 'hqdefault', image('text/html'))).toBeNull();
    expect(await lireMiniature('aaaaaaaaaaa', 'hqdefault', image('image/jpeg', 700_000))).toBeNull();
    expect(await lireMiniature('aaaaaaaaaaa', '../secret', image('image/jpeg'))).toBeNull();
    expect(await lireMiniature('trop-court', 'hqdefault', image('image/jpeg'))).toBeNull();
    expect(await lireMiniature('aaaaaaaaaaa', 'hqdefault', async () => { throw new TypeError('fetch failed'); })).toBeNull();
    expect(appels.length).toBe(3);
  });

  it('rubrique : une vidéo par chaîne, par date ou par vues des sept derniers jours', () => {
    const maintenant = new Date('2026-12-04T12:00:00Z');
    const toutes = [
      v('openai00001', 'OpenAI', '2026-12-04T08:00:00Z', 900), v('openai00002', 'OpenAI', '2026-12-03T08:00:00Z', 5000),
      v('openai00003', 'OpenAI', '2026-11-20T08:00:00Z', 90_000), v('anthropic01', 'Anthropic', '2026-12-02T08:00:00Z', 7000),
      v('fireship001', 'Fireship', '2026-12-04T10:00:00Z'),
    ];
    expect(videosAMontrer(toutes, 'recentes', null, maintenant).map((x) => x.id)).toEqual(['fireship001', 'openai00001', 'anthropic01']);
    // Par vues : la vidéo de plus de sept jours et celle sans chiffre lu n'entrent pas ; une seule par chaîne.
    expect(videosAMontrer(toutes, 'vues', null, maintenant).map((x) => x.id)).toEqual(['anthropic01', 'openai00002']);
    const openai = chaineDe('openai');
    expect(openai?.nom).toBe('OpenAI');
    expect(chaineDe('@OpenAI')).toBe(openai);
    expect(chaineDe('inconnue')).toBeNull();
    expect(videosAMontrer(toutes, 'recentes', openai, maintenant).map((x) => x.id)).toEqual(['openai00001', 'openai00002', 'openai00003']);
    expect(videosAMontrer(toutes, 'vues', openai, maintenant).map((x) => x.id)).toEqual(['openai00002', 'openai00001']);
  });

  it('API v1 (/api/v1/videos) : les deux listes de la rubrique, au format du contrat, miniatures servies par le site', () => {
    const maintenant = new Date('2026-12-04T12:00:00Z');
    const toutes = [v('openai00001', 'OpenAI', '2026-12-04T08:00:00Z', 900), v('anthropic01', 'Anthropic', '2026-12-02T08:00:00Z', 7000), v('fireship001', 'Fireship', '2026-12-04T10:00:00Z')];
    const r = reponseVideos(toutes, maintenant);
    expect(ReponseVideos.parse(r)).toEqual(r);
    expect(r.recentes.map((x) => x.id)).toEqual(videosAMontrer(toutes, 'recentes', null, maintenant).map((x) => x.id));
    expect(r.plus_vues.map((x) => x.id)).toEqual(['anthropic01', 'openai00001']);
    for (const x of r.recentes) expect(x.miniature === null || x.miniature.startsWith(`/medias/yt/${x.id}/`)).toBe(true);
    // Sans vidéo lue (pas de clé, ou échec) : deux listes vides, jamais d'erreur.
    expect(reponseVideos([], maintenant)).toEqual({ recentes: [], plus_vues: [] });
    const beaucoup = Array.from({ length: 30 }, (_, i) => v(`chaine${String(i).padStart(5, '0')}`, `Chaîne ${i}`, '2026-12-04T08:00:00Z', 100 + i));
    expect(reponseVideos(beaucoup, maintenant).recentes.length).toBeLessThanOrEqual(VIDEOS_API);
  });
});

describe('ageRelatif', () => {
  const maintenant = new Date('2026-12-03T12:00:00Z');
  // Intl sépare le nombre de l'unité par une espace insécable : le test compare avec des espaces simples.
  const age = (iso: string, locale: string) => ageRelatif(iso, maintenant, locale)?.replace(/[\u00a0\u202f]/g, ' ') ?? null;
  it('compte en minutes, en heures jusqu’à 48 h, puis en jours', () => {
    expect(age('2026-12-03T11:30:00Z', 'fr-FR')).toBe('il y a 30 min');
    expect(age('2026-12-03T04:00:00Z', 'fr-FR')).toBe('il y a 8 h');
    expect(age('2026-12-01T13:00:00Z', 'fr-FR')).toBe('il y a 47 h');
    expect(age('2026-11-30T12:00:00Z', 'fr-FR')).toBe('il y a 3 j');
    expect(age('2026-12-03T04:00:00Z', 'en-US')).toBe('8 hr. ago');
  });
  it('rend null pour une date illisible ou future', () => {
    expect(ageRelatif('bientôt', maintenant, 'fr-FR')).toBeNull();
    expect(ageRelatif('2026-12-04T00:00:00Z', maintenant, 'fr-FR')).toBeNull();
  });
});
