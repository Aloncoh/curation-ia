/**
 * « Qu'aimeriez-vous faire ici ? » — choix multiples, étape facultative,
 * modifiable ensuite depuis l'espace personnel (?modifier=1).
 * Les choix restent sur l'appareil ; ils orienteront le fil sans rien exclure.
 */

import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEtatAppareil } from '../src/appareil/etat';
import { INTERETS, type Interet } from '../src/interets';
import { BarreHaut } from '../src/ui/elements';
import { useTextes } from '../src/textes/contexte';
import { Pressoir } from '../src/ui/pressoir';
import { MARGE, TYPO, useTheme } from '../src/ui/theme';

export default function Preferences() {
  const { modifier } = useLocalSearchParams<{ modifier?: string }>();
  const enModification = modifier === '1';
  const etat = useEtatAppareil();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { couleurs } = useTheme();
  const { t } = useTextes();
  const [choix, setChoix] = useState<Interet[]>(etat.interets ?? []);

  const basculer = (id: Interet) => {
    if (Platform.OS !== 'web') void Haptics.selectionAsync();
    setChoix((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  };

  const terminer = (liste: Interet[]) => {
    etat.enregistrerInterets(liste);
    if (enModification && router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <View style={[styles.ecran, { backgroundColor: couleurs.feutre }]}>
      {enModification ? (
        <View style={{ paddingTop: insets.top }}>
          <BarreHaut titre={t.preferences.centresInteret} onRetour={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        </View>
      ) : (
        <View style={[styles.passerLigne, { paddingTop: insets.top + 8 }]}>
          <Pressable onPress={() => terminer([])} accessibilityRole="button" hitSlop={10} style={styles.passer}>
            <Text style={[styles.passerTexte, { color: couleurs.pied }]}>{t.preferences.passer}</Text>
          </Pressable>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.contenu}>
        <Text style={[styles.titre, { color: couleurs.encre }]} accessibilityRole="header">
          {t.preferences.question}
        </Text>
        <Text style={[styles.sousTitre, { color: couleurs.pied }]}>
          {t.preferences.explication}
        </Text>

        <View style={styles.grille}>
          {INTERETS.map((i) => {
            const coche = choix.includes(i.id);
            return (
              <Pressoir
                key={i.id}
                onPress={() => basculer(i.id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: coche }}
                accessibilityLabel={t.interets[i.id]}
                style={[
                  styles.choix,
                  {
                    backgroundColor: coche ? couleurs.lavandeVoile : couleurs.coton,
                    borderColor: coche ? couleurs.lavandeEncre : couleurs.trait,
                  },
                ]}
              >
                <View style={[styles.icone, { backgroundColor: coche ? couleurs.coton : couleurs.lavandeVoile }]}>
                  <Ionicons name={i.icone} size={22} color={couleurs.lavandeEncre} />
                </View>
                <Text style={[styles.choixTexte, { color: couleurs.encre }]}>{t.interets[i.id]}</Text>
                <View style={[styles.coche, { borderColor: coche ? couleurs.lavandeEncre : couleurs.trait, backgroundColor: coche ? couleurs.lavandeEncre : 'transparent' }]}>
                  {coche ? <Ionicons name="checkmark" size={14} color={couleurs.coton} /> : null}
                </View>
              </Pressoir>
            );
          })}
        </View>
      </ScrollView>

      <View style={[styles.pied, { paddingBottom: insets.bottom + 12, borderTopColor: couleurs.trait, backgroundColor: couleurs.feutre }]}>
        <Pressoir
          onPress={() => terminer(choix)}
          disabled={!enModification && choix.length === 0}
          accessibilityRole="button"
          accessibilityState={{ disabled: !enModification && choix.length === 0 }}
          style={[styles.principal, { backgroundColor: couleurs.actifFond, opacity: !enModification && choix.length === 0 ? 0.4 : 1 }]}
        >
          <Text style={[styles.principalTexte, { color: couleurs.actifTexte }]}>{enModification ? t.preferences.enregistrer : t.preferences.continuer}</Text>
        </Pressoir>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1 },
  passerLigne: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: MARGE },
  passer: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-end' },
  passerTexte: { ...TYPO.texteMoyen, fontSize: 16 },
  contenu: { paddingHorizontal: MARGE, paddingTop: 8, paddingBottom: 24, gap: 10 },
  titre: { ...TYPO.titre, fontSize: 30, lineHeight: 34, letterSpacing: -0.5 },
  sousTitre: { ...TYPO.texte, fontSize: 16, lineHeight: 22, marginBottom: 6 },
  grille: { gap: 10 },
  choix: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 12, padding: 12, minHeight: 60 },
  icone: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  choixTexte: { flex: 1, ...TYPO.titreFort, fontSize: 16, lineHeight: 20 },
  coche: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  pied: { paddingHorizontal: MARGE, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  principal: { minHeight: 52, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  principalTexte: { ...TYPO.texteGras, fontSize: 16 },
});
