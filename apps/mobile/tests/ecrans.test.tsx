import { describe, expect, jest, test } from '@jest/globals';
import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Share } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Profil from '../app/compte/[id]';
import Fil from '../app/(onglets)/index';
import PagePublication from '../app/publication/[id]';
import Recherche from '../app/recherche';
import { SourceProvider, type SourceDeDonnees } from '../src/donnees/source';
import { creerSourceExemples } from '../src/donnees/source-exemples';
import { fr } from '../src/textes/fr';

const { guillemets } = fr.commun;

jest.setTimeout(15000);

// Sous Jest, la police d'icônes ne peut pas être chargée (registre des fichiers absent) :
// chaque icône est remplacée par son nom, ce qui ne change rien au comportement testé.
jest.mock('@expo/vector-icons', () => {
  const { createElement } = jest.requireActual<typeof import('react')>('react');
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  const Ionicons = ({ name }: { name: string }) => createElement(Text, null, `[${name}]`);
  Ionicons.glyphMap = {};
  return { Ionicons };
});

const METRIQUES = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

function ecrans(source: SourceDeDonnees = creerSourceExemples()) {
  function Layout() {
    return (
      <SafeAreaProvider initialMetrics={METRIQUES}>
        <SourceProvider source={source}>
          <Stack screenOptions={{ headerShown: false }} />
        </SourceProvider>
      </SafeAreaProvider>
    );
  }
  return { _layout: Layout, index: Fil, recherche: Recherche, 'publication/[id]': PagePublication, 'compte/[id]': Profil };
}

describe('fil', () => {
  test('affiche les publications avec la mention « Exemple » et la mention IA', async () => {
    await renderRouter(ecrans(), { initialUrl: '/' });
    expect((await screen.findAllByLabelText('Exemple')).length).toBeGreaterThan(0);
    expect(screen.queryByText('Ce qui change dans l’IA et le dev')).toBeNull();
    expect(screen.getAllByText(/^Analyse IA à partir des sources — non testé par la plateforme/).length).toBeGreaterThan(0);
  });

  test('post façon X : « Voir plus » déplie sur place, sans pastilles de catégories', async () => {
    await renderRouter(ecrans(), { initialUrl: '/' });
    const voirPlus = await screen.findAllByText('Voir plus');
    expect(screen.queryByText('Ce qu’il apporte, selon son auteur')).toBeNull();
    await fireEvent.press(voirPlus[0]!);
    expect(await screen.findByText('Voir moins')).toBeTruthy();
    expect(screen.queryByText('projet GitHub')).toBeNull(); // catégories gardées en base, hors du fil (SPEC §6 bis)
  });

  test('commentaires : état vide honnête ; partager ouvre la feuille de partage du téléphone', async () => {
    const partage = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'dismissedAction', activityType: undefined });
    await renderRouter(ecrans(), { initialUrl: '/' });
    await fireEvent.press((await screen.findAllByText('Commentaires'))[0]!);
    expect(await screen.findByText('Aucun commentaire pour l’instant.')).toBeTruthy();
    await fireEvent.press(screen.getAllByText('Partager')[0]!);
    expect(partage).toHaveBeenCalledWith({ message: expect.stringContaining('earshot') });
  });

  test('la barre de recherche ouvre la recherche', async () => {
    await renderRouter(ecrans(), { initialUrl: '/' });
    await fireEvent.press(await screen.findByLabelText('Rechercher une publication'));
    expect(screen).toHavePathname('/recherche');
    expect(await screen.findByText('Retrouver une publication')).toBeTruthy();
  });
});

