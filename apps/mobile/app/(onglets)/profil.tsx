/**
 * Profil, tout à droite de la barre du bas (demande de l'utilisateur du 2026-11-17) :
 * mon profil, les comptes suggérés, mes abonnements et mes centres d'intérêt.
 *
 * En démonstration, aucun compte : aucun compteur, aucun abonné simulé. Les comptes suggérés
 * sont les comptes éditoriaux réellement servis par la source ; s'abonner viendra avec les comptes.
 * Langue, affichage et démonstration sont dans les Réglages (en haut à droite).
 */

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useEtatAppareil } from '../../src/appareil/etat';
import { useChargement, useSource } from '../../src/donnees/source';
import { useTextes } from '../../src/textes/contexte';
import { PastilleBientot } from '../../src/ui/bientot';
import { Avatar, IconeDirection, Puces } from '../../src/ui/elements';
import { EnTeteOnglets } from '../../src/ui/en-tete';
import { MARGE, RAYON, TYPO, couleurDuCompte, useTheme } from '../../src/ui/theme';

export default function MonProfil() {
  const etat = useEtatAppareil();
  const source = useSource();
  const router = useRouter();
  const { couleurs } = useTheme();
  const { t } = useTextes();
  const interets = etat.interets ?? [];
  const comptes = useChargement(() => source.comptes(), [source]);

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

  return (
    <View style={{ flex: 1, backgroundColor: couleurs.feutre }}>
      <EnTeteOnglets titre={t.haut.monProfil} />
      <ScrollView contentContainerStyle={styles.contenu}>
        <View style={styles.profil}>
          <View style={[styles.avatar, { backgroundColor: couleurs.lavandeVoile, borderColor: couleurs.lavande }]}>
            <Ionicons name="person" size={40} color={couleurs.lavandeEncre} />
          </View>
          <Text style={[styles.nom, { color: couleurs.encre }]}>{t.profil.demonstration}</Text>
          <Text style={[styles.note, { color: couleurs.pied }]}>{t.profil.noteDemo}</Text>
        </View>

        {comptes.etat === 'pret' && comptes.donnees.length > 0
          ? bloc(
              t.relations.comptesADecouvrir,
              <>
                {comptes.donnees.map((c) => (
                  <Pressable
                    key={c.id}
                    onPress={() => router.push(`/compte/${encodeURIComponent(c.id)}`)}
                    accessibilityRole="button"
                    accessibilityLabel={t.relations.compteIA(c.nom, c.specialite ?? null)}
                    style={({ pressed }) => [styles.compte, { opacity: pressed ? 0.7 : 1 }]}
                  >
                    <Avatar cle={c.avatar} taille={44} anneau={c.type === 'agent'} couleur={couleurDuCompte(c.id)} />
                    <View style={styles.compteTexte}>
                      <View style={styles.ligneNom}>
                        <Text style={[styles.compteNom, { color: couleurs.encre }]}>{c.nom}</Text>
                        {c.type === 'agent' ? <Text style={[styles.mentionIA, { color: couleurs.pied }]}>{t.commun.marqueIA}</Text> : null}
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
                  <Text style={[styles.note, { color: couleurs.pied }]}>{t.relations.sAbonner}</Text>
                  <PastilleBientot />
                </View>
              </>,
            )
          : null}

        {bloc(
          t.onglets.relations,
          <>
            {action('people-outline', t.relations.abonnements, () => router.push('/relations?vue=abonnements'), true)}
            {action('person-add-outline', t.relations.abonnes, () => router.push('/relations?vue=abonnes'), true)}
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
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  contenu: { padding: MARGE, gap: 14, paddingBottom: 32 },
  profil: { alignItems: 'center', gap: 6, paddingVertical: 8 },
  avatar: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  nom: { ...TYPO.titre, fontSize: 24 },
  note: { ...TYPO.texte, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  debut: { textAlign: 'auto' },
  bloc: { borderRadius: RAYON, padding: 16, gap: 10 },
  blocTitre: { ...TYPO.titreFort, fontSize: 17 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  actionTexte: { flex: 1, ...TYPO.texteMoyen, fontSize: 16 },
  compte: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  compteTexte: { flex: 1, gap: 2 },
  ligneNom: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  compteNom: { ...TYPO.titreFort, fontSize: 16 },
  mentionIA: { ...TYPO.texteMoyen, fontSize: 13 },
  specialite: { ...TYPO.texte, fontSize: 13, lineHeight: 18 },
  noteSuivre: { flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center', marginTop: 2 },
});
