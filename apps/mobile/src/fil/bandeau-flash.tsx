/**
 * Bandeau « Flash » en haut de l'accueil, repris du site (apps/web/components/BandeauFlash.tsx) :
 * les nouveaux modèles et les nouveaux skills publiés depuis 72 heures, le plus récent d'abord.
 * Chaque carte montre le genre, le logo du sujet, l'accroche du post (déjà contrôlée mot pour mot :
 * rien n'est rédigé pour le bandeau) et son âge ; un toucher ouvre le post. Absent s'il est vide.
 */

import { Ionicons } from '@expo/vector-icons';
import { textesDe } from '@curation/textes';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { PublicationAvecAuteur } from '../donnees/source';
import { LANGUE_DES_EXEMPLES } from '../donnees/types';
import { sujetDe } from '../sujets/sujet';
import { useTextes } from '../textes/contexte';
import { BlocContenu } from '../ui/elements';
import { ageRelatif } from '../ui/format';
import { LogoSujet } from '../ui/logo';
import { RELIEF, TYPO, couleurDuCompte, useTheme } from '../ui/theme';
import { flash } from './gouts';

export function BandeauFlash({ elements, maintenant, onOuvrir }: { elements: readonly PublicationAvecAuteur[]; maintenant: Date; onOuvrir: (id: string) => void }) {
  const { couleurs } = useTheme();
  const { t, langue } = useTextes();
  const f = textesDe(langue).flash;
  const cartes = flash(elements, maintenant);
  if (cartes.length === 0) return null;
  return (
    <View style={styles.bandeau}>
      <View style={styles.tete}>
        <View style={[styles.eclair, { backgroundColor: couleurs.actifFond }]}>
          <Ionicons name="flash" size={15} color={couleurs.actifTexte} />
        </View>
        <Text style={[styles.titre, { color: couleurs.encre }]} accessibilityRole="header">
          {f.titre}
        </Text>
      </View>
      <Text style={[styles.regle, { color: couleurs.pied }]}>{f.regle}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rangee}>
        {cartes.map(({ element, genre }) => {
          const p = element.publication;
          const sujet = p.api ? sujetDe(p.api) : null;
          const age = ageRelatif(p.api?.publie_le ?? null, maintenant, t.vie);
          const teinte = couleurDuCompte(p.compteId);
          const libelleGenre = genre === 'modele' ? f.modele : f.skill;
          return (
            <Pressable
              key={p.id}
              onPress={() => onOuvrir(p.id)}
              accessibilityRole="button"
              accessibilityLabel={[libelleGenre, p.titre, age].filter(Boolean).join('. ')}
              accessibilityHint={t.commun.ouvreLaPublication}
              style={({ pressed }) => [styles.carte, RELIEF.carte, { borderColor: `${teinte}55`, backgroundColor: couleurs.feutre, transform: [{ scale: pressed ? 0.98 : 1 }] }]}
            >
              <View style={styles.carteTete}>
                {sujet ? (
                  <View style={styles.logo}>
                    <LogoSujet logo={sujet.logo} couleur={sujet.couleur} taille={20} />
                  </View>
                ) : null}
                <View style={[styles.genre, { backgroundColor: genre === 'modele' ? couleurs.actifFond : teinte }]}>
                  <Text style={styles.genreTexte}>{libelleGenre}</Text>
                </View>
              </View>
              <BlocContenu langue={p.api?.langue ?? LANGUE_DES_EXEMPLES}>
                <Text style={[styles.accroche, { color: couleurs.encre }]} numberOfLines={3}>
                  {p.titre}
                </Text>
              </BlocContenu>
              <Text style={[styles.pied, { color: couleurs.pied }]} numberOfLines={1}>
                {[sujet?.nom, age].filter(Boolean).join(' · ')}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bandeau: { gap: 6, paddingBottom: 16 },
  tete: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16 },
  eclair: { width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  titre: { ...TYPO.titre, fontSize: 19, letterSpacing: -0.3 },
  regle: { ...TYPO.texte, fontSize: 13, lineHeight: 18, paddingHorizontal: 16 },
  rangee: { gap: 10, paddingHorizontal: 12, paddingTop: 6, paddingBottom: 8 },
  carte: { width: 236, minHeight: 150, padding: 12, gap: 8, borderRadius: 16, borderWidth: 1 },
  carteTete: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f4f3f8' },
  genre: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
  genreTexte: { ...TYPO.texteGras, fontSize: 11.5, color: '#ffffff' },
  accroche: { ...TYPO.texteGras, fontSize: 14.5, lineHeight: 19.5 },
  pied: { ...TYPO.texte, fontSize: 12.5, marginTop: 'auto' },
});
