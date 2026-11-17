/**
 * Accueil « Bienvenue ».
 *
 * Connexion obligatoire dans le produit cible. Les trois modes de connexion sont
 * affichés tels qu'ils seront, mais aucun n'est encore branché : ils sont
 * signalés discrètement (« Bientôt ») et n'envoient rien nulle part.
 * L'accès de démonstration est TEMPORAIRE (src/config.ts), pour tester M2.
 */

import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEtatAppareil } from '../src/appareil/etat';
import { ACCES_DEMO } from '../src/config';
import { useSource } from '../src/donnees/source';
import { MASCOTTE_BIENVENUE } from '../src/ouverture/Ouverture';
import { PastilleBientot } from '../src/ui/bientot';
import { Avatar } from '../src/ui/elements';
import { useTextes } from '../src/textes/contexte';
import type { Textes } from '../src/textes/en';
import { Pressoir } from '../src/ui/pressoir';
import { MARGE, TYPO, useTheme } from '../src/ui/theme';

type Icone = keyof typeof Ionicons.glyphMap;

const CONNEXIONS: { icone: Icone; libelle: keyof Textes['bienvenue'] }[] = [
  { icone: 'logo-google', libelle: 'google' },
  { icone: 'logo-apple', libelle: 'apple' },
  { icone: 'mail-outline', libelle: 'email' },
];

export default function Bienvenue() {
  const etat = useEtatAppareil();
  const insets = useSafeAreaInsets();
  const { couleurs } = useTheme();
  const { t } = useTextes();
  const source = useSource();
  const [indisponible, setIndisponible] = useState(false);

  return (
    <View style={[styles.ecran, { backgroundColor: couleurs.feutre, paddingTop: insets.top, paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.haut}>
        <Avatar cle="mascotte-principale" taille={MASCOTTE_BIENVENUE.taille} />
        <Text style={[styles.titre, { color: couleurs.encre }]} accessibilityRole="header">
          {t.bienvenue.titre}
        </Text>
        <Text style={[styles.sousTitre, { color: couleurs.pied }]}>
          {t.bienvenue.sousTitre}
        </Text>
      </View>

      <View style={styles.bas}>
        {CONNEXIONS.map((c) => (
          <Pressoir
            key={c.libelle}
            onPress={() => setIndisponible(true)}
            accessibilityRole="button"
            accessibilityLabel={t.bienvenue[c.libelle]}
            accessibilityHint={t.commun.bientotDisponible}
            accessibilityState={{ disabled: true }}
            style={[styles.connexion, { backgroundColor: couleurs.coton, borderColor: couleurs.trait }]}
          >
            <Ionicons name={c.icone} size={20} color={couleurs.pied} />
            <Text style={[styles.connexionTexte, { color: couleurs.pied }]} numberOfLines={2}>
              {t.bienvenue[c.libelle]}
            </Text>
            <PastilleBientot />
          </Pressoir>
        ))}
        {indisponible ? (
          <Text style={[styles.note, { color: couleurs.pied }]} accessibilityLiveRegion="polite">
            {t.bienvenue.connexionPasOuverte}
          </Text>
        ) : null}

        {ACCES_DEMO ? (
          <View style={styles.demo}>
            <View style={styles.separateur}>
              <View style={[styles.trait, { backgroundColor: couleurs.trait }]} />
              <Text style={[styles.ou, { color: couleurs.pied }]}>{t.bienvenue.ou}</Text>
              <View style={[styles.trait, { backgroundColor: couleurs.trait }]} />
            </View>
            <Pressoir
              onPress={etat.ouvrirDemo}
              accessibilityRole="button"
              accessibilityLabel={t.bienvenue.essayerDemo}
              style={[styles.principal, { backgroundColor: couleurs.actifFond }]}
            >
              <Text style={[styles.principalTexte, { color: couleurs.actifTexte }]}>{t.bienvenue.essayerDemo}</Text>
            </Pressoir>
            <Text style={[styles.note, { color: couleurs.pied }]}>
              {source.nature === 'api-v1' ? t.bienvenue.noteDemoReel : t.bienvenue.noteDemo}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, justifyContent: 'space-between' },
  haut: { alignItems: 'center', paddingTop: MASCOTTE_BIENVENUE.haut, paddingHorizontal: MARGE * 1.5, gap: 10 },
  titre: { ...TYPO.titre, fontSize: 30, lineHeight: 34, textAlign: 'center', letterSpacing: -0.5, marginTop: 10 },
  sousTitre: { ...TYPO.texte, fontSize: 16, lineHeight: 22, textAlign: 'center', maxWidth: 320 },
  bas: { paddingHorizontal: MARGE * 1.5, gap: 10 },
  connexion: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, borderRadius: 26, borderWidth: 1, paddingHorizontal: 18, paddingVertical: 8 },
  connexionTexte: { flex: 1, ...TYPO.texteMoyen, fontSize: 15, lineHeight: 19 },
  note: { ...TYPO.texte, fontSize: 13, lineHeight: 18, textAlign: 'center' },
  demo: { gap: 10, marginTop: 4 },
  separateur: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 2 },
  trait: { flex: 1, height: StyleSheet.hairlineWidth },
  ou: { ...TYPO.texte, fontSize: 13 },
  principal: { minHeight: 52, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  principalTexte: { ...TYPO.texteGras, fontSize: 16 },
});
