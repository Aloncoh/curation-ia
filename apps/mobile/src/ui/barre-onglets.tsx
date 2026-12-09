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
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Textes } from '../textes/en';
import { useTextes } from '../textes/contexte';
import { RELIEF, TYPO, useTheme } from './theme';

type Icone = keyof typeof Ionicons.glyphMap;
/** `libelle` : nom lu par les lecteurs d'écran ; `court` : le mot écrit sous l'icône. */
const ONGLETS: { nom: string; libelle: keyof Textes['onglets']; court: keyof Textes['onglets']; icone: Icone; iconeActive: Icone }[] = [
  { nom: 'index', libelle: 'fil', court: 'accueil', icone: 'home-outline', iconeActive: 'home' },
  { nom: 'explorer', libelle: 'explorer', court: 'explorer', icone: 'compass-outline', iconeActive: 'compass' },
  { nom: 'messages', libelle: 'messages', court: 'messages', icone: 'chatbubbles-outline', iconeActive: 'chatbubbles' },
  { nom: 'profil', libelle: 'profil', court: 'profilCourt', icone: 'person-circle-outline', iconeActive: 'person-circle' },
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
    const couleur = actif ? couleurs.lavandeEncre : couleurs.pied;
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
        {/* L'onglet actif est posé dans une pastille : on voit où l'on est sans lire. */}
        <View style={[styles.pastille, { backgroundColor: actif ? couleurs.lavandeVoile : 'transparent' }]}>
          <Ionicons name={actif ? info.iconeActive : info.icone} size={23} color={couleur} />
        </View>
        <Text style={[styles.libelle, actif ? TYPO.texteGras : TYPO.texteMoyen, { color: couleur }]} numberOfLines={1} importantForAccessibility="no" accessibilityElementsHidden>
          {t.onglets[info.court]}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={[styles.barre, RELIEF.barreBas, { paddingBottom: Math.max(insets.bottom, 8), backgroundColor: couleurs.feutre, borderTopColor: couleurs.trait }]}>
      {onglet('index')}
      {onglet('explorer')}
      {/* Au milieu : ajouter un post. Ce n'est pas un onglet, il ouvre l'écran de création par-dessus. */}
      <View style={styles.onglet}>
        <Pressable
          onPress={() => router.push('/creer')}
          accessibilityRole="button"
          accessibilityLabel={t.onglets.creerPublication}
          style={({ pressed }) => [styles.plus, RELIEF.accent, { backgroundColor: couleurs.actifFond, transform: [{ scale: pressed ? 0.94 : 1 }] }]}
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
  onglet: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 52, gap: 2 },
  pastille: { width: 52, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  libelle: { fontSize: 11 },
  plus: { width: 54, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
