import { describe, expect, jest, test } from '@jest/globals';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Bienvenue from '../app/bienvenue';
import Profil from '../app/compte/[id]';
import Creer from '../app/creer';
import Notifications from '../app/notifications';
import OngletsLayout from '../app/(onglets)/_layout';
import Fil from '../app/(onglets)/index';
import Messages from '../app/(onglets)/messages';
import MonProfil from '../app/(onglets)/profil';
import Explorer from '../app/(onglets)/explorer';
import Reglages from '../app/reglages';
import Relations from '../app/relations';
import Preferences from '../app/preferences';
import PagePublication from '../app/publication/[id]';
import Recherche from '../app/recherche';
import { EtatAppareilProvider, stockageMemoire } from '../src/appareil/etat';
import { SourceProvider } from '../src/donnees/source';
import { creerSourceExemples } from '../src/donnees/source-exemples';
import { Navigation } from '../src/navigation';

jest.setTimeout(20000);

jest.mock('expo-haptics', () => ({ selectionAsync: jest.fn(async () => undefined) }));
jest.mock('@expo/vector-icons', () => {
  const { createElement } = jest.requireActual<typeof import('react')>('react');
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  const Ionicons = ({ name }: { name: string }) => createElement(Text, null, `[${name}]`);
  Ionicons.glyphMap = {};
  return { Ionicons };
});

const METRIQUES = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const DEMO_PRETE = JSON.stringify({ ouvertureVue: true, session: 'demo', interets: ['apprendre'], preferencesTraitees: true });

function application(stockage = stockageMemoire()) {
  const source = creerSourceExemples();
  function Racine() {
    return (
      <SafeAreaProvider initialMetrics={METRIQUES}>
        <SourceProvider source={source}>
          <EtatAppareilProvider stockage={stockage}>
            <Navigation avecOuverture={false} />
          </EtatAppareilProvider>
        </SourceProvider>
      </SafeAreaProvider>
    );
  }
  return {
    stockage,
    routes: {
      _layout: Racine,
      bienvenue: Bienvenue,
      preferences: Preferences,
      '(onglets)/_layout': OngletsLayout,
      '(onglets)/index': Fil,
      '(onglets)/explorer': Explorer,
      '(onglets)/messages': Messages,
      '(onglets)/profil': MonProfil,
      recherche: Recherche,
      'publication/[id]': PagePublication,
      'compte/[id]': Profil,
      relations: Relations,
      reglages: Reglages,
      notifications: Notifications,
      creer: Creer,
    },
  };
}

describe('accueil', () => {
  test('sans session : « Bienvenue », connexions signalées discrètement, aucune mention technique', async () => {
    const { routes } = application();
    await renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByText('Bienvenue sur Curation\u00a0AI')).toBeTruthy();
    for (const libelle of ['Continuer avec Google', 'Continuer avec Apple', 'S’inscrire ou se connecter par e-mail']) {
      expect(screen.getByLabelText(libelle)).toBeTruthy();
    }
    expect(screen.getAllByText('Bientôt')).toHaveLength(3);
    expect(screen.queryByText(/\bP\d+\b|jalon/i)).toBeNull();

    await fireEvent.press(screen.getByLabelText('Continuer avec Google'));
    expect(screen.getByText('La connexion n’est pas encore ouverte. Elle arrive bientôt.')).toBeTruthy();
    expect(screen.queryByText('Qu’aimeriez-vous faire ici\u00a0?')).toBeNull();
  });
});

describe('parcours accueil → préférences → fil', () => {
  test('démonstration, choix multiples, puis fil', async () => {
    const { routes, stockage } = application();
    await renderRouter(routes, { initialUrl: '/' });
    await fireEvent.press(await screen.findByLabelText('Essayer la démonstration'));
    expect(await screen.findByText('Qu’aimeriez-vous faire ici\u00a0?')).toBeTruthy();

    expect(screen.getByRole('button', { name: 'Continuer' }).props.accessibilityState?.disabled).toBe(true);
    await fireEvent.press(screen.getByLabelText('Design et motion design'));
    await fireEvent.press(screen.getByLabelText('Apprendre'));
    expect(screen.getByLabelText('Apprendre').props.accessibilityState?.checked).toBe(true);
    await fireEvent.press(screen.getByText('Continuer'));

    expect(await screen.findByText('Pour toi')).toBeTruthy();
    expect(screen.getByText('Abonnements')).toBeTruthy();
    expect((await screen.findAllByLabelText('Exemple')).length).toBeGreaterThan(0);
    expect(JSON.parse(stockage.contenu() ?? '{}')).toMatchObject({ session: 'demo', interets: ['design-motion', 'apprendre'], preferencesTraitees: true });
  });

  test('l’étape peut être passée', async () => {
    const { routes, stockage } = application();
    await renderRouter(routes, { initialUrl: '/' });
    await fireEvent.press(await screen.findByLabelText('Essayer la démonstration'));
    await fireEvent.press(await screen.findByText('Passer'));
    expect(await screen.findByText('Pour toi')).toBeTruthy();
    expect(JSON.parse(stockage.contenu() ?? '{}')).toMatchObject({ interets: [], preferencesTraitees: true });
  });
});

