/**
 * Simulation minimale de Reanimated pour Jest.
 *
 * Pourquoi : avec Reanimated 4.7.1 et Worklets 0.13.0, ni la simulation officielle
 * (« setCSSEventHandler is not available in JSReanimated ») ni setUpTests()
 * (« runOnUISync is not supported on web ») ne se chargent sous Jest (essais du 2026-11-02).
 *
 * Ce que fait la simulation : composants animés = composants React Native ;
 * styles animés calculés au rendu ; withTiming se termine immédiatement et appelle
 * son rappel ; le suivi du défilement est neutre. Les mouvements eux-mêmes sont testés par les fonctions pures de
 * src/ouverture/chronologie.ts. La réduction des animations se pilote par
 * globalThis.__mouvementReduit.
 */

import { useRef } from 'react';
import { FlatList, Image, ScrollView, Text, View } from 'react-native';

const Animated = { View, Image, Text, ScrollView, FlatList, createAnimatedComponent: <T,>(composant: T) => composant };
export default Animated;

export const Easing = {
  linear: (t: number) => t,
  bezier: () => (t: number) => t,
  bezierFn: () => (t: number) => t,
};

export function useSharedValue<T>(initiale: T) {
  const ref = useRef<{ get(): T; set(v: T | ((ancienne: T) => T)): void } | null>(null);
  if (!ref.current) {
    let valeur = initiale;
    ref.current = {
      get: () => valeur,
      set: (v) => {
        valeur = typeof v === 'function' ? (v as (a: T) => T)(valeur) : v;
      },
    };
  }
  return ref.current;
}

export function useAnimatedStyle<S>(calcul: () => S): S {
  return calcul();
}

export function withTiming<T>(cible: T, _reglage?: unknown, rappel?: (termine?: boolean) => void): T {
  rappel?.(true);
  return cible;
}

export function useReducedMotion(): boolean {
  return (globalThis as { __mouvementReduit?: boolean }).__mouvementReduit === true;
}

/** Rappel d'image : jamais appelé sous Jest (aucune image n'est dessinée) ; la physique de l'arène est testée par ses fonctions pures. */
export function useFrameCallback(_rappel: unknown, _demarrage?: boolean) {
  return { setActive: (_actif: boolean) => undefined, isActive: false };
}

/** Défilement : le gestionnaire ne fait rien sous Jest (aucun défilement réel). */
export function useAnimatedScrollHandler(_gestionnaires: unknown) {
  return () => undefined;
}
