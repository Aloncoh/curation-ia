/**
 * « J'aime » d'un post (demande de l'utilisateur du 2026-11-17) : un petit bouton sous le post,
 * ou deux touchers sur son image.
 *
 * Tant qu'il n'y a pas de comptes, le « j'aime » reste sur l'appareil : aucun compteur n'est
 * affiché et rien n'est envoyé (règle du projet : aucun vote inventé, les votes humains
 * commencent à zéro et viendront avec les comptes).
 */

import { Ionicons } from '@expo/vector-icons';
import { textesDe } from '@curation/textes';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Anime, { useReducedMotion } from 'react-native-reanimated';
import { useEtatAppareilFacultatif } from '../appareil/etat';
import { useTextes } from '../textes/contexte';
import { COEUR, TYPO, useTheme } from './theme';

/** Délai sous lequel deux touchers comptent pour un double toucher. */
const DOUBLE_TOUCHER_MS = 280;

export function useJaime(id: string) {
  const appareil = useEtatAppareilFacultatif();
  // Sans état d'appareil (écran affiché seul), le « j'aime » vit le temps de l'écran.
  const [local, setLocal] = useState(false);
  const aime = appareil ? appareil.jaimes.includes(id) : local;
  const basculer = useCallback(
    (force?: boolean) => {
      if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => undefined);
      if (appareil) appareil.basculerJaime(id, force);
      else setLocal((a) => (force ? true : !a));
    },
    [appareil, id],
  );
  return { aime, basculer };
}

export function BoutonJaime({ id }: { id: string }) {
  const { couleurs } = useTheme();
  const { langue } = useTextes();
  const { aime, basculer } = useJaime(id);
  const libelle = textesDe(langue).vitrine.jaime;
  return (
    <Pressable
      onPress={() => basculer()}
      accessibilityRole="button"
      accessibilityLabel={libelle}
      accessibilityState={{ selected: aime }}
      hitSlop={6}
      style={({ pressed }) => [styles.bouton, { backgroundColor: pressed ? couleurs.appui : 'transparent' }]}
    >
      {/* Le cœur grossit un peu en s'allumant : transition CSS de Reanimated, 150 ms, sur `transform` seulement. */}
      <Anime.View style={{ transform: [{ scale: aime ? 1.18 : 1 }], transitionProperty: 'transform', transitionDuration: 150, transitionTimingFunction: 'ease-out' }}>
        <Ionicons name={aime ? 'heart' : 'heart-outline'} size={19} color={aime ? COEUR : couleurs.pied} />
      </Anime.View>
      <Text style={[styles.texte, { color: aime ? COEUR : couleurs.pied }]}>{libelle}</Text>
    </Pressable>
  );
}

/**
 * Image d'un post : deux touchers l'aiment (un cœur apparaît), un seul ouvre le post.
 * Avec la réduction des animations, le cœur apparaît et disparaît sans mouvement.
 */
export function ZoneAimable({ id, onSimple, children }: { id: string; onSimple?: () => void; children: ReactNode }) {
  const { basculer } = useJaime(id);
  const reduit = useReducedMotion();
  const dernier = useRef(0);
  const attente = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progres = useRef(new Animated.Value(0)).current;

  useEffect(
    () => () => {
      if (attente.current) clearTimeout(attente.current);
    },
    [],
  );

  const toucher = () => {
    const maintenant = Date.now();
    if (maintenant - dernier.current < DOUBLE_TOUCHER_MS) {
      dernier.current = 0;
      if (attente.current) clearTimeout(attente.current);
      attente.current = null;
      basculer(true);
      progres.setValue(0);
      Animated.sequence([
        Animated.timing(progres, { toValue: 1, duration: reduit ? 1 : 160, useNativeDriver: true }),
        Animated.delay(420),
        Animated.timing(progres, { toValue: 0, duration: reduit ? 1 : 200, useNativeDriver: true }),
      ]).start();
      return;
    }
    dernier.current = maintenant;
    if (onSimple) {
      if (attente.current) clearTimeout(attente.current);
      attente.current = setTimeout(() => {
        attente.current = null;
        onSimple();
      }, DOUBLE_TOUCHER_MS);
    }
  };

  return (
    <Pressable onPress={toucher} accessible={false}>
      {children}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.coeur,
          { opacity: progres, transform: [{ scale: reduit ? 1 : progres.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] },
        ]}
      >
        <View style={styles.coeurFond}>
          <Ionicons name="heart" size={56} color="#ffffff" />
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bouton: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 8, borderRadius: 999 },
  texte: { ...TYPO.texte, fontSize: 14 },
  coeur: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  coeurFond: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: COEUR },
});
