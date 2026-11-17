/**
 * Mon profil (décision de l'utilisateur du 2026-11-02 : mon profil, Abonnements,
 * Abonnés et Messages accessibles depuis partout).
 *
 * En démonstration, aucun compte : Abonnements et Abonnés mènent à des listes vides,
 * sans compteur (aucune interaction réelle n'existe). Réglages gardés sur l'appareil :
 * langue de l'interface (ADR 0012) et centres d'intérêt.
 */

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEtatAppareil } from '../src/appareil/etat';
import { useTextes } from '../src/textes/contexte';
import { LANGUES, NOMS_LANGUES, type Langue } from '../src/textes/langues';
import { BarreHaut, IconeDirection, Puces } from '../src/ui/elements';
import { MARGE, TYPO, RAYON, useTheme } from '../src/ui/theme';

export default function MonProfil() {
  const etat = useEtatAppareil();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { couleurs } = useTheme();
  const { t, sens, choix, langueAppareil, redemarrageNecessaire } = useTextes();
  // Sur le web, un libellé tout en latin (« English ») prendrait son propre sens : on l'aligne sur l'interface.
  const sensLibelle = Platform.OS === 'web' ? ({ dir: sens } as object) : {};
  const interets = etat.interets ?? [];

  const action = (icone: keyof typeof Ionicons.glyphMap, libelle: string, onPress: () => void, suite = false) => (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.action, { opacity: pressed ? 0.7 : 1 }]}>
      <Ionicons name={icone} size={20} color={couleurs.lavandeEncre} />
      <Text style={[styles.actionTexte, { color: couleurs.lavandeEncre }]}>{libelle}</Text>
      {suite ? <IconeDirection name="chevron-forward" size={18} color={couleurs.pied} /> : null}
    </Pressable>
  );

  const bloc = (titre: string, contenu: ReactNode) => (
    <View style={[styles.bloc, { backgroundColor: couleurs.coton }]}>
      <Text style={[styles.blocTitre, { color: couleurs.encre }]} accessibilityRole="header">
        {titre}
      </Text>
      {contenu}
    </View>
  );

  const optionLangue = (valeur: Langue | null, libelle: string) => {
    const coche = choix === valeur;
    return (
      <Pressable
        key={valeur ?? 'appareil'}
        onPress={() => etat.choisirLangue(valeur)}
        accessibilityRole="radio"
        accessibilityState={{ checked: coche }}
        accessibilityLabel={libelle}
        style={({ pressed }) => [styles.option, { opacity: pressed ? 0.7 : 1 }]}
      >
        <View style={[styles.radio, { borderColor: coche ? couleurs.lavandeEncre : couleurs.trait }]}>
          {coche ? <View style={[styles.point, { backgroundColor: couleurs.lavandeEncre }]} /> : null}
        </View>
        <Text {...sensLibelle} style={[styles.optionTexte, { color: couleurs.encre }]}>
          {libelle}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: couleurs.feutre }}>
      <View style={{ paddingTop: insets.top }}>
        <BarreHaut titre={t.haut.monProfil} onRetour={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      </View>
      <ScrollView contentContainerStyle={[styles.contenu, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.profil}>
          <View style={[styles.avatar, { backgroundColor: couleurs.lavandeVoile, borderColor: couleurs.trait }]}>
            <Ionicons name="person" size={40} color={couleurs.lavandeEncre} />
          </View>
          <Text style={[styles.nom, { color: couleurs.encre }]}>{t.profil.demonstration}</Text>
          <Text style={[styles.note, { color: couleurs.pied }]}>{t.profil.noteDemo}</Text>
        </View>

        {bloc(
          t.onglets.relations,
          <>
            {action('people-outline', t.relations.abonnements, () => router.push('/relations?vue=abonnements'), true)}
            {action('person-add-outline', t.relations.abonnes, () => router.push('/relations?vue=abonnes'), true)}
            {action('chatbubbles-outline', t.haut.messages, () => router.push('/messages'), true)}
          </>,
        )}

        {bloc(
          t.preferences.centresInteret,
          <>
            {interets.length > 0 ? (
              <Puces categories={interets.map((i) => t.interets[i])} />
            ) : (
              <Text style={[styles.note, styles.debut, { color: couleurs.pied }]}>{t.profil.aucunChoix}</Text>
            )}
            {action('create-outline', t.profil.modifier, () => router.push('/preferences?modifier=1'))}
          </>,
        )}

        {bloc(
          t.profil.langue,
          <View accessibilityRole="radiogroup" style={styles.options}>
            {optionLangue(null, t.profil.langueAppareil(NOMS_LANGUES[langueAppareil]))}
            {LANGUES.map((l) => optionLangue(l, NOMS_LANGUES[l]))}
            {redemarrageNecessaire ? <Text style={[styles.note, styles.debut, { color: couleurs.pied }]}>{t.profil.noteRedemarrage}</Text> : null}
          </View>,
        )}

        {bloc(
          t.profil.demonstration,
          <>
            {action('play-outline', t.profil.revoirOuverture, etat.rejouerOuverture)}
            {action('log-out-outline', t.profil.quitterDemo, etat.quitterDemo)}
          </>,
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  contenu: { padding: MARGE, gap: 14 },
  profil: { alignItems: 'center', gap: 6, paddingVertical: 8 },
  avatar: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  nom: { ...TYPO.titre, fontSize: 24 },
  note: { ...TYPO.texte, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  debut: { textAlign: 'auto' },
  bloc: { borderRadius: RAYON, padding: 16, gap: 10 },
  blocTitre: { ...TYPO.titreFort, fontSize: 17 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  actionTexte: { flex: 1, ...TYPO.texteMoyen, fontSize: 16 },
  options: { gap: 2 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  point: { width: 10, height: 10, borderRadius: 5 },
  optionTexte: { flex: 1, ...TYPO.texteMoyen, fontSize: 16 },
});
