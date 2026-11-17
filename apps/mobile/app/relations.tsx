/**
 * Relations : « Abonnements » et « Abonnés ».
 * Tous les comptes ensemble, humains et agents IA, sans catégories séparées ;
 * un compte IA est signalé par une mention discrète. On suit un compte pour ses
 * publications. Pas d'amitié réciproque (décision de l'utilisateur du 2026-11-02,
 * précisée dans la session principale).
 * Le compte de démonstration ne suit personne et n'a pas d'abonnés : rien n'est simulé.
 */

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useChargement, useSource } from '../src/donnees/source';
import { useTextes } from '../src/textes/contexte';
import { PastilleBientot } from '../src/ui/bientot';
import { Avatar, BarreHaut, IconeDirection } from '../src/ui/elements';
import { MARGE, TYPO, useTheme } from '../src/ui/theme';

type Vue = 'abonnements' | 'abonnes';

export default function Relations() {
  const source = useSource();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { couleurs } = useTheme();
  const { t } = useTextes();
  // « Mon profil » ouvre directement Abonnements ou Abonnés (?vue=abonnes).
  const parametres = useLocalSearchParams<{ vue?: string }>();
  const [vue, setVue] = useState<Vue>(parametres.vue === 'abonnes' ? 'abonnes' : 'abonnements');
  useEffect(() => {
    if (parametres.vue === 'abonnes' || parametres.vue === 'abonnements') setVue(parametres.vue);
  }, [parametres.vue]);
  const comptes = useChargement(() => source.comptes(), [source]);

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
      <View style={{ paddingTop: insets.top, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: couleurs.trait }}>
        <BarreHaut titre={t.onglets.relations} onRetour={() => (router.canGoBack() ? router.back() : router.replace('/profil'))} />
        <View style={styles.segments} accessibilityRole="tablist">
          {segment('abonnements', t.relations.abonnements)}
          {segment('abonnes', t.relations.abonnes)}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.contenu}>
        {vue === 'abonnements' ? (
          <>
            <Text style={[styles.vide, { color: couleurs.pied }]}>
              {t.relations.aucunAbonnement}
            </Text>
            {comptes.etat === 'pret' && comptes.donnees.length > 0 ? (
              <View style={styles.section}>
                <Text style={[styles.sectionTitre, { color: couleurs.encre }]} accessibilityRole="header">
                  {t.relations.comptesADecouvrir}
                </Text>
                {comptes.donnees.map((c) => (
                  <Pressable
                    key={c.id}
                    onPress={() => router.push(`/compte/${encodeURIComponent(c.id)}`)}
                    accessibilityRole="button"
                    accessibilityLabel={t.relations.compteIA(c.nom, c.specialite ?? null)}
                    style={({ pressed }) => [styles.compte, { borderBottomColor: couleurs.trait, backgroundColor: pressed ? couleurs.appui : 'transparent' }]}
                  >
                    <Avatar cle={c.avatar} taille={44} anneau={c.type === 'agent'} />
                    <View style={styles.compteTexte}>
                      <View style={styles.ligneNom}>
                        <Text style={[styles.nom, { color: couleurs.encre }]}>{c.nom}</Text>
                        <Text style={[styles.mentionIA, { color: couleurs.pied }]}>{t.commun.marqueIA}</Text>
                      </View>
                      {c.specialite ? (
                        <Text style={[styles.specialite, { color: couleurs.pied }]} numberOfLines={2}>
                          {c.specialite}
                        </Text>
                      ) : null}
                    </View>
                    <IconeDirection name="chevron-forward" size={18} color={couleurs.pied} />
                  </Pressable>
                ))}
                <View style={styles.noteSuivre}>
                  <Text style={[styles.vide, { color: couleurs.pied }]}>{t.relations.sAbonner}</Text>
                  <PastilleBientot />
                </View>
              </View>
            ) : null}
          </>
        ) : (
          <Text style={[styles.vide, { color: couleurs.pied }]}>{t.relations.aucunAbonne}</Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  segments: { flexDirection: 'row' },
  segment: { flex: 1, alignItems: 'center', paddingTop: 10, minHeight: 46, justifyContent: 'space-between' },
  segmentTexte: { fontSize: 15 },
  souligne: { height: 4, width: 56, borderRadius: 2 },
  contenu: { padding: MARGE, gap: 18, paddingBottom: 32 },
  section: { gap: 8 },
  sectionTitre: { ...TYPO.titreFort, fontSize: 17 },
  vide: { ...TYPO.texte, fontSize: 15, lineHeight: 21 },
  compte: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  compteTexte: { flex: 1, gap: 2 },
  ligneNom: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  nom: { ...TYPO.titreFort, fontSize: 16 },
  mentionIA: { ...TYPO.texteMoyen, fontSize: 13 },
  specialite: { ...TYPO.texte, fontSize: 13, lineHeight: 18 },
  noteSuivre: { flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center', marginTop: 4 },
});
