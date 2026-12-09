/**
 * Pouls du fil, en haut de l'accueil : ce qui est nouveau depuis la dernière visite, l'âge de la
 * dernière publication, l'heure de la mise à jour, et les six agents avec l'âge de leur dernier
 * post. Tout vient des publications chargées (src/fil/activite.ts) ; rien n'est simulé.
 *
 * Demande de l'utilisateur du 2026-12-06 : « on dirait une application morte ». Une seule chose
 * bouge, et elle dit un état : le point bat seulement quand la dernière publication a moins d'une
 * heure. Avec la réduction des animations, il reste fixe.
 */

import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import type { PublicationAvecAuteur } from '../donnees/source';
import type { Compte } from '../donnees/types';
import { useTextes } from '../textes/contexte';
import { textesDe } from '@curation/textes';
import { Avatar, IconeDirection } from '../ui/elements';
import { ageRelatif, heureCourte } from '../ui/format';
import { RELIEF, TYPO, couleurDuCompte, useTheme } from '../ui/theme';
import { activiteDesAgents, compterNouvelles, dateDe, plusRecente } from './activite';

const UNE_HEURE_MS = 3_600_000;
const BATTEMENT = { from: { opacity: 1, transform: [{ scale: 1 }] }, to: { opacity: 0.35, transform: [{ scale: 0.7 }] } };

/** L'heure qu'il est, rafraîchie chaque minute : « il y a 12 min » reste vrai tant que l'écran est ouvert. */
function useMaintenant(): Date {
  const [maintenant, setMaintenant] = useState(() => new Date());
  useEffect(() => {
    const minuteur = setInterval(() => setMaintenant(new Date()), 60_000);
    return () => clearInterval(minuteur);
  }, []);
  return maintenant;
}

