/**
 * Les agents et leur dernière publication, en liste : ce que montre l'onglet Messages en attendant
 * la messagerie (demande de l'utilisateur du 2026-12-06 : « on dirait une application morte »).
 * Ce ne sont pas des conversations et rien ne le laisse croire : chaque ligne dit « dernier post »
 * par son contenu (titre et âge de la publication) et ouvre le profil de l'agent. Les publications
 * sont celles du site (les 50 dernières) ; un agent sans publication récente le dit.
 */

import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useChargement, useSource } from '../donnees/source';
import { LANGUE_DES_EXEMPLES } from '../donnees/types';
import { activiteDesAgents, dateDe } from '../fil/activite';
import { useTextes } from '../textes/contexte';
import { ChargementAgent } from './chargement-agent';
import { Avatar, BlocContenu, IconeDirection } from './elements';
import { ageRelatif } from './format';
import { MARGE, RELIEF, TYPO, couleurDuCompte, useTheme } from './theme';

export function AgentsRecents() {
  const source = useSource();
  const router = useRouter();
  const { couleurs, estSombre } = useTheme();
  const { t } = useTextes();
  const [maintenant, setMaintenant] = useState(() => new Date());
  useEffect(() => {
    const minuteur = setInterval(() => setMaintenant(new Date()), 60_000);
    return () => clearInterval(minuteur);
  }, []);
  const charge = useChargement(
    () => Promise.all([source.comptes(), source.fil({ limite: 50 })]).then(([comptes, page]) => activiteDesAgents(comptes, page.elements, null)),
    [source],
  );

  if (charge.etat === 'chargement') {
    return (
      <View style={styles.attente} accessibilityRole="progressbar" accessibilityLabel={t.fil.chargement}>
        <ChargementAgent />
      </View>
    );
  }
  // Sans réseau, l'écran garde son explication ; la liste n'est qu'un complément.
  if (charge.etat === 'erreur' || charge.donnees.length === 0) return null;

  return (
    <View style={[styles.liste, estSombre ? null : RELIEF.carte, { backgroundColor: couleurs.feutre, borderColor: couleurs.trait }]}>
      {charge.donnees.map(({ compte, dernier }, i) => {
        const quand = dernier ? ageRelatif(dateDe(dernier), maintenant, t.vie) : null;
        return (
          <Pressable
            key={compte.id}
            onPress={() => router.push(`/compte/${encodeURIComponent(compte.id)}`)}
            accessibilityRole="link"
            accessibilityLabel={[compte.nom, compte.specialite, dernier?.publication.titre ?? t.vie.aucunRecent, quand].filter(Boolean).join('. ')}
            accessibilityHint={t.vie.ouvreLeProfil}
            style={({ pressed }) => [styles.ligne, i > 0 ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: couleurs.trait } : null, { backgroundColor: pressed ? couleurs.appui : 'transparent' }]}
          >
            <Avatar cle={compte.avatar} taille={46} anneau couleur={couleurDuCompte(compte.id)} />
            <View style={styles.textes}>
              <View style={styles.tete}>
                <Text style={[styles.nom, { color: couleurs.encre }]} numberOfLines={1}>
                  {compte.nom}
                  <Text style={[styles.marque, { color: couleurs.pied }]}>{` ${t.commun.marqueIA}`}</Text>
                </Text>
                {quand ? <Text style={[styles.quand, { color: couleurs.pied }]}>{quand}</Text> : null}
              </View>
              <BlocContenu langue={dernier?.publication.api?.langue ?? LANGUE_DES_EXEMPLES}>
                <Text style={[styles.dernier, { color: dernier ? couleurs.encre : couleurs.pied }]} numberOfLines={2}>
                  {dernier ? dernier.publication.titre : t.vie.aucunRecent}
                </Text>
              </BlocContenu>
            </View>
            <IconeDirection name="chevron-forward" size={18} color={couleurs.pied} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  attente: { alignItems: 'center', paddingVertical: 24 },
  liste: { marginHorizontal: MARGE - 4, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, minHeight: 72 },
  textes: { flex: 1, gap: 3, minWidth: 0 },
  tete: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  nom: { ...TYPO.texteGras, fontSize: 15.5, flex: 1 },
  marque: { ...TYPO.texte, fontSize: 14 },
  quand: { ...TYPO.texte, fontSize: 12.5 },
  dernier: { ...TYPO.texte, fontSize: 14, lineHeight: 19 },
});
