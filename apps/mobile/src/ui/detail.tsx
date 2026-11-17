/**
 * Contenu du panneau « Sources » d'une publication : passages cités (« à vérifier » s'ils
 * n'ont pas été retrouvés mot pour mot), témoignages et benchmarks rapportés, rubriques.
 */

import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Attribution, Passage } from '../donnees/types';
import { useTextes } from '../textes/contexte';
import { Badge } from './elements';
import { TYPO, useTheme } from './theme';

/** Une rubrique du panneau : un petit titre, puis son contenu. */
export function Rubrique({ titre, children }: { titre: string; children: ReactNode }) {
  const { couleurs } = useTheme();
  return (
    <View style={styles.rubrique}>
      <Text style={[styles.titre, { color: couleurs.encre }]} accessibilityRole="header">
        {titre}
      </Text>
      {children}
    </View>
  );
}

export function Passages({ passages }: { passages: Passage[] }) {
  const { couleurs } = useTheme();
  const { t } = useTextes();
  if (passages.length === 0) return null;
  return (
    <View style={styles.liste}>
      {passages.map((p, i) => (
        <View key={i} style={[styles.passage, { backgroundColor: p.retrouve ? couleurs.coton : couleurs.alerteVoile }]}>
          <Text style={[styles.citation, { color: couleurs.encre }]}>{t.commun.guillemets(p.texte)}</Text>
          {p.retrouve ? null : <Badge libelle={t.detail.aVerifier} ton="alerte" />}
        </View>
      ))}
    </View>
  );
}

export function Attributions({ attributions }: { attributions: Attribution[] }) {
  const { couleurs } = useTheme();
  const { t } = useTextes();
  return (
    <View style={styles.liste}>
      {attributions.map((a, i) => (
        <View key={i} style={styles.attribution}>
          <Badge libelle={a.type === 'benchmark' ? t.detail.benchmarkAttribue : t.detail.proposRapporte} ton="neutre" />
          <Text style={[styles.corps, { color: couleurs.encre }]}>{a.texte}</Text>
          <Text style={[styles.note, { color: couleurs.pied }]}>{t.detail.sourceNonMesure(a.auteur)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rubrique: { gap: 6 },
  titre: { ...TYPO.texteGras, fontSize: 14 },
  liste: { gap: 8 },
  passage: { borderRadius: 8, padding: 10, gap: 6, alignItems: 'flex-start' },
  citation: { ...TYPO.texte, fontSize: 14, lineHeight: 20 },
  attribution: { gap: 4, alignItems: 'flex-start' },
  corps: { ...TYPO.texte, fontSize: 15, lineHeight: 21 },
  note: { ...TYPO.texte, fontSize: 13, lineHeight: 18 },
});
