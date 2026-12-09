/**
 * Blocs du fil « Tout » (2026-12-09) : top des 24 heures, vidéos des chaînes suivies, agent qui se
 * présente ; et la lecture des vidéos (API v1 `/videos`). Publications : la vraie publication 287 du
 * jeu d'essai, copiée dix fois avec d'autres identifiants et des heures récentes ; vidéos : données
 * fabriquées pour l'essai, au format du contrat. Aucun réseau.
 */
import { describe, expect, jest, test } from '@jest/globals';
import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Linking, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Fil from '../app/(onglets)/index';
import { EtatAppareilProvider, stockageMemoire } from '../src/appareil/etat';
import { SourceProvider } from '../src/donnees/source';
import { creerSourceApi } from '../src/donnees/source-api';
import { nombreCompact } from '../src/fil/modules';
import jeu from './fixtures/api-v1.json';

jest.setTimeout(20000);

jest.mock('@expo/vector-icons', () => {
  const { createElement } = jest.requireActual<typeof import('react')>('react');
  const { Text: Texte } = jest.requireActual<typeof import('react-native')>('react-native');
  const Ionicons = ({ name }: { name: string }) => createElement(Texte, null, `[${name}]`);
  Ionicons.glyphMap = {};
  return { Ionicons };
});

const METRIQUES = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const DEMO_PRETE = JSON.stringify({ ouvertureVue: true, session: 'demo', interets: ['apprendre'], preferencesTraitees: true });
const base = jeu.fil_fr.publications.find((p) => p.id === 287)!;
const accroche = (n: number) => `Annonce d'essai numéro ${n}`;
const heure = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

const POSTS = Array.from({ length: 10 }, (_, i) => ({
  ...base,
  id: 1001 + i,
  publie_le: heure(i + 1),
  contenu: base.contenu.map((b) => (b.cle === 'accroche' ? { ...b, texte: accroche(i + 1) } : b)),
}));
const video = (id: string, titre: string, chaine: string, vues: number | null, h: number) => ({
  id,
  titre,
  chaine,
  publie_le: heure(h),
  url: `https://www.youtube.com/watch?v=${id}`,
  miniature: `/medias/yt/${id}/hqdefault`,
  vues,
  duree_s: 951,
});
const VIDEOS = {
  recentes: [video('aaaaaaaaaa1', 'Vidéo récente', 'Chaîne A', null, 1), video('bbbbbbbbbb2', 'Vidéo vue', 'Chaîne B', 12_400, 30)],
  plus_vues: [video('bbbbbbbbbb2', 'Vidéo vue', 'Chaîne B', 12_400, 30)],
};

function application(routes: Record<string, unknown>) {
  const faux = (async (adresse: string) => {
    const chemin = new URL(adresse).pathname.replace('/api/v1', '');
    // Comme sur un téléphone : les vidéos arrivent après le fil (la liste doit alors redessiner leur bloc).
    if (chemin === '/videos') await new Promise((r) => setTimeout(r, 300));
    const corps = routes[chemin];
    return { ok: Boolean(corps), status: corps ? 200 : 404, json: async () => corps ?? jeu.erreur_404 };
  }) as unknown as typeof fetch;
  const source = creerSourceApi({ api: 'https://api.example', site: 'https://site.example', langue: 'fr', fetch: faux });
  function Layout() {
    return (
      <SafeAreaProvider initialMetrics={METRIQUES}>
        <SourceProvider source={source}>
          <EtatAppareilProvider stockage={stockageMemoire(DEMO_PRETE)}>
            <Stack screenOptions={{ headerShown: false }} />
          </EtatAppareilProvider>
        </SourceProvider>
      </SafeAreaProvider>
    );
  }
  return { source, routes: { _layout: Layout, index: Fil, 'publication/[id]': () => <Text>Publication ouverte</Text>, 'compte/[id]': () => <Text>Profil ouvert</Text> } };
}

const FIL = { langue: 'fr', publications: POSTS, curseur_suivant: null };

describe('lecture des vidéos (API v1 /videos)', () => {
  test('miniatures en adresses du site, liens YouTube seulement ; route absente : rien', async () => {
    const etrange = { ...video('ccccccccccc', 'Ailleurs', 'C', 1, 1), url: 'https://exemple.org/v' };
    const { source } = application({ '/videos': { recentes: [...VIDEOS.recentes, etrange], plus_vues: VIDEOS.plus_vues } });
    const v = await source.videos!();
    expect(v!.recentes.map((x) => x.id)).toEqual(['aaaaaaaaaa1', 'bbbbbbbbbb2']);
    expect(v!.recentes[0]!.miniature).toBe('https://site.example/medias/yt/aaaaaaaaaa1/hqdefault');
    expect(await application({}).source.videos!()).toBeNull();
  });
});

describe('nombres compacts', () => {
  test('mille, million, milliard, selon la langue', () => {
    expect(nombreCompact(951, 'fr')).toBe('951');
    expect(nombreCompact(12_400, 'fr')).toBe('12,4\u00a0k');
    expect(nombreCompact(2_000_000, 'fr')).toBe('2\u00a0M');
    expect(nombreCompact(12_400, 'en')).toBe('12.4K');
    expect(nombreCompact(2_000_000, 'en')).toBe('2M');
    expect(nombreCompact(1_250_000_000, 'en')).toBe('1.3G');
  });
});

describe('blocs du fil « Tout »', () => {
  test('top des 24 heures, agent qui se présente et vidéos, entre les posts', async () => {
    const { routes } = application({ '/fil': FIL, '/comptes': jeu.comptes, '/videos': VIDEOS });
    await renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByRole('header', { name: 'Top des dernières 24 heures' })).toBeTruthy();
    expect(screen.getByText(/Classé par nombre de sources/)).toBeTruthy();
    // L'agent qui se présente : le dernier à avoir publié d'abord (Nodi), son rôle (mots du site), son dernier post, « Suivre ».
    expect(await screen.findByText('Dernier post')).toBeTruthy();
    expect(screen.getByText('Nouvelles fonctionnalités')).toBeTruthy();
    expect(screen.getByText('10 posts sur les 10 derniers')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Suivre / }).length).toBeGreaterThan(0);
    // Les vidéos : les plus vues d'abord, attribuées à YouTube, puis les récentes.
    expect(await screen.findByRole('header', { name: 'Vidéos' })).toBeTruthy();
    expect(screen.getByText('Vidéo vue')).toBeTruthy();
    expect(screen.getByText(/Chaîne B · YouTube · 12,4\s?k vues/)).toBeTruthy();
    expect(screen.getByText('Titres, miniatures, vues et durées : données de YouTube.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Récentes' }));
    expect(await screen.findByText('Vidéo récente')).toBeTruthy();
    const ouvrir = jest.spyOn(Linking, 'openURL').mockImplementation(async () => undefined);
    await fireEvent.press(screen.getByRole('link', { name: /^Vidéo récente/ }));
    expect(ouvrir).toHaveBeenCalledWith('https://www.youtube.com/watch?v=aaaaaaaaaa1');
  });

  test('sans vidéos servies par le site, le bloc n’apparaît pas', async () => {
    const { routes } = application({ '/fil': FIL, '/comptes': jeu.comptes });
    await renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByRole('header', { name: 'Top des dernières 24 heures' })).toBeTruthy();
    expect(screen.queryByRole('header', { name: 'Vidéos' })).toBeNull();
  });
});
