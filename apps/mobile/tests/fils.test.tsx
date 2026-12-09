/**
 * Accueil avec la source réelle : fils « Pour vous · Tout · Enregistrés », « Enregistrer »,
 * « Suivre » et notifications (2026-12-09, règles du site). Réponses de l'API relevées le
 * 2026-11-17 (tests/fixtures/api-v1.json), avec des heures de mise en ligne ajoutées pour l'essai.
 * Aucun réseau : `fetch` est remplacé par une table de routes ; l'appareil, par une mémoire.
 */
import { describe, expect, jest, test } from '@jest/globals';
import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Notifications from '../app/notifications';
import Fil from '../app/(onglets)/index';
import { EtatAppareilProvider, stockageMemoire } from '../src/appareil/etat';
import { SourceProvider } from '../src/donnees/source';
import { creerSourceApi } from '../src/donnees/source-api';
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
const accroche = (id: number) => jeu.fil_fr.publications.find((p) => p.id === id)!.contenu.find((b) => b.cle === 'accroche')!.texte;

function application(stockage = stockageMemoire(DEMO_PRETE)) {
  // Mis en ligne il y a 1 à 3 heures : récents, donc « nouveaux » pour une première ouverture des notifications.
  const fil = { ...jeu.fil_fr, curseur_suivant: null, publications: jeu.fil_fr.publications.map((p, i) => ({ ...p, publie_le: new Date(Date.now() - (i + 1) * 3_600_000).toISOString() })) };
  const routes: Record<string, unknown> = { '/fil': fil, '/comptes': jeu.comptes };
  const faux = (async (adresse: string) => {
    const corps = routes[new URL(adresse).pathname.replace('/api/v1', '')];
    return { ok: Boolean(corps), status: corps ? 200 : 404, json: async () => corps ?? jeu.erreur_404 };
  }) as unknown as typeof fetch;
  const source = creerSourceApi({ api: 'https://api.example', site: 'https://site.example', langue: 'fr', fetch: faux });
  function Layout() {
    return (
      <SafeAreaProvider initialMetrics={METRIQUES}>
        <SourceProvider source={source}>
          <EtatAppareilProvider stockage={stockage}>
            <Stack screenOptions={{ headerShown: false }} />
          </EtatAppareilProvider>
        </SourceProvider>
      </SafeAreaProvider>
    );
  }
  return {
    stockage,
    routes: { _layout: Layout, index: Fil, notifications: Notifications, 'publication/[id]': () => <Text>Publication ouverte</Text>, 'compte/[id]': () => <Text>Profil ouvert</Text> },
  };
}

const garde = (stockage: { contenu(): string | null }) => JSON.parse(stockage.contenu() ?? '{}');

describe('fils personnalisés sur l’accueil', () => {
  test('trois fils, « Tout » par défaut ; « Enregistrer » range le post dans « Enregistrés »', async () => {
    const { routes, stockage } = application();
    await renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByText(accroche(287))).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Tout' }).props.accessibilityState).toMatchObject({ selected: true });

    await fireEvent.press(screen.getByRole('tab', { name: 'Enregistrés' }));
    expect(await screen.findByText('Aucun post enregistré')).toBeTruthy();

    await fireEvent.press(screen.getByRole('tab', { name: 'Tout' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Enregistrer' }));
    expect(garde(stockage).gardes).toEqual(['287']);
    expect(screen.getByRole('button', { name: 'Enregistrer' }).props.accessibilityState).toMatchObject({ selected: true });

    await fireEvent.press(screen.getByRole('tab', { name: 'Enregistrés' }));
    expect(await screen.findByText(accroche(287))).toBeTruthy();
    expect(garde(stockage).fil).toBe('gardes');
  });

  test('« Pour vous » : suivre un agent compose le fil, chaque post dit pourquoi il est là', async () => {
    const { routes, stockage } = application();
    await renderRouter(routes, { initialUrl: '/' });
    await fireEvent.press(await screen.findByRole('tab', { name: 'Pour vous' }));
    expect(await screen.findByRole('header', { name: 'Ce que vous suivez' })).toBeTruthy();
    expect(screen.queryByText(accroche(311))).toBeNull();

    await fireEvent.press(await screen.findByRole('checkbox', { name: 'Suivre Repo' }));
    expect(garde(stockage).suivis.agents).toEqual(['repo']);
    expect(await screen.findByText(accroche(311))).toBeTruthy();
    expect(screen.getByText(accroche(293))).toBeTruthy();
    expect(screen.getAllByText('Vous suivez Repo')).toHaveLength(2);
    // Le post de Nodi, non suivi, n'y est pas.
    expect(screen.queryByText(accroche(287))).toBeNull();
  });

  test('notifications : les nouveautés de ce que l’on suit, puis plus rien de neuf', async () => {
    const stockage = stockageMemoire(JSON.stringify({ ...JSON.parse(DEMO_PRETE), suivis: { agents: ['nodi'], entreprises: [], themes: [] } }));
    const { routes } = application(stockage);
    await renderRouter(routes, { initialUrl: '/' });
    // Sur l'accueil, l'entrée des notifications : le post de Nodi est nouveau.
    await fireEvent.press(await screen.findByRole('button', { name: /^Notifications\. 1 nouveauté/ }));
    expect(screen).toHavePathname('/notifications');
    expect(await screen.findByText('Vous suivez Nodi')).toBeTruthy();
    expect(screen.getByText(accroche(287))).toBeTruthy();
    expect(garde(stockage).notifsVuesLe).toEqual(expect.any(String));
  });

  test('notifications sans rien suivre : une invitation à suivre, rien n’est noté', async () => {
    const { routes, stockage } = application();
    await renderRouter(routes, { initialUrl: '/notifications' });
    expect(await screen.findByText('Suivez un agent : ses nouveaux posts s’afficheront ici.')).toBeTruthy();
    expect(await screen.findByRole('checkbox', { name: 'Suivre Nodi' })).toBeTruthy();
    expect(garde(stockage).notifsVuesLe ?? null).toBeNull();
  });
});
