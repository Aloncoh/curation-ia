import { describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import jeu from '../fixtures/exemples.json';
import type { JeuExemples, Publication } from '../src/donnees/types';
import { boutonAffichable, destinationDe } from '../src/ressources/bouton';
import { Post } from '../src/ui/post';

jest.mock('@expo/vector-icons', () => {
  const { createElement } = jest.requireActual<typeof import('react')>('react');
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  const Ionicons = ({ name }: { name: string }) => createElement(Text, null, `[${name}]`);
  Ionicons.glyphMap = {};
  return { Ionicons };
});

// Adresse réelle, reprise de la maquette de la session principale (ressource « frontend-design », ADR 0011).
const DOSSIER = 'https://github.com/anthropics/skills/tree/main/skills/frontend-design';
const MAINTENANT = new Date('2026-11-03T10:00:00.000Z');

describe('bouton d’une ressource : règles de l’ADR 0011', () => {
  test('destination déduite de l’adresse, jamais « Installer » pour un dépôt GitHub', () => {
    expect(destinationDe('https://github.com/anthropics/skills')).toEqual({ destination: 'depot', cible: 'anthropics/skills' });
    expect(destinationDe(DOSSIER)?.destination).toBe('depot');
    expect(destinationDe('https://github.com/o/r/releases/tag/v1.0')?.destination).toBe('telechargement');
    expect(destinationDe('https://github.com/o/r/issues/3')).toBeNull();
  });

  test('refus : http, autre hôte, identifiants dans l’adresse, adresse invalide', () => {
    expect(destinationDe('http://github.com/o/r')).toBeNull();
    expect(destinationDe('https://gitlab.com/o/r')).toBeNull();
    expect(destinationDe('https://github.com.exemple.net/o/r')).toBeNull();
    expect(destinationDe('https://moi:secret@github.com/o/r')).toBeNull();
    expect(destinationDe('pas une adresse')).toBeNull();
  });

  test('vérification de moins de 7 jours exigée', () => {
    const base = { url: DOSSIER, libelle: 'Voir le dépôt' };
    expect(boutonAffichable({ ...base, verifieLe: '2026-11-02T20:03:55.510Z' }, MAINTENANT)?.destination).toBe('depot');
    expect(boutonAffichable({ ...base, verifieLe: '2026-10-26T09:00:00.000Z' }, MAINTENANT)).toBeNull();
    expect(boutonAffichable({ ...base, verifieLe: null }, MAINTENANT)).toBeNull();
    expect(boutonAffichable({ ...base, verifieLe: '2026-11-10T00:00:00.000Z' }, MAINTENANT)).toBeNull();
  });

  test('un libellé qui contredit la destination n’est jamais affiché', () => {
    expect(boutonAffichable({ url: DOSSIER, libelle: 'Installer', verifieLe: '2026-11-02T20:03:55.510Z' }, MAINTENANT)).toBeNull();
  });
});

describe('bouton dans un post du fil', () => {
  const publication = (jeu as JeuExemples).publications[0] as Publication;
  const element = (p: Publication) => ({ publication: p, auteur: null });

  test('vérifié récemment : « Voir le dépôt » ouvre l’adresse dans le navigateur', async () => {
    const ouvrir = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const avecBouton = { ...publication, bouton: { url: DOSSIER, libelle: 'Voir le dépôt', verifieLe: new Date().toISOString() } };
    await render(<Post element={element(avecBouton)} onOuvrir={() => undefined} onAuteur={() => undefined} />);
    await fireEvent.press(screen.getByText(/^Voir le dépôt/));
    expect(ouvrir).toHaveBeenCalledWith(DOSSIER);
    expect(screen.getByLabelText('Voir le dépôt : anthropics/skills (GitHub), s’ouvre dans le navigateur')).toBeTruthy();
  });

  test('sans vérification récente, ou sans bouton : rien n’est affiché', async () => {
    const perime = { ...publication, bouton: { url: DOSSIER, libelle: 'Voir le dépôt', verifieLe: '2020-01-01T00:00:00.000Z' } };
    await render(<Post element={element(perime)} onOuvrir={() => undefined} onAuteur={() => undefined} />);
    expect(screen.queryByText(/^Voir le dépôt/)).toBeNull();
    await render(<Post element={element(publication)} onOuvrir={() => undefined} onAuteur={() => undefined} />);
    expect(screen.queryByText(/^Voir le dépôt/)).toBeNull();
  });
});