describe('recherche', () => {
  test('état vide : explication honnête et catégories présentes dans les exemples', async () => {
    await renderRouter(ecrans(), { initialUrl: '/recherche' });
    expect(await screen.findByText('Retrouver une publication')).toBeTruthy();
    expect(await screen.findByText('Catégories présentes dans les exemples')).toBeTruthy();
    expect(screen.getByLabelText('Rechercher « outil de développement »')).toBeTruthy();
    expect(screen.getByText(/Ce n’est pas une\s+recherche par le sens/)).toBeTruthy();
  });

  test('résultats : publication ouvrable, auteur, mention « Exemple », effacement', async () => {
    await renderRouter(ecrans(), { initialUrl: '/recherche' });
    const champ = await screen.findByTestId('champ-recherche');
    expect(champ.props.returnKeyType).toBe('search');
    expect(champ.props.autoFocus).toBe(true);

    await fireEvent.changeText(champ, 'securite');
    expect(await screen.findByText(`1 publication d’exemple pour ${guillemets('securite')}`)).toBeTruthy();
    expect(screen.getByLabelText(/^Exemple\. Une extension de sécurité .* Par Pyxo\.$/)).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Effacer la saisie'));
    expect(await screen.findByText('Retrouver une publication')).toBeTruthy();

    await fireEvent.changeText(screen.getByTestId('champ-recherche'), 'securite');
    await fireEvent.press(await screen.findByLabelText(/^Exemple\. Une extension de sécurité/));
    expect(screen).toHavePathname('/publication/exemple-extension-securite-copilot');
    await fireEvent.press(await screen.findByText('Sources'));
    expect(await screen.findByText(/Exemple rédigé pour la maquette par Claude.Code/)).toBeTruthy();
  });

  test('termes proches affichés', async () => {
    await renderRouter(ecrans(), { initialUrl: '/recherche' });
    await fireEvent.changeText(await screen.findByTestId('champ-recherche'), 'code review');
    const note = await screen.findByTestId('termes-proches');
    expect(note).toBeTruthy();
    expect(screen.getByText(`Termes proches inclus : ${guillemets('code review')} ↔ ${guillemets('revue de code')}, ${guillemets('relecture de code')}`)).toBeTruthy();
  });

  test('aucun résultat : message clair et bouton pour effacer', async () => {
    await renderRouter(ecrans(), { initialUrl: '/recherche' });
    await fireEvent.changeText(await screen.findByTestId('champ-recherche'), 'Impeccable');
    expect(await screen.findByText(`Aucun résultat pour ${guillemets('Impeccable')}`)).toBeTruthy();
    expect(screen.getByText(/ne porte que sur les 9 publications d’exemple/)).toBeTruthy();
    await fireEvent.press(screen.getByText('Effacer la recherche'));
    expect(await screen.findByText('Retrouver une publication')).toBeTruthy();
  });

  test('la touche « Rechercher » lance la recherche sans attendre', async () => {
    await renderRouter(ecrans(), { initialUrl: '/recherche' });
    const champ = await screen.findByTestId('champ-recherche');
    await fireEvent.changeText(champ, 'gemini');
    await fireEvent(champ, 'submitEditing');
    expect(await screen.findByText(`1 publication d’exemple pour ${guillemets('gemini')}`)).toBeTruthy();
  });

  test('une catégorie suggérée lance la recherche', async () => {
    await renderRouter(ecrans(), { initialUrl: '/recherche' });
    await fireEvent.press(await screen.findByLabelText('Rechercher « assistant de code »'));
    expect(await screen.findByText(`3 publications d’exemple pour ${guillemets('assistant de code')}`)).toBeTruthy();
  });

  test('erreur de la source : message et nouvel essai', async () => {
    const base = creerSourceExemples();
    let echecs = 1;
    const fragile: SourceDeDonnees = {
      ...base,
      rechercher: async (q, o) => {
        if (echecs-- > 0) throw new Error('Réseau indisponible');
        return base.rechercher(q, o);
      },
    };
    await renderRouter(ecrans(fragile), { initialUrl: '/recherche' });
    await fireEvent.changeText(await screen.findByTestId('champ-recherche'), 'codex');
    expect(await screen.findByText('La recherche n’a pas abouti')).toBeTruthy();
    await fireEvent.press(screen.getByText('Réessayer'));
    expect(await screen.findByText(`1 publication d’exemple pour ${guillemets('codex')}`)).toBeTruthy();
  });
});

describe('publication et profil', () => {
  test('détail : sections, passages cités, sources et mention IA', async () => {
    await renderRouter(ecrans(), { initialUrl: '/publication/exemple-codex-cli-0-166-0' });
    // Le post en entier : les sections sont dépliées, sans « Voir plus ».
    expect(await screen.findByText('Nouveauté')).toBeTruthy();
    expect(screen.queryByText('Voir plus')).toBeNull();
    expect(screen.getByText(/^Analyse IA à partir des sources — non testé par la plateforme/)).toBeTruthy();
    // Citations, liens et origine derrière « Sources ».
    expect(screen.queryByText(/Passages? cités? de la source/)).toBeNull();
    await fireEvent.press(screen.getByText('Sources'));
    expect(screen.getAllByText(/Passages? cités? de la source/).length).toBeGreaterThan(0);
    expect(screen.getByText('Masquer les sources')).toBeTruthy();
  });

  test('projet : les mesures du dépôt restent en base, hors de l’affichage (SPEC §6 bis)', async () => {
    await renderRouter(ecrans(), { initialUrl: '/publication/projet-earshot?sources=1' });
    expect(await screen.findByText('Masquer les sources')).toBeTruthy(); // « Sources » ouvert depuis le fil
    expect(screen.queryByText('Étoiles cumulées')).toBeNull();
    expect(screen.queryByText('Non renseigné')).toBeNull();
  });

  test('publication introuvable', async () => {
    await renderRouter(ecrans(), { initialUrl: '/publication/nexiste-pas' });
    expect(await screen.findByText('Publication introuvable')).toBeTruthy();
  });

  test('profil avec publications', async () => {
    await renderRouter(ecrans(), { initialUrl: '/compte/nodi' });
    expect(await screen.findByText('2 publications d’exemple')).toBeTruthy();
    expect(screen.getByLabelText('Nom provisoire')).toBeTruthy();
  });

  test('profil sans publication', async () => {
    await renderRouter(ecrans(), { initialUrl: '/compte/pulse' });
    expect(await screen.findByText('Aucune publication d’exemple pour Pulse')).toBeTruthy();
  });
});