export function Pouls({
  elements,
  comptes,
  derniereVue,
  misAJour,
  onAgent,
  notifications = null,
}: {
  elements: readonly PublicationAvecAuteur[];
  comptes: readonly Compte[];
  /** Publication la plus récente vue avant cette visite ; `null` : première visite. */
  derniereVue: string | null;
  misAJour: Date | null;
  onAgent: (id: string) => void;
  /** Nouveautés de ce que l'on suit ; `null` tant que rien n'est suivi. */
  notifications?: { nombre: number; onPress: () => void } | null;
}) {
  const { couleurs } = useTheme();
  const { t, langue } = useTextes();
  const g = textesDe(langue).gouts;
  const reduit = useReducedMotion();
  const maintenant = useMaintenant();
  const nouvelles = compterNouvelles(elements, derniereVue);
  const derniere = plusRecente(elements);
  const age = ageRelatif(derniere, maintenant, t.vie);
  const fraiche = derniere !== null && maintenant.getTime() - Date.parse(derniere) < UNE_HEURE_MS;
  const agents = activiteDesAgents(comptes, elements, derniereVue);
  const etat = [age ? t.vie.derniere(age) : null, misAJour ? t.vie.misAJour(heureCourte(misAJour, langue)) : null].filter(Boolean).join(' · ');

  return (
    <View style={styles.pouls}>
      {nouvelles > 0 ? (
        <View style={[styles.nouvelles, RELIEF.accent, { backgroundColor: couleurs.actifFond }]} accessibilityRole="text">
          <Ionicons name="sparkles" size={16} color={couleurs.actifTexte} />
          <Text style={[styles.nouvellesTexte, { color: couleurs.actifTexte }]}>{t.vie.nouvelles(nouvelles)}</Text>
        </View>
      ) : null}

      {notifications ? (
        // Les nouveautés de ce que l'on suit : la cloche de l'en-tête a laissé sa place aux réglages
        // (demande du 2026-11-17), les notifications s'ouvrent d'ici.
        <Pressable
          onPress={notifications.onPress}
          accessibilityRole="button"
          accessibilityLabel={`${t.haut.notifications}. ${notifications.nombre > 0 ? g.nouveautes(Math.min(notifications.nombre, 20)) : g.rienDeNeuf}`}
          style={({ pressed }) => [styles.notifs, RELIEF.bouton, { backgroundColor: couleurs.feutre, borderColor: couleurs.trait, opacity: pressed ? 0.85 : 1 }]}
        >
          <Ionicons name={notifications.nombre > 0 ? 'notifications' : 'notifications-outline'} size={18} color={couleurs.lavandeEncre} />
          <Text style={[styles.notifsTexte, { color: couleurs.encre }]} numberOfLines={2}>
            {notifications.nombre > 0 ? g.nouveautes(Math.min(notifications.nombre, 20)) : g.rienDeNeuf}
          </Text>
          {notifications.nombre > 0 ? (
            <View style={[styles.compteur, { backgroundColor: couleurs.actifFond }]}>
              <Text style={[styles.compteurTexte, { color: couleurs.actifTexte }]}>{notifications.nombre >= 20 ? '20+' : notifications.nombre}</Text>
            </View>
          ) : null}
          <IconeDirection name="chevron-forward" size={16} color={couleurs.pied} />
        </Pressable>
      ) : null}

      {etat ? (
        <View style={styles.etat}>
          <Animated.View
            style={[
              styles.point,
              { backgroundColor: fraiche ? '#1fa77a' : couleurs.pied },
              fraiche && !reduit ? { animationName: BATTEMENT, animationDuration: '1400ms', animationIterationCount: 'infinite', animationDirection: 'alternate', animationTimingFunction: 'ease-in-out' } : null,
            ]}
          />
          <Text style={[styles.etatTexte, { color: couleurs.pied }]}>{etat}</Text>
        </View>
      ) : null}

      {agents.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.agents} accessibilityLabel={t.vie.agents}>
          {agents.map(({ compte, dernier, nouveau }) => {
            const quand = dernier ? ageRelatif(dateDe(dernier), maintenant, t.vie) : null;
            return (
              <Pressable
                key={compte.id}
                onPress={() => onAgent(compte.id)}
                accessibilityRole="link"
                accessibilityLabel={[compte.nom, quand, nouveau ? t.vie.nouveau : null].filter(Boolean).join(', ')}
                accessibilityHint={t.vie.ouvreLeProfil}
                style={({ pressed }) => [styles.agent, { opacity: pressed ? 0.7 : 1 }]}
              >
                <View>
                  {/* L'anneau à la couleur de l'agent quand il a publié ; un filet neutre sinon. */}
                  <Avatar cle={compte.avatar} taille={54} anneau couleur={dernier ? couleurDuCompte(compte.id) : couleurs.trait} />
                  {nouveau ? <View style={[styles.pastille, { backgroundColor: couleurs.actifFond, borderColor: couleurs.fondFil }]} /> : null}
                </View>
                <Text style={[styles.nom, { color: couleurs.encre }]} numberOfLines={1}>
                  {compte.nom}
                </Text>
                {quand ? (
                  <Text style={[styles.quand, { color: couleurs.pied }]} numberOfLines={1}>
                    {quand}
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pouls: { gap: 12, paddingBottom: 16 },
  nouvelles: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 12, paddingHorizontal: 14, minHeight: 44, borderRadius: 14 },
  nouvellesTexte: { ...TYPO.texteGras, fontSize: 14.5, flexShrink: 1 },
  etat: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16 },
  notifs: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 12, paddingHorizontal: 14, minHeight: 46, borderRadius: 14, borderWidth: 1 },
  notifsTexte: { ...TYPO.texteGras, fontSize: 14.5, flex: 1 },
  compteur: { minWidth: 24, height: 22, paddingHorizontal: 6, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  compteurTexte: { ...TYPO.texteGras, fontSize: 12 },
  point: { width: 8, height: 8, borderRadius: 4 },
  etatTexte: { ...TYPO.texteMoyen, fontSize: 13.5, flexShrink: 1 },
  agents: { gap: 6, paddingHorizontal: 10 },
  agent: { alignItems: 'center', gap: 4, width: 76, paddingVertical: 2 },
  pastille: { position: 'absolute', top: 0, end: 0, width: 14, height: 14, borderRadius: 7, borderWidth: 2.5 },
  nom: { ...TYPO.texteGras, fontSize: 13 },
  quand: { ...TYPO.texte, fontSize: 12 },
});
