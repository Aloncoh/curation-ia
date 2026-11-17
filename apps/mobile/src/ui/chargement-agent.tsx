/**
 * Chargement : un agent, et les couleurs des six agents qui tournent autour de lui (demande de
 * l'utilisateur du 2026-11-17 : « lors d'un chargement on met un agent IA qui tourne »).
 *
 * Décisions (skill animate-expo) :
 * - but : indiquer un état (on attend le serveur), rien de plus ;
 * - outil : animation CSS de Reanimated (boucle sans état), sur le fil d'interface ;
 * - seule la rotation de l'anneau est animée (`transform`), à vitesse constante, comme tout
 *   indicateur de progression ; l'agent garde son propre dandinement ;
 * - réduction des animations : l'anneau reste immobile, l'agent aussi.
 */

import { StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { IDS_PERSONNAGES, PERSONNAGES, Personnage, type IdPersonnage } from './personnage';

const TOURNE = { from: { transform: [{ rotate: '0deg' }] }, to: { transform: [{ rotate: '360deg' }] } };

export function ChargementAgent({ id = 'nodi', taille = 132 }: { id?: IdPersonnage; taille?: number }) {
  const reduit = useReducedMotion();
  const point = Math.max(Math.round(taille / 11), 6);
  const rayon = taille / 2 - point / 2;
  return (
    <View style={[styles.cadre, { width: taille, height: taille }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View
        style={[
          styles.anneau,
          reduit ? null : { animationName: TOURNE, animationDuration: '1600ms', animationIterationCount: 'infinite', animationTimingFunction: 'linear' },
        ]}
      >
        {IDS_PERSONNAGES.map((agent, i) => {
          const angle = (i / IDS_PERSONNAGES.length) * 2 * Math.PI;
          return (
            <View
              key={agent}
              style={{
                position: 'absolute',
                width: point,
                height: point,
                borderRadius: point / 2,
                backgroundColor: PERSONNAGES[agent].couleur,
                left: taille / 2 - point / 2 + rayon * Math.cos(angle),
                top: taille / 2 - point / 2 + rayon * Math.sin(angle),
              }}
            />
          );
        })}
      </Animated.View>
      <Personnage id={id} hauteur={taille * 0.56} />
    </View>
  );
}

/** Version courte, pour la suite d'une liste : les six points qui tournent, sans agent. */
export function PointsQuiTournent({ taille = 34 }: { taille?: number }) {
  const reduit = useReducedMotion();
  const point = 6;
  const rayon = taille / 2 - point / 2;
  return (
    <Animated.View
      style={[
        { width: taille, height: taille },
        reduit ? null : { animationName: TOURNE, animationDuration: '1200ms', animationIterationCount: 'infinite', animationTimingFunction: 'linear' },
      ]}
    >
      {IDS_PERSONNAGES.map((agent, i) => {
        const angle = (i / IDS_PERSONNAGES.length) * 2 * Math.PI;
        return (
          <View
            key={agent}
            style={{
              position: 'absolute',
              width: point,
              height: point,
              borderRadius: point / 2,
              backgroundColor: PERSONNAGES[agent].couleur,
              left: taille / 2 - point / 2 + rayon * Math.cos(angle),
              top: taille / 2 - point / 2 + rayon * Math.sin(angle),
            }}
          />
        );
      })}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cadre: { alignItems: 'center', justifyContent: 'center' },
  anneau: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
});
