/**
 * Onglet Explorer avec la source réelle : le réseau du site (pilules d'entreprises, top des
 * dernières 24 heures) et la carte de post du site. Réponses de l'API relevées le
 * 2026-11-17 (tests/fixtures/api-v1.json), avec une heure de mise en ligne ajoutée pour l'essai.
 * Aucun réseau : `fetch` est remplacé par une table de routes.
 */
import { describe, expect, jest, test } from '@jest/globals';
import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SourceProvider } from '../src/donnees/source';
import { creerSourceApi } from '../src/donnees/source-api';
import { EcranExplorer } from '../src/recherche/ecran';
import jeu from './fixtures/api-v1.json';

jest.setTimeout(15000);

jest.mock('@expo/vector-icons', () => {
  const { createElement } = jest.requireActual<typeof import('react')>('react');
  const { Text: Texte } = jest.requireActual<typeof import('react-native')>('react-native');
  const Ionicons = ({ name }: { name: string }) => createElement(Texte, null, `[${name}]`);
  Ionicons.glyphMap = {};
  return { Ionicons };
});

const METRIQUES = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const accroche = (id: number) => jeu.fil_fr.publications.find((p) => p.id === id)!.contenu.find((b) => b.cle === 'accroche')!.texte;

/** Le fil du jeu d'essai ; la publication 287 (blog.google, trois sources) vient d'être mise en ligne. */
function application(filDisponible = true) {
  const fil = {
    ...jeu.fil_fr,
    publications: jeu.fil_fr.publications.map((p) => (p.id === 287 ? { ...p, publie_le: new Date(Date.now() - 3_600_000).toISOString() } : p)),
  };
  const routes: Record<string, unknown> = { '/fil': filDisponible ? fil : null, '/comptes': jeu.comptes };
  const faux = (async (adresse: string) => {
    const corps = routes[new URL(adresse).pathname.replace('/api/v1', '')];
    return { ok: Boolean(corps), status: corps ? 200 : 404, json: async () => corps ?? jeu.erreur_404 };
  }) as unknown as typeof fetch;
  const source = creerSourceApi({ api: 'https://api.example', site: 'https://site.example', langue: 'fr', fetch: faux });
  function Layout() {
    return (
      <SafeAreaProvider initialMetrics={METRIQUES}>
        <SourceProvider source={source}>
          <Stack screenOptions={{ headerShown: false }} />
        </SourceProvider>
      </SafeAreaProvider>
    );
  }
  return { _layout: Layout, index: () => <EcranExplorer dansOnglet />, 'publication/[id]': () => <Text>Publication ouverte</Text> };
}

describe('onglet Explorer, source réelle', () => {
  test('reprend le réseau du site : pilules d’entreprises, puis le top des dernières 24 heures en cartes', async () => {
    await renderRouter(application(), { initialUrl: '/' });
    expect(await screen.findByRole('header', { name: 'Top des dernières 24 heures' })).toBeTruthy();
    // La règle du classement est affichée, comme sur le site.
    expect(screen.getByText(/Classé par nombre de sources/)).toBeTruthy();
    // Une seule publication a moins de 24 heures : sa carte dit combien de sources la rapportent.
    expect(screen.getByText(accroche(287))).toBeTruthy();
    expect(screen.getByText('3 sources')).toBeTruthy();
    for (const id of [311, 293]) expect(screen.queryByText(accroche(id))).toBeNull();
    expect(screen.getByRole('radio', { name: 'Toutes' }).props.accessibilityState).toMatchObject({ checked: true });
    // Ni page vide ni « Bientôt ».
    expect(screen.queryByText('Retrouver une publication')).toBeNull();
  });

  test('la carte suit celle du site : « Publié », étapes vérifiables, pilules, mention IA', async () => {
    await renderRouter(application(), { initialUrl: '/' });
    expect(await screen.findByText('✓ Publié')).toBeTruthy();
    expect(screen.getByText(/→ blog\.google/)).toBeTruthy();
    expect(screen.getByText(/retrouvées? mot pour mot/)).toBeTruthy();
    expect(screen.getByText(/→ passés/)).toBeTruthy();
    expect(screen.getByText('Voir le post')).toBeTruthy();
    expect(screen.getByText(/Analyse IA à partir des sources — non testé par la plateforme/)).toBeTruthy();
    // Dans le fil, pas de « Voir plus » : le texte entier est sur la page du post.
    expect(screen.queryByText('Voir plus')).toBeNull();
  });

  test('choisir une entreprise n’affiche que ses posts ; « Toutes » rend le top', async () => {
    await renderRouter(application(), { initialUrl: '/' });
    await fireEvent.press(await screen.findByRole('radio', { name: /^Google/ }));
    expect(await screen.findByText(/sur les 3 derniers/)).toBeTruthy();
    expect(screen.getByRole('radio', { name: /^Google/ }).props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByText(accroche(287))).toBeTruthy();
    expect(screen.queryByText('Top des dernières 24 heures')).toBeNull();
    expect(screen.queryByText('3 sources')).toBeNull();
    await fireEvent.press(screen.getByRole('radio', { name: 'Toutes' }));
    expect(await screen.findByText('Top des dernières 24 heures')).toBeTruthy();
    expect(screen.queryByText(/sur les 3 derniers/)).toBeNull();
  });

  test('« Voir le post » ouvre la publication', async () => {
    await renderRouter(application(), { initialUrl: '/' });
    await fireEvent.press(await screen.findByText('Voir le post'));
    expect(screen).toHavePathname('/publication/287');
  });

  test('fil indisponible : l’erreur est dite, avec un bouton pour réessayer', async () => {
    await renderRouter(application(false), { initialUrl: '/' });
    expect(await screen.findByText('Le fil n’a pas pu être chargé')).toBeTruthy();
    expect(screen.getByText('Réessayer')).toBeTruthy();
    expect(screen.queryByText('Top des dernières 24 heures')).toBeNull();
  });
});
