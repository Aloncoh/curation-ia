/**
 * Barre du bas (ordre demandé par l'utilisateur le 2026-11-17) : Accueil, Explorer (à la place de
 * Reels, demande du 2026-12-03), « + » au milieu
 * pour ajouter un post, Messages (privés et groupes), Profil tout à droite. Libellés pour les
 * lecteurs d'écran.
 * Changer d'onglet n'est pas animé (des onglets sont des pairs, pas une profondeur) ;
 * une légère vibration le confirme sur téléphone.
 */

import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Textes } from '../textes/en';
import { useTextes } from '../textes/contexte';
import { useTheme } from './theme';

type Icone = keyof typeof Ionicons.glyphMap;
const ONGLETS: { nom: string; libelle: keyof Textes['onglets']; icone: Icone; iconeActive: Icone }[] = [
  { nom: 'index', libelle: 'fil', icone: 'home-outline', iconeActive: 'home' },
  { nom: 'explorer', libelle: 'explorer', icone: 'compass-outline', iconeActive: 'compass' },
  { nom: 'messages', libelle: 'messages', icone: 'chatbubbles-outline', iconeActive: 'chatbubbles' },
  { nom: 'profil', libelle: 'profil', icone: 'person-circle-outline', iconeActive: 'person-circle' },
];

export function BarreOnglets({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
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
      {onglet('explorer')}
      {/* Au milieu : ajouter un post. Ce n'est pas un onglet, il ouvre l'écran de création par-dessus. */}
      <View style={styles.onglet}>
        <Pressable
          onPress={() => router.push('/creer')}
          accessibilityRole="button"
          accessibilityLabel={t.onglets.creerPublication}
          style={({ pressed }) => [styles.plus, { backgroundColor: couleurs.actifFond, transform: [{ scale: pressed ? 0.94 : 1 }] }]}
        >
          <Ionicons name="add" size={28} color={couleurs.actifTexte} />
        </Pressable>
      </View>
      {onglet('messages')}
      {onglet('profil')}
    </View>
  );
}

const styles = StyleSheet.create({
  barre: { flexDirection: 'row', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 6 },
  onglet: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  plus: { width: 52, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
