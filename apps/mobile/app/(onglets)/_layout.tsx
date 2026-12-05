import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { StyleSheet, View } from 'react-native';
import { useEtatAppareil } from '../../src/appareil/etat';
import { useTextes } from '../../src/textes/contexte';
import { BarreOnglets } from '../../src/ui/barre-onglets';

export default function Onglets() {
  const etat = useEtatAppareil();
  const { t } = useTextes();
  // Premier passage : la personnalisation est proposée avant le fil (elle peut être passée).
  if (!etat.preferencesTraitees) return <Redirect href="/preferences" />;
  return (
    <View style={styles.ecran}>
      <Tabs tabBar={(props) => <BarreOnglets {...props} />} screenOptions={{ headerShown: false }}>
        <Tabs.Screen name="index" options={{ title: t.onglets.fil }} />
        <Tabs.Screen name="explorer" options={{ title: t.onglets.explorer }} />
        <Tabs.Screen name="messages" options={{ title: t.onglets.messages }} />
        <Tabs.Screen name="profil" options={{ title: t.onglets.profil }} />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1 },
});
