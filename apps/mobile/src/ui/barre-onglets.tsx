/**
 * Barre d'onglets à icônes, comme sur X : Fil, Reels, Relations, Groupes (libellés pour les
 * lecteurs d'écran). « Créer » est un bouton flottant (app/(onglets)/_layout.tsx).
 * Changer d'onglet n'est pas animé (des onglets sont des pairs, pas une profondeur) ;
 * une légère vibration le confirme sur téléphone.
 */

import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Textes } from '../textes/en';
import { useTextes } from '../textes/contexte';
import { useTheme } from './theme';

type Icone = keyof typeof Ionicons.glyphMap;
const ONGLETS: { nom: string; libelle: keyof Textes['onglets']; icone: Icone; iconeActive: Icone }[] = [
  { nom: 'index', libelle: 'fil', icone: 'home-outline', iconeActive: 'home' },
  { nom: 'reels', libelle: 'reels', icone: 'play-circle-outline', iconeActive: 'play-circle' },
  { nom: 'relations', libelle: 'relations', icone: 'people-outline', iconeActive: 'people' },
  { nom: 'groupes', libelle: 'groupes', icone: 'albums-outline', iconeActive: 'albums' },
];

export function BarreOnglets({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { couleurs } = useTheme();
  const { t } = useTextes();

  const onglet = (nom: string) => {
    const index = state.routes.findIndex((r) => r.name === nom);
    const route = state.routes[index];
    const info = ONGLETS.find((o) => o.nom === nom)!;
    if (!route) return null;
    const actif = state.index === index;
    const couleur = actif ? couleurs.encre : couleurs.pied;
    return (
      <Pressable
        key={nom}
        accessibilityRole="tab"
        accessibilityState={{ selected: actif }}
        accessibilityLabel={t.onglets[info.libelle]}
        onPress={() => {
          if (actif) return;
          if (Platform.OS !== 'web') void Haptics.selectionAsync();
          navigateToTab(route.key);
        }}
        style={styles.onglet}
      >
        <Ionicons name={actif ? info.iconeActive : info.icone} size={26} color={couleur} />
      </Pressable>
    );
  };

  return (
    <View style={[styles.barre, { paddingBottom: Math.max(insets.bottom, 8), backgroundColor: couleurs.feutre, borderTopColor: couleurs.trait }]}>
      {onglet('index')}
      {onglet('reels')}
      {onglet('relations')}
      {onglet('groupes')}
    </View>
  );
}

const styles = StyleSheet.create({
  barre: { flexDirection: 'row', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 6 },
  onglet: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
});
