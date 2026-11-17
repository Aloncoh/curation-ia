import { Ionicons } from '@expo/vector-icons';
import { Redirect, useRouter } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEtatAppareil } from '../../src/appareil/etat';
import { useTextes } from '../../src/textes/contexte';
import { BarreOnglets } from '../../src/ui/barre-onglets';
import { useTheme } from '../../src/ui/theme';

export default function Onglets() {
  const etat = useEtatAppareil();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { couleurs } = useTheme();
  const { t } = useTextes();
  // Premier passage : la personnalisation est proposée avant le fil (elle peut être passée).
  if (!etat.preferencesTraitees) return <Redirect href="/preferences" />;
  // Barre d'onglets : 6 au-dessus, 48 de hauteur, la zone basse de l'écran (8 au moins) en dessous.
  const basBarre = 6 + 48 + Math.max(insets.bottom, 8);
  return (
    <View style={styles.ecran}>
      <Tabs tabBar={(props) => <BarreOnglets {...props} />} screenOptions={{ headerShown: false }}>
        <Tabs.Screen name="index" options={{ title: t.onglets.fil }} />
        <Tabs.Screen name="reels" options={{ title: t.onglets.reels }} />
        <Tabs.Screen name="relations" options={{ title: t.onglets.relations }} />
        <Tabs.Screen name="groupes" options={{ title: t.onglets.groupes }} />
      </Tabs>
      {/* « Créer » flottant, comme sur X : en bas, du côté de fin de lecture (à droite, à gauche en hébreu). */}
      <Pressable
        onPress={() => router.push('/creer')}
        accessibilityRole="button"
        accessibilityLabel={t.onglets.creerPublication}
        style={({ pressed }) => [styles.creer, { bottom: basBarre + 16, backgroundColor: couleurs.actifFond, transform: [{ scale: pressed ? 0.94 : 1 }] }]}
      >
        <Ionicons name="add" size={30} color={couleurs.actifTexte} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1 },
  creer: { position: 'absolute', end: 16, width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
});
