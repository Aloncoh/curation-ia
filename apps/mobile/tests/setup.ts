/**
 * Préparation commune des tests (jest « setupFiles »).
 * - Stockage local : simulation officielle de @react-native-async-storage.
 * - Langue de l'appareil : français (expo-localization simulé).
 * - Reanimated et Worklets : simulations minimales du projet (tests/simulations/),
 *   les simulations officielles ne se chargeant pas avec ces versions (voir le fichier).
 *
 * Les deux modules sont chargés tout de suite : expo-router/testing-library déclare
 * ses propres simulations au moment de son import, et Jest garde le premier module chargé.
 */
import { jest } from '@jest/globals';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
// Langue de l'appareil simulée : français, pour que les écrans s'affichent comme avant M3.
// Les autres langues et la langue de secours sont testées dans tests/langues.test.tsx.
jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageCode: 'fr', languageTag: 'fr-FR', textDirection: 'ltr' }],
}));
jest.mock('react-native-reanimated', () => jest.requireActual('./simulations/reanimated'));
jest.mock('react-native-worklets', () => jest.requireActual('./simulations/worklets'));

require('react-native-reanimated');
require('react-native-worklets');