describe('navigation', () => {
  test('en-tête : recherche et réglages ; barre du bas : accueil, Explorer, « + », messages, profil', async () => {
    const { routes } = application(stockageMemoire(DEMO_PRETE));
    await renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByLabelText('Rechercher une publication')).toBeTruthy();
    expect(screen.getByLabelText('Réglages')).toBeTruthy();
    expect(screen.queryByLabelText('Notifications')).toBeNull(); // la cloche a laissé sa place aux réglages
    expect(screen.getByLabelText('Créer une publication')).toBeTruthy();
    expect(screen.getAllByRole('tab').map((o) => o.props.accessibilityLabel).filter(Boolean)).toEqual(['Fil', 'Explorer', 'Messages', 'Mon profil']);

    await fireEvent.press(screen.getByText('Abonnements'));
    expect(await screen.findByText('Vos abonnements')).toBeTruthy();
  });

  test('onglets : Explorer cherche sans quitter la barre du bas ; Messages réunit conversations et groupes ; Profil suggère les comptes', async () => {
    const { routes } = application(stockageMemoire(DEMO_PRETE));
    await renderRouter(routes, { initialUrl: '/' });
    await fireEvent.press(await screen.findByRole('tab', { name: 'Explorer' }));
    expect(screen).toHavePathname('/explorer');
    expect(await screen.findByRole('header', { name: 'Explorer' })).toBeTruthy();
    expect(screen.queryByText('Bientôt')).toBeNull();
    // Ni retour ni clavier d'office dans un onglet ; la barre du bas reste là.
    expect(screen.queryByLabelText('Retour au fil')).toBeNull();
    expect(screen.getByTestId('champ-recherche').props.autoFocus).toBe(false);
    expect(screen.getAllByRole('tab')).toHaveLength(4);
    await fireEvent.changeText(screen.getByTestId('champ-recherche'), 'securite');
    expect((await screen.findAllByText(/pour «/)).length).toBeGreaterThan(0);

    await fireEvent.press(screen.getByRole('tab', { name: 'Messages' }));
    expect(await screen.findByText('Vos conversations')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Groupes' }));
    expect(await screen.findByText('Échanger par thème')).toBeTruthy();

    await fireEvent.press(screen.getByRole('tab', { name: 'Mon profil' }));
    expect(await screen.findByText('Comptes à découvrir')).toBeTruthy();
    expect(screen.queryByText('Personnes')).toBeNull(); // pas de catégories séparées
    expect(screen.getAllByText('· IA')).toHaveLength(6); // mention discrète
    for (const nom of ['Nodi', 'Repo', 'Pyxo', 'Mova', 'Pulse', 'Radar']) expect(screen.getByText(nom)).toBeTruthy();
    expect(screen.queryByText(/\d+ abonné/)).toBeNull(); // aucun compteur
  });

  test('« j’aime » : un bouton par post, gardé sur l’appareil, sans compteur', async () => {
    const { routes, stockage } = application(stockageMemoire(DEMO_PRETE));
    await renderRouter(routes, { initialUrl: '/' });
    const boutons = await screen.findAllByLabelText('J’aime');
    expect(boutons).toHaveLength(9);
    expect(boutons[0]?.props.accessibilityState?.selected).toBe(false);
    await fireEvent.press(boutons[0]!);
    expect(screen.getAllByLabelText('J’aime')[0]?.props.accessibilityState?.selected).toBe(true);
    expect(JSON.parse(stockage.contenu() ?? '{}').jaimes).toHaveLength(1);
    // Aucun compteur : le libellé du bouton reste « J’aime », sans nombre.
    expect(screen.queryByLabelText(/J’aime.*\d/)).toBeNull();
  });

  test('réglages : catégories, mode sombre gardé sur l’appareil', async () => {
    const { routes, stockage } = application(stockageMemoire(DEMO_PRETE));
    await renderRouter(routes, { initialUrl: '/reglages' });
    for (const categorie of ['Votre compte', 'Sécurité', 'Notifications', 'Affichage', 'Langue', 'Centres d’intérêt', 'Centre d’aide']) {
      expect(await screen.findByText(categorie)).toBeTruthy();
    }
    await fireEvent.press(screen.getByLabelText('Sombre'));
    expect(screen.getByLabelText('Sombre').props.accessibilityState?.checked).toBe(true);
    expect(JSON.parse(stockage.contenu() ?? '{}')).toMatchObject({ affichage: 'sombre', affichageChoisi: true });
  });

  test('réglages : modifier ses choix, puis quitter la démonstration', async () => {
    const { routes, stockage } = application(stockageMemoire(DEMO_PRETE));
    await renderRouter(routes, { initialUrl: '/reglages' });
    expect(await screen.findByText('Apprendre')).toBeTruthy();
    await fireEvent.press(screen.getByText('Modifier'));
    expect(await screen.findByText('Enregistrer')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Suivre les nouveautés IA'));
    await fireEvent.press(screen.getByText('Enregistrer'));
    expect(JSON.parse(stockage.contenu() ?? '{}').interets).toEqual(['apprendre', 'nouveautes-ia']);

    await fireEvent.press(await screen.findByText('Quitter la démonstration'));
    expect(await screen.findByText('Bienvenue sur Curation\u00a0AI')).toBeTruthy();
  });

  test('la recherche de M1 reste accessible depuis le fil', async () => {
    const { routes } = application(stockageMemoire(DEMO_PRETE));
    await renderRouter(routes, { initialUrl: '/' });
    await fireEvent.press(await screen.findByLabelText('Rechercher une publication'));
    expect(screen).toHavePathname('/recherche');
    expect(await screen.findByText('Retrouver une publication')).toBeTruthy();
  });
});

describe('navigation partout (M3)', () => {
  test('chaque onglet garde la recherche et les réglages', async () => {
    const { routes } = application(stockageMemoire(DEMO_PRETE));
    await renderRouter(routes, { initialUrl: '/' });
    for (const onglet of ['Messages', 'Mon profil']) {
      await fireEvent.press(await screen.findByRole('tab', { name: onglet }));
      expect(await screen.findByLabelText('Rechercher une publication')).toBeTruthy();
      expect(screen.getByLabelText('Réglages')).toBeTruthy();
    }
    // Explorer est lui-même la recherche : le champ remplace la pilule.
    await fireEvent.press(screen.getByRole('tab', { name: 'Explorer' }));
    expect(await screen.findByTestId('champ-recherche')).toBeTruthy();
    expect(screen.getByLabelText('Réglages')).toBeTruthy();
  });

  test('Mon profil mène aux Abonnés, sans compteur', async () => {
    const { routes } = application(stockageMemoire(DEMO_PRETE));
    await renderRouter(routes, { initialUrl: '/profil' });
    expect(await screen.findByText('Abonnements')).toBeTruthy();
    expect(screen.queryByText(/\d+ abonné/)).toBeNull();
    await fireEvent.press(screen.getByText('Abonnés'));
    expect(await screen.findByText('Personne ne vous suit pour l’instant.')).toBeTruthy();
  });
});

describe('« Pour toi » (M3)', () => {
  test('les centres d’intérêt choisis passent en tête, sans rien retirer', async () => {
    const design = JSON.stringify({ ...JSON.parse(DEMO_PRETE), interets: ['design-motion'] });
    const { routes } = application(stockageMemoire(design));
    await renderRouter(routes, { initialUrl: '/' });
    const cartes = await screen.findAllByLabelText(/^Exemple\. /);
    expect(cartes[0]?.props.accessibilityLabel).toBe('Exemple. GitHub Copilot génère et modifie des images depuis le chat, en préversion publique');
    expect(cartes).toHaveLength(9);
  });
});

describe('langues (M3)', () => {
  test('choisir l’anglais change les textes tout de suite et le garde sur l’appareil', async () => {
    const { routes, stockage } = application(stockageMemoire(DEMO_PRETE));
    await renderRouter(routes, { initialUrl: '/reglages' });
    expect(await screen.findByLabelText('Langue de l’appareil (Français)')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('English'));
    expect(await screen.findByText('Settings')).toBeTruthy();
    expect(screen.getByLabelText('English').props.accessibilityState?.checked).toBe(true);
    expect(JSON.parse(stockage.contenu() ?? '{}').langue).toBe('en');
    // Pas de changement de sens entre le français et l'anglais : aucun redémarrage annoncé.
    expect(screen.queryByText(/next time you open the app/)).toBeNull();
  });

  test('langue gardée : le fil s’ouvre en hébreu ; le sens de lecture change au prochain lancement', async () => {
    const enHebreu = JSON.stringify({ ...JSON.parse(DEMO_PRETE), langue: 'he' });
    const { routes } = application(stockageMemoire(enHebreu));
    await renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByText('בשבילך')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'הפרופיל שלי' })).toBeTruthy();
    // Contenu des exemples : reste dans sa langue d'origine (français), signalé « Exemple » dans la langue de l'interface.
    expect(screen.getAllByLabelText('דוגמה').length).toBeGreaterThan(0);

    await fireEvent.press(screen.getByLabelText('הגדרות'));
    expect(await screen.findByText('כיוון הקריאה יתעדכן בפתיחה הבאה של האפליקציה.')).toBeTruthy();
  });

  test('revenir à la langue de l’appareil, et la langue survit à la sortie de la démonstration', async () => {
    const enAnglais = JSON.stringify({ ...JSON.parse(DEMO_PRETE), langue: 'en' });
    const { routes, stockage } = application(stockageMemoire(enAnglais));
    await renderRouter(routes, { initialUrl: '/reglages' });
    await fireEvent.press(await screen.findByText('Leave the demo'));
    expect(await screen.findByText('Welcome to Curation\u00a0AI')).toBeTruthy();
    expect(JSON.parse(stockage.contenu() ?? '{}')).toMatchObject({ session: null, langue: 'en' });
  });
});
