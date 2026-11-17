/**
 * OUTIL DE DÉVELOPPEMENT (hors expérience) : affiche l'ouverture arrêtée à une
 * progression donnée, au-dessus de « Bienvenue », pour en capturer les images.
 * Exemple : /apercu-ouverture?t=0.5. Désactivé hors développement.
 */

import { Redirect, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MASCOTTE_BIENVENUE, Ouverture } from '../src/ouverture/Ouverture';
import Bienvenue from './bienvenue';

export default function ApercuOuverture() {
  const { t } = useLocalSearchParams<{ t?: string }>();
  const insets = useSafeAreaInsets();
  if (!__DEV__) return <Redirect href="/" />;
  const progression = Math.min(1, Math.max(0, Number(t ?? 0) || 0));
  return (
    <View style={{ flex: 1 }}>
      <Bienvenue />
      <Ouverture
        key={progression}
        abregee={false}
        progressionFigee={progression}
        cible={{ centreY: insets.top + MASCOTTE_BIENVENUE.haut + MASCOTTE_BIENVENUE.taille / 2, taille: MASCOTTE_BIENVENUE.taille }}
        onFin={() => undefined}
      />
    </View>
  );
}
