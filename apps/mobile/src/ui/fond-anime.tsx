/**
 * Fond animé en couleurs de la page d'inscription (demande de l'utilisateur du 2026-11-17).
 *
 * De grandes taches aux couleurs des six agents dérivent lentement et se fondent les unes dans
 * les autres sous un flou ; une tache plus large, derrière la scène, prend la couleur de l'agent
 * qui se présente. Un voile sombre garde le texte lisible.
 *
 * Seuls `transform` est animé, sur le fil natif. Avec la réduction des animations, les couleurs
 * restent en place. Sur Android, le flou d'Expo est encore expérimental : les taches y sont
 * simplement plus discrètes, sans flou.
 */

import { BlurView } from 'expo-blur';
import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { COULEURS_AGENTS } from './theme';

interface Tache {
  couleur: string;
  taille: number;
  /** Position du centre, en % de l'écran. */
  x: number;
  y: number;
  /** Dérive, en points. */
  dx: number;
  dy: number;
  duree: number;
}

const c = (id: string) => COULEURS_AGENTS[id]?.couleur ?? '#7a6ed6';

const TACHES: readonly Tache[] = [
  { couleur: c('mova'), taille: 340, x: 12, y: 10, dx: 70, dy: 50, duree: 9000 },
  { couleur: c('pyxo'), taille: 300, x: 92, y: 26, dx: -80, dy: 60, duree: 11000 },
  { couleur: c('nodi'), taille: 320, x: 6, y: 56, dx: 90, dy: -50, duree: 12500 },
  { couleur: c('repo'), taille: 300, x: 96, y: 66, dx: -70, dy: -70, duree: 10000 },
  { couleur: c('pulse'), taille: 280, x: 30, y: 94, dx: 80, dy: -40, duree: 13500 },
  { couleur: c('radar'), taille: 300, x: 78, y: 100, dx: -60, dy: -60, duree: 11800 },
];

const AVEC_FLOU = Platform.OS !== 'android';

function TacheAnimee({ tache, rang, immobile }: { tache: Tache; rang: number; immobile: boolean }) {
  const phase = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (immobile) return;
    const derive = Animated.loop(
      Animated.sequence([
        Animated.timing(phase, { toValue: 1, duration: tache.duree, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(phase, { toValue: 0, duration: tache.duree, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    derive.start();
    return () => derive.stop();
  }, [immobile, phase, tache.duree]);

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: `${tache.x}%`,
        top: `${tache.y}%`,
        width: tache.taille,
        height: tache.taille,
        marginLeft: -tache.taille / 2,
        marginTop: -tache.taille / 2,
        borderRadius: tache.taille / 2,
        backgroundColor: tache.couleur,
        opacity: AVEC_FLOU ? 1 : 0.26,
        transform: [
          { translateX: phase.interpolate({ inputRange: [0, 1], outputRange: [0, tache.dx] }) },
          { translateY: phase.interpolate({ inputRange: [0, 1], outputRange: [0, tache.dy] }) },
          { scale: phase.interpolate({ inputRange: [0, 1], outputRange: [1, rang % 2 === 0 ? 1.25 : 0.85] }) },
        ],
      }}
    />
  );
}

export function FondAnime({ accent }: { accent: string }) {
  const immobile = useReducedMotion();
  return (
    <View style={styles.plein} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {TACHES.map((t, i) => (
        <TacheAnimee key={i} tache={t} rang={i} immobile={immobile} />
      ))}
      {/* Derrière la scène : la couleur de l'agent qui se présente. */}
      <View style={[styles.accent, { backgroundColor: accent, opacity: AVEC_FLOU ? 0.75 : 0.22 }]} />
      {AVEC_FLOU ? <BlurView intensity={100} tint="systemUltraThinMaterialDark" style={styles.plein} /> : null}
      <View style={[styles.plein, styles.voile]} />
    </View>
  );
}

const styles = StyleSheet.create({
  plein: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  accent: { position: 'absolute', top: 60, alignSelf: 'center', width: 300, height: 300, borderRadius: 150 },
  voile: { backgroundColor: 'rgba(12, 11, 16, 0.10)' },
});
