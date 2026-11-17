/**
 * Barre du haut commune aux quatre onglets (décision de l'utilisateur du
 * 2026-11-02 : mon profil, messages et notifications accessibles partout).
 * Mon profil en haut à gauche, recherche au centre, messages et notifications
 * à droite ; en hébreu, la rangée se lit de droite à gauche.
 */

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTextes } from '../textes/contexte';
import { MARGE, TYPO, useTheme } from './theme';

/** Hauteur de la rangée du haut (icônes de 44 + marge de 6) : la partie qui s'efface au défilement du fil. */
export const HAUTEUR_LIGNE = 50;

export function EnTeteOnglets({
  titre,
  children,
  margeHaute = true,
  styleLigne,
}: {
  titre?: string;
  children?: ReactNode;
  /** Faux quand l'écran pose lui-même la zone de la barre d'état (fil à en-tête escamotable). */
  margeHaute?: boolean;
  /** Style animé de la rangée du haut (fondu pendant qu'elle s'efface). */
  styleLigne?: ComponentProps<typeof Animated.View>['style'];
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { couleurs } = useTheme();
  const { t } = useTextes();

  const bouton = (icone: keyof typeof Ionicons.glyphMap, libelle: string, chemin: '/messages' | '/notifications') => (
    <Pressable onPress={() => router.push(chemin)} accessibilityRole="button" accessibilityLabel={libelle} hitSlop={4} style={styles.icone}>
      <Ionicons name={icone} size={24} color={couleurs.encre} />
    </Pressable>
  );

  return (
    <View style={[styles.haut, { paddingTop: (margeHaute ? insets.top : 0) + 6, borderBottomColor: couleurs.trait, backgroundColor: couleurs.feutre }]}>
      <Animated.View style={[styles.ligne, styleLigne]}>
        <Pressable onPress={() => router.push('/moi')} accessibilityRole="button" accessibilityLabel={t.haut.monProfil} hitSlop={4} style={styles.icone}>
          <View style={[styles.moi, { backgroundColor: couleurs.coton }]}>
            <Ionicons name="person" size={18} color={couleurs.pied} />
          </View>
        </Pressable>
        <Pressable
          onPress={() => router.push('/recherche')}
          accessibilityRole="button"
          accessibilityLabel={t.haut.rechercherPublication}
          accessibilityHint={t.haut.rechercheIndice}
          style={({ pressed }) => [styles.pilule, { backgroundColor: pressed ? couleurs.appui : couleurs.coton }]}
        >
          <Ionicons name="search" size={18} color={couleurs.pied} />
          <Text style={[styles.piluleTexte, { color: couleurs.pied }]} numberOfLines={1}>
            {t.haut.rechercher}
          </Text>
        </Pressable>
        {bouton('chatbubbles-outline', t.haut.messages, '/messages')}
        {bouton('notifications-outline', t.haut.notifications, '/notifications')}
      </Animated.View>
      {titre ? (
        <Text style={[styles.titre, { color: couleurs.encre }]} accessibilityRole="header">
          {titre}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  haut: { paddingHorizontal: MARGE - 4, borderBottomWidth: StyleSheet.hairlineWidth },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  icone: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  moi: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  pilule: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 38, borderRadius: 999, paddingHorizontal: 14, marginHorizontal: 4 },
  piluleTexte: { ...TYPO.texte, fontSize: 15, flexShrink: 1 },
  titre: { ...TYPO.titre, fontSize: 22, paddingHorizontal: 4, paddingTop: 4, paddingBottom: 10 },
});
