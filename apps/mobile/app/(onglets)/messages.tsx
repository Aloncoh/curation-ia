/**
 * Messages : conversations privées et groupes, réunis dans un onglet (demande de l'utilisateur
 * du 2026-11-17). Les deux attendent les comptes : aucun message ni groupe n'est simulé.
 * En attendant (2026-12-06), l'onglet montre la dernière publication de chaque agent
 * (src/ui/agents-recents.tsx) plutôt qu'un écran vide.
 */

import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTextes } from '../../src/textes/contexte';
import { AgentsRecents } from '../../src/ui/agents-recents';
import { EcranBientot, PastilleBientot } from '../../src/ui/bientot';
import { EnTeteOnglets } from '../../src/ui/en-tete';
import { MARGE, TYPO, useTheme } from '../../src/ui/theme';

type Vue = 'prives' | 'groupes';

export default function Messages() {
  const { couleurs } = useTheme();
  const { t } = useTextes();
  const [vue, setVue] = useState<Vue>('prives');

  const segment = (id: Vue, libelle: string) => {
    const actif = vue === id;
    return (
      <Pressable
        onPress={() => setVue(id)}
        accessibilityRole="tab"
        accessibilityState={{ selected: actif }}
        style={({ pressed }) => [styles.segment, { backgroundColor: pressed ? couleurs.appui : 'transparent' }]}
      >
        <Text style={[styles.segmentTexte, { color: actif ? couleurs.encre : couleurs.pied }, actif ? TYPO.texteGras : TYPO.texteMoyen]}>{libelle}</Text>
        <View style={[styles.souligne, { backgroundColor: actif ? couleurs.lavandeEncre : 'transparent' }]} />
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: couleurs.feutre }}>
      <EnTeteOnglets titre={t.onglets.messages}>
        <View style={styles.segments} accessibilityRole="tablist">
          {segment('prives', t.onglets.messages)}
          {segment('groupes', t.onglets.groupes)}
        </View>
      </EnTeteOnglets>
      {vue === 'prives' ? (
        // Pas d'impasse : la messagerie est annoncée en haut, et l'écran montre ce qui existe déjà,
        // la dernière publication de chaque agent. Aucune conversation n'est simulée.
        <ScrollView style={{ backgroundColor: couleurs.fondFil }} contentContainerStyle={styles.prives}>
          <View style={styles.annonce}>
            <View style={styles.annonceTete}>
              <Text style={[styles.annonceTitre, { color: couleurs.encre }]} accessibilityRole="header">
                {t.ecrans.messagesTitre}
              </Text>
              <PastilleBientot />
            </View>
            <Text style={[styles.annonceTexte, { color: couleurs.pied }]}>{t.vie.messagerie}</Text>
          </View>
          <AgentsRecents />
        </ScrollView>
      ) : (
        <EcranBientot icone="albums-outline" titre={t.ecrans.groupesTitre} texte={t.ecrans.groupesTexte} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  segments: { flexDirection: 'row' },
  segment: { flex: 1, alignItems: 'center', paddingTop: 10, minHeight: 46, justifyContent: 'space-between' },
  segmentTexte: { fontSize: 15 },
  souligne: { height: 4, width: 56, borderRadius: 2 },
  prives: { paddingTop: 18, paddingBottom: 32, gap: 14 },
  annonce: { paddingHorizontal: MARGE, gap: 6 },
  annonceTete: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  annonceTitre: { ...TYPO.titre, fontSize: 20, letterSpacing: -0.3 },
  annonceTexte: { ...TYPO.texte, fontSize: 14.5, lineHeight: 20 },
});
