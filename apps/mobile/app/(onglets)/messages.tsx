/**
 * Messages : conversations privées et groupes, réunis dans un onglet (demande de l'utilisateur
 * du 2026-11-17). Les deux attendent les comptes : aucun message ni groupe n'est simulé.
 */

import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTextes } from '../../src/textes/contexte';
import { EcranBientot } from '../../src/ui/bientot';
import { EnTeteOnglets } from '../../src/ui/en-tete';
import { TYPO, useTheme } from '../../src/ui/theme';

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
        <EcranBientot icone="chatbubbles-outline" titre={t.ecrans.messagesTitre} texte={t.ecrans.messagesTexte} />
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
});
