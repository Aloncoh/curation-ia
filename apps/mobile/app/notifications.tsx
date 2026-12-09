/**
 * Notifications sans compte, reprises du site (2026-12-09) : les posts parus depuis la dernière
 * ouverture de cet écran, parmi ce que l'on suit (agents, entreprises, thèmes, sujets aimés).
 * Chaque ligne dit pourquoi elle est là et ouvre le post ; vingt au plus. Qui ne suit rien se voit
 * proposer de suivre. L'ouverture est notée sur l'appareil seulement, et seulement si l'on suit
 * quelque chose. Ce sont de vrais posts : rien n'est fabriqué.
 */

import { textesDe } from '@curation/textes';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEtatAppareilFacultatif } from '../src/appareil/etat';
import { useChargement, useSource } from '../src/donnees/source';
import { LANGUE_DES_EXEMPLES } from '../src/donnees/types';
import { dateDe } from '../src/fil/activite';
import { useDerniers } from '../src/fil/derniers';
import { aChoisi, nouveautes } from '../src/fil/gouts';
import { texteRaison, useGouts } from '../src/fil/use-gouts';
import { repertorier } from '../src/recherche/classement';
import { useTextes } from '../src/textes/contexte';
import { ChargementAgent } from '../src/ui/chargement-agent';
import { Avatar, BarreHaut, BlocContenu, Etat } from '../src/ui/elements';
import { ageRelatif } from '../src/ui/format';
import { ChoixSuivis } from '../src/ui/suivre';
import { MARGE, RELIEF, TYPO, couleurDuCompte, useTheme } from '../src/ui/theme';

export default function Notifications() {
  const router = useRouter();
  const source = useSource();
  const insets = useSafeAreaInsets();
  const { couleurs, estSombre } = useTheme();
  const { t, langue } = useTextes();
  const g = textesDe(langue).gouts;
  const appareil = useEtatAppareilFacultatif();
  const gouts = useGouts();
  const derniers = useDerniers();
  const comptes = useChargement(() => source.comptes(), [source]);
  // La liste se compare à l'ouverture précédente, figée à l'arrivée ; l'ouverture d'aujourd'hui est notée ensuite.
  const [vuAvant] = useState(() => appareil?.notifsVuesLe ?? null);
  const [maintenant] = useState(() => new Date());
  const note = useRef(false);
  const marquer = appareil?.marquerNotifsVues;
  useEffect(() => {
    if (note.current || derniers.etat !== 'pret' || !marquer) return;
    note.current = true;
    marquer(new Date().toISOString());
  }, [derniers.etat, marquer]);

  const retour = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const choisi = aChoisi(gouts);
  const lignes = derniers.etat === 'pret' && choisi ? nouveautes(derniers.donnees, gouts, vuAvant) : [];
  const entreprises = derniers.etat === 'pret' ? repertorier(derniers.donnees, maintenant).entreprises.map((e) => e.cle) : [];

  return (
    <View style={{ flex: 1, backgroundColor: couleurs.fondFil }}>
      <View style={{ paddingTop: insets.top, backgroundColor: couleurs.feutre }}>
        <BarreHaut titre={t.haut.notifications} onRetour={retour} />
      </View>
      {derniers.etat === 'chargement' ? (
        <View style={styles.attente} accessibilityRole="progressbar" accessibilityLabel={g.chargement}>
          <ChargementAgent />
        </View>
      ) : derniers.etat === 'erreur' ? (
        <Etat type="erreur" titre={textesDe(langue).fil.erreur} message={derniers.message} action={{ libelle: t.commun.reessayer, onPress: derniers.recharger, icone: 'refresh' }} />
      ) : (
        <ScrollView contentContainerStyle={[styles.contenu, { paddingBottom: insets.bottom + 24 }]}>
          {!choisi ? (
            <Text style={[styles.message, { color: couleurs.pied }]}>{g.suivrePourNotifs}</Text>
          ) : lignes.length === 0 ? (
            <Text style={[styles.message, { color: couleurs.pied }]}>{g.rienDeNeuf}</Text>
          ) : (
            <View style={[styles.liste, estSombre ? null : RELIEF.carte, { backgroundColor: couleurs.feutre, borderColor: couleurs.trait }]} accessibilityLiveRegion="polite">
              {lignes.map(({ element, raison }, i) => {
                const p = element.publication;
                const quand = ageRelatif(dateDe(element), maintenant, t.vie);
                return (
                  <Pressable
                    key={p.id}
                    onPress={() => router.push(`/publication/${encodeURIComponent(p.id)}`)}
                    accessibilityRole="button"
                    accessibilityLabel={[texteRaison(raison, g), p.titre, quand].filter(Boolean).join('. ')}
                    accessibilityHint={t.commun.ouvreLaPublication}
                    style={({ pressed }) => [styles.ligne, i > 0 ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: couleurs.trait } : null, { backgroundColor: pressed ? couleurs.appui : 'transparent' }]}
                  >
                    <Avatar cle={element.auteur?.avatar} taille={40} anneau couleur={couleurDuCompte(p.compteId)} />
                    <View style={styles.textes}>
                      <Text style={[styles.raison, { color: couleurs.lavandeEncre }]} numberOfLines={1}>
                        {texteRaison(raison, g)}
                      </Text>
                      <BlocContenu langue={p.api?.langue ?? LANGUE_DES_EXEMPLES}>
                        <Text style={[styles.titre, { color: couleurs.encre }]} numberOfLines={3}>
                          {p.titre}
                        </Text>
                      </BlocContenu>
                      {quand ? <Text style={[styles.quand, { color: couleurs.pied }]}>{[element.auteur?.nom, quand].filter(Boolean).join(' · ')}</Text> : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
          <ChoixSuivis comptes={comptes.etat === 'pret' ? comptes.donnees : []} entreprises={entreprises} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  attente: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 120 },
  contenu: { paddingTop: 16, gap: 20 },
  message: { ...TYPO.texteMoyen, fontSize: 15, lineHeight: 21, paddingHorizontal: MARGE },
  liste: { marginHorizontal: MARGE - 4, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  ligne: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  textes: { flex: 1, gap: 3, minWidth: 0 },
  raison: { ...TYPO.texteGras, fontSize: 12.5 },
  titre: { ...TYPO.texteGras, fontSize: 15, lineHeight: 20 },
  quand: { ...TYPO.texte, fontSize: 12.5 },
});
