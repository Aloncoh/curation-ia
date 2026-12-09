/**
 * « Suivre » un agent, une entreprise ou un thème, comme sur le site (2026-12-09) : gardé sur
 * l'appareil, sans compte et sans compteur. Ce que l'on suit compose « Pour vous » et les
 * notifications (src/fil/gouts.ts).
 */

import { Ionicons } from '@expo/vector-icons';
import { textesDe } from '@curation/textes';
import * as Haptics from 'expo-haptics';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useEtatAppareilFacultatif } from '../appareil/etat';
import type { Compte } from '../donnees/types';
import { THEMES } from '../fil/gouts';
import { ENTREPRISES } from '../recherche/classement';
import { sujetDeLAdresse } from '../sujets/sujet';
import { useTextes } from '../textes/contexte';
import { Avatar } from './elements';
import { LogoSujet } from './logo';
import { RELIEF, TYPO, couleurDuCompte, useTheme } from './theme';

type Type = 'agents' | 'entreprises' | 'themes';

export function useSuivi(type: Type, cle: string) {
  const appareil = useEtatAppareilFacultatif();
  const suivi = appareil ? (appareil.suivis[type] as readonly string[]).includes(cle) : false;
  const basculer = () => {
    if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => undefined);
    appareil?.basculerSuivi(type, cle);
  };
  return { suivi, basculer, disponible: appareil !== null };
}

/** Bouton « Suivre » / « Suivi » : plein quand on ne suit pas encore (l'action), discret ensuite (l'état). */
/** `surFonce` : posé sur une carte sombre (carte d'agent) : bouton blanc, puis contour clair. */
export function BoutonSuivre({ type, cle, nom, surFonce = false }: { type: Type; cle: string; nom: string; surFonce?: boolean }) {
  const { couleurs } = useTheme();
  const { langue } = useTextes();
  const g = textesDe(langue).gouts;
  const suivre = textesDe(langue).vitrine.suivre;
  const { suivi, basculer, disponible } = useSuivi(type, cle);
  if (!disponible) return null;
  return (
    <Pressable
      onPress={basculer}
      accessibilityRole="button"
      accessibilityLabel={`${suivre} ${nom}`}
      accessibilityState={{ selected: suivi }}
      hitSlop={6}
      style={({ pressed }) => [
        styles.bouton,
        suivi
          ? { backgroundColor: 'transparent', borderColor: surFonce ? 'rgba(255, 255, 255, 0.5)' : couleurs.trait }
          : [RELIEF.bouton, { backgroundColor: surFonce ? '#ffffff' : couleurs.encre, borderColor: surFonce ? '#ffffff' : couleurs.encre }],
        { opacity: pressed ? 0.8 : 1 },
      ]}
    >
      {suivi ? <Ionicons name="checkmark" size={15} color={surFonce ? '#ffffff' : couleurs.encre} /> : null}
      <Text style={[styles.boutonTexte, { color: suivi ? (surFonce ? '#ffffff' : couleurs.encre) : surFonce ? '#15131b' : couleurs.feutre }]}>{suivi ? g.suivi : suivre}</Text>
    </Pressable>
  );
}

/** Pastille à toucher : un agent, une entreprise ou un thème ; cochée quand on le suit. */
function Pastille({ type, cle, nom, visuel }: { type: Type; cle: string; nom: string; visuel: React.ReactNode }) {
  const { couleurs } = useTheme();
  const { langue } = useTextes();
  const { suivi, basculer } = useSuivi(type, cle);
  return (
    <Pressable
      onPress={basculer}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: suivi }}
      accessibilityLabel={`${textesDe(langue).vitrine.suivre} ${nom}`}
      hitSlop={4}
      style={({ pressed }) => [
        styles.pastille,
        RELIEF.bouton,
        { backgroundColor: suivi ? couleurs.lavandeVoile : couleurs.feutre, borderColor: suivi ? couleurs.lavandeEncre : couleurs.trait, opacity: pressed ? 0.85 : 1 },
      ]}
    >
      {visuel}
      <Text style={[styles.pastilleNom, { color: couleurs.encre }]} numberOfLines={1}>
        {nom}
      </Text>
      <Ionicons name={suivi ? 'checkmark-circle' : 'add-circle-outline'} size={18} color={suivi ? couleurs.lavandeEncre : couleurs.pied} />
    </Pressable>
  );
}

/**
 * « Ce que vous suivez » : les six agents, les entreprises présentes dans les derniers posts et les
 * deux thèmes, à cocher. Sert d'invitation quand rien n'est suivi, et de réglage ensuite.
 */
export function ChoixSuivis({ comptes, entreprises }: { comptes: readonly Compte[]; entreprises: readonly string[] }) {
  const { couleurs } = useTheme();
  const { langue } = useTextes();
  const g = textesDe(langue).gouts;
  const rangee = (enfants: React.ReactNode) => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rangee}>
      {enfants}
    </ScrollView>
  );
  return (
    <View style={styles.choix}>
      <Text style={[styles.titre, { color: couleurs.encre }]} accessibilityRole="header">
        {g.choisir}
      </Text>
      <Text style={[styles.note, { color: couleurs.pied }]}>{g.surCetAppareil}</Text>
      {comptes.length > 0
        ? rangee(comptes.map((c) => <Pastille key={c.id} type="agents" cle={c.id} nom={c.nom} visuel={<Avatar cle={c.avatar} taille={26} anneau couleur={couleurDuCompte(c.id)} />} />))
        : null}
      {entreprises.length > 0
        ? rangee(
            entreprises.map((cle) => {
              const e = ENTREPRISES.find((x) => x.cle === cle);
              if (!e) return null;
              const sujet = sujetDeLAdresse(e.adresse);
              return (
                <Pastille
                  key={cle}
                  type="entreprises"
                  cle={cle}
                  nom={e.nom}
                  visuel={sujet ? <View style={styles.logo}><LogoSujet logo={sujet.logo} couleur={sujet.couleur} taille={18} /></View> : null}
                />
              );
            }),
          )
        : null}
      {rangee(
        THEMES.map((theme) => (
          <Pastille key={theme} type="themes" cle={theme} nom={g.themes[theme]} visuel={<Ionicons name={theme === 'skills' ? 'sparkles-outline' : 'logo-github'} size={18} color={couleurs.encre} />} />
        )),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bouton: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1 },
  boutonTexte: { ...TYPO.texteGras, fontSize: 14 },
  choix: { gap: 8, paddingBottom: 12 },
  titre: { ...TYPO.titre, fontSize: 18, letterSpacing: -0.3, paddingHorizontal: 16 },
  note: { ...TYPO.texte, fontSize: 13, paddingHorizontal: 16, marginTop: -4 },
  rangee: { gap: 8, paddingHorizontal: 12, paddingVertical: 3 },
  pastille: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 42, paddingStart: 6, paddingEnd: 10, borderRadius: 999, borderWidth: 1 },
  pastilleNom: { ...TYPO.texteGras, fontSize: 14, maxWidth: 160 },
  logo: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f4f3f8' },
});
