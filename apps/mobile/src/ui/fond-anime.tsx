/**
 * Fond animé en couleurs de la page d'inscription (demandes de l'utilisateur du 2026-11-17 :
 * un fond animé de couleur, « le fond ne bouge pas assez », puis « les couleurs bougent trop vite » :
 * les parcours durent maintenant de 19 à 30 secondes, sur un ton clair inspiré du papier lilas du site).
 *
 * De grandes taches aux couleurs des six agents parcourent l'écran sur de larges boucles, grossissent
 * et rétrécissent, pendant que l'ensemble tourne lentement ; un flou les fond les unes dans les
 * autres. Une tache, derrière l'arène, prend la couleur de l'agent qui se présente.
 *
 * Animations CSS de Reanimated (boucles sans état, sur le fil d'interface) ; `transform` seulement.
 * Aucun flou : par-dessus des couleurs en mouvement, il était recalculé à chaque image et faisait
 * saccader la page (retour de l'utilisateur du 2026-11-20). Les taches sont adoucies par des disques superposés.
 * Réduction des animations : les couleurs restent en place. Sur Android, le flou d'Expo est encore
 * expérimental : les taches y sont plus discrètes, sans flou.
 */

import { StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { COULEURS_AGENTS } from './theme';

interface Tache {
  couleur: string;
  taille: number;
  /** Position du centre, en % du cadre. */
  x: number;
  y: number;
  /** Amplitude du parcours, en points. */
  dx: number;
  dy: number;
  duree: number;
}

const c = (id: string) => COULEURS_AGENTS[id]?.couleur ?? '#7a6ed6';

const TACHES: readonly Tache[] = [
  { couleur: c('mova'), taille: 380, x: 22, y: 20, dx: 110, dy: 90, duree: 19000 },
  { couleur: c('pyxo'), taille: 340, x: 78, y: 28, dx: -120, dy: 100, duree: 23000 },
  { couleur: c('nodi'), taille: 360, x: 20, y: 55, dx: 120, dy: -95, duree: 26000 },
  { couleur: c('repo'), taille: 340, x: 82, y: 62, dx: -110, dy: -105, duree: 21000 },
  { couleur: c('pulse'), taille: 320, x: 36, y: 84, dx: 115, dy: -90, duree: 28000 },
  { couleur: c('radar'), taille: 340, x: 70, y: 88, dx: -105, dy: -100, duree: 24000 },
  { couleur: '#7a6ed6', taille: 300, x: 50, y: 44, dx: 95, dy: 110, duree: 30000 },
];

/** Parts de la taille d'une tache, du bord vers le centre. */
// Seize paliers très pâles : assez serrés pour que l'œil voie un dégradé, pas des cercles.
const ANNEAUX = Array.from({ length: 16 }, (_, k) => 1 - k * 0.058);
const TOUR = { from: { transform: [{ rotate: '0deg' }] }, to: { transform: [{ rotate: '360deg' }] } };

/** Parcours d'une tache : une boucle large en trois temps, avec un changement de taille. */
function parcours(t: Tache, rang: number) {
  const gros = rang % 2 === 0 ? 1.2 : 0.85;
  const petit = rang % 2 === 0 ? 0.88 : 1.15;
  return {
    '0%': { transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] },
    '33%': { transform: [{ translateX: t.dx }, { translateY: t.dy * 0.35 }, { scale: gros }] },
    '66%': { transform: [{ translateX: t.dx * 0.25 }, { translateY: t.dy }, { scale: petit }] },
    '100%': { transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] },
  };
}

export function FondAnime({ accent }: { accent: string }) {
  const immobile = useReducedMotion();
  return (
    <View style={styles.plein} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* Le cadre des taches déborde de l'écran et tourne lentement sur lui-même. */}
      <Animated.View
        style={[styles.cadre, immobile ? null : { animationName: TOUR, animationDuration: '150s', animationIterationCount: 'infinite', animationTimingFunction: 'linear' }]}
      >
        {TACHES.map((t, i) => (
          <Animated.View
            key={i}
            style={[
              { position: 'absolute', left: `${t.x}%`, top: `${t.y}%`, width: t.taille, height: t.taille, marginLeft: -t.taille / 2, marginTop: -t.taille / 2 },
              immobile ? null : { animationName: parcours(t, i), animationDuration: `${t.duree}ms`, animationIterationCount: 'infinite', animationTimingFunction: 'ease-in-out' },
            ]}
          >
            {/* Tache douce sans flou : des disques de plus en plus petits, superposés, plus denses au centre. */}
            {ANNEAUX.map((part) => {
              const taille = t.taille * part;
              return <View key={part} style={{ position: 'absolute', left: (t.taille - taille) / 2, top: (t.taille - taille) / 2, width: taille, height: taille, borderRadius: taille / 2, backgroundColor: t.couleur, opacity: 0.034 }} />;
            })}
          </Animated.View>
        ))}
      </Animated.View>
      {/* Derrière l'arène : la couleur de l'agent qui se présente. */}
      {ANNEAUX.map((part) => (
        <View key={part} style={[styles.accent, { width: 300 * part, height: 300 * part, borderRadius: 150 * part, top: 70 + 150 * (1 - part), backgroundColor: accent, opacity: 0.028 }]} />
      ))}
      <View style={[styles.plein, styles.voile]} />
    </View>
  );
}

const styles = StyleSheet.create({
  plein: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  cadre: { position: 'absolute', top: '-25%', left: '-45%', right: '-45%', bottom: '-25%' },
  accent: { position: 'absolute', alignSelf: 'center' },
  // Voile au ton du papier lilas du site : les couleurs restent douces, le texte sombre reste lisible.
  voile: { backgroundColor: 'rgba(244, 241, 251, 0.30)' },
});
