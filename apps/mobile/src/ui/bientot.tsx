/**
 * Fonctions pas encore disponibles : traitement discret et compréhensible.
 * Aucune mention technique (jalons, numéros) dans l'expérience : elle reste dans la documentation.
 */

import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTextes } from '../textes/contexte';
import { MARGE, TYPO, useTheme } from './theme';

export function PastilleBientot() {
  const { couleurs } = useTheme();
  const { t } = useTextes();
  return (
    <View style={[styles.pastille, { backgroundColor: couleurs.lavandeVoile }]}>
      <Text style={[styles.pastilleTexte, { color: couleurs.lavandeEncre }]}>{t.commun.bientot}</Text>
    </View>
  );
}

export function EcranBientot({
  icone,
  titre,
  texte,
  children,
}: {
  icone: keyof typeof Ionicons.glyphMap;
  titre: string;
  texte: string;
  children?: ReactNode;
}) {
  const { couleurs } = useTheme();
  return (
    <View style={styles.ecran}>
      <View style={[styles.icone, { backgroundColor: couleurs.lavandeVoile }]}>
        <Ionicons name={icone} size={30} color={couleurs.lavandeEncre} />
      </View>
      <Text style={[styles.titre, { color: couleurs.encre }]} accessibilityRole="header">
        {titre}
      </Text>
      <PastilleBientot />
      <Text style={[styles.texte, { color: couleurs.pied }]}>{texte}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  pastille: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, alignSelf: 'center' },
  pastilleTexte: { ...TYPO.texteMoyen, fontSize: 12 },
  ecran: { alignItems: 'center', gap: 10, paddingHorizontal: MARGE * 2, paddingTop: 56 },
  icone: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  titre: { ...TYPO.titreFort, fontSize: 21, textAlign: 'center' },
  texte: { ...TYPO.texte, fontSize: 15, lineHeight: 21, textAlign: 'center', maxWidth: 320 },
});
