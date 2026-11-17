/**
 * Réglages, ouverts depuis le haut à droite de chaque onglet (demande de l'utilisateur du
 * 2026-11-17 : « plein de catégories de paramètres »).
 *
 * Catégories reprises du site (catalogue partagé `reglages`) : Votre compte, Sécurité et
 * Notifications attendent les comptes et le disent ; Langue, Affichage (système, clair, sombre),
 * Centres d'intérêt et Démonstration fonctionnent et sont gardés sur l'appareil.
 */

import { Ionicons } from '@expo/vector-icons';
import { textesDe } from '@curation/textes';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AFFICHAGES, useEtatAppareil } from '../src/appareil/etat';
import { useTextes } from '../src/textes/contexte';
import { LANGUES, NOMS_LANGUES, type Langue } from '../src/textes/langues';
import { PastilleBientot } from '../src/ui/bientot';
import { BarreHaut, Puces } from '../src/ui/elements';
import { MARGE, RAYON, TYPO, useTheme } from '../src/ui/theme';

type Icone = keyof typeof Ionicons.glyphMap;

export default function Reglages() {
  const etat = useEtatAppareil();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { couleurs } = useTheme();
  const { t, langue, sens, choix, langueAppareil, redemarrageNecessaire } = useTextes();
  const r = textesDe(langue).reglages;
  // Sur le web, un libellé tout en latin (« English ») prendrait son propre sens : on l'aligne sur l'interface.
  const sensLibelle = Platform.OS === 'web' ? ({ dir: sens } as object) : {};
  const interets = etat.interets ?? [];

  const categorie = (icone: Icone, titre: string, contenu: ReactNode) => (
    <View style={[styles.bloc, { backgroundColor: couleurs.coton }]}>
      <View style={styles.entete}>
        <View style={[styles.pastille, { backgroundColor: couleurs.lavandeVoile }]}>
          <Ionicons name={icone} size={18} color={couleurs.lavandeEncre} />
        </View>
        <Text style={[styles.blocTitre, { color: couleurs.encre }]} accessibilityRole="header">
          {titre}
        </Text>
      </View>
      {contenu}
    </View>
  );

  /** Catégorie qui attend les comptes : son objet, puis « bientôt ». */
  const avecCompte = (icone: Icone, titre: string, texte: string) =>
    categorie(
      icone,
      titre,
      <>
        <Text style={[styles.note, { color: couleurs.pied }]}>{texte}</Text>
        <View style={styles.bientot}>
          <PastilleBientot />
          <Text style={[styles.note, { color: couleurs.pied }]}>{r.avecCompte}</Text>
        </View>
      </>,
    );

  const option = (cle: string, libelle: string, coche: boolean, onPress: () => void) => (
    <Pressable
      key={cle}
      onPress={onPress}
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

  const action = (icone: Icone, libelle: string, onPress: () => void) => (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.action, { opacity: pressed ? 0.7 : 1 }]}>
      <Ionicons name={icone} size={20} color={couleurs.lavandeEncre} />
      <Text style={[styles.actionTexte, { color: couleurs.lavandeEncre }]}>{libelle}</Text>
    </Pressable>
  );

  const langueOption = (valeur: Langue | null, libelle: string) => option(valeur ?? 'appareil', libelle, choix === valeur, () => etat.choisirLangue(valeur));

  return (
    <View style={{ flex: 1, backgroundColor: couleurs.feutre }}>
      <View style={{ paddingTop: insets.top }}>
        <BarreHaut titre={r.titre} onRetour={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      </View>
      <ScrollView contentContainerStyle={[styles.contenu, { paddingBottom: insets.bottom + 24 }]}>
        {avecCompte('person-outline', r.compte, r.compteTexte)}
        {avecCompte('lock-closed-outline', r.securite, r.securiteTexte)}
        {avecCompte('notifications-outline', r.notifications, r.notificationsTexte)}

        {categorie(
          'contrast-outline',
          r.affichage,
          <View accessibilityRole="radiogroup" style={styles.options}>
            {AFFICHAGES.map((a) => option(a, r.affichageOptions[a], etat.affichage === a, () => etat.choisirAffichage(a)))}
          </View>,
        )}

        {categorie(
          'language-outline',
          r.langue,
          <View accessibilityRole="radiogroup" style={styles.options}>
            {langueOption(null, t.profil.langueAppareil(NOMS_LANGUES[langueAppareil]))}
            {LANGUES.map((l) => langueOption(l, NOMS_LANGUES[l]))}
            {redemarrageNecessaire ? <Text style={[styles.note, { color: couleurs.pied }]}>{t.profil.noteRedemarrage}</Text> : null}
          </View>,
        )}

        {categorie(
          'sparkles-outline',
          t.preferences.centresInteret,
          <>
            {interets.length > 0 ? (
              <Puces categories={interets.map((i) => t.interets[i])} />
            ) : (
              <Text style={[styles.note, { color: couleurs.pied }]}>{t.profil.aucunChoix}</Text>
            )}
            {action('create-outline', t.profil.modifier, () => router.push('/preferences?modifier=1'))}
          </>,
        )}

        {categorie(
          'play-outline',
          t.profil.demonstration,
          <>
            {action('play-outline', t.profil.revoirOuverture, etat.rejouerOuverture)}
            {action('log-out-outline', t.profil.quitterDemo, etat.quitterDemo)}
          </>,
        )}

        {categorie(
          'help-circle-outline',
          r.aide,
          <View style={styles.bientot}>
            <PastilleBientot />
          </View>,
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  contenu: { padding: MARGE, gap: 14 },
  bloc: { borderRadius: RAYON, padding: 16, gap: 10 },
  entete: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pastille: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  blocTitre: { ...TYPO.titreFort, fontSize: 17, flex: 1 },
  note: { ...TYPO.texte, fontSize: 14, lineHeight: 20, flexShrink: 1 },
  bientot: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  options: { gap: 2 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  point: { width: 10, height: 10, borderRadius: 5 },
  optionTexte: { flex: 1, ...TYPO.texteMoyen, fontSize: 16 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  actionTexte: { flex: 1, ...TYPO.texteMoyen, fontSize: 16 },
});
