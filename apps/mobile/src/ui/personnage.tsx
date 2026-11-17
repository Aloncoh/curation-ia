/**
 * Un agent éditorial animé, comme sur l'accueil du site (apps/web/components/Personnages.tsx,
 * apps/web/app/vitrine.css) : le rendu fourni par l'utilisateur, détouré, yeux d'origine effacés
 * (assets/personnages, copiés de maquette/medias/agents), et des yeux lumineux redessinés par-dessus
 * qui glissent et clignent pendant que le personnage se dandine.
 *
 * Mêmes réglages que le site : position et taille des yeux en % de l'image, dandinement de −4° à 4°
 * sur 7 points de haut, clignement à 12 % de la hauteur. Seuls `transform` et `opacity` sont animés,
 * sur le fil natif. Avec la réduction des animations, le personnage reste immobile.
 */

import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

export type IdPersonnage = 'nodi' | 'repo' | 'pyxo' | 'mova' | 'pulse' | 'radar';

interface Fiche {
  image: ImageSourcePropType;
  /** Largeur / hauteur de l'image. */
  ratio: number;
  /** Couleur de la lueur des yeux. */
  lueur: string;
  /** Couleur de l'agent. */
  couleur: string;
  /** Yeux : x et y du centre, largeur, hauteur (en % de l'image), teinte claire. */
  yeux: readonly (readonly [number, number, number, number, string])[];
}

/** Données reprises telles quelles de apps/web/lib/personnages.ts. */
export const PERSONNAGES: Record<IdPersonnage, Fiche> = {
  nodi: { image: require('../../assets/personnages/nodi.webp'), ratio: 0.8399, lueur: '#3ef0a8', couleur: '#1fa77a', yeux: [[42.14, 35.67, 13.38, 18.54, '#b2fdeb'], [74.75, 42.28, 12.37, 18.26, '#b6fcec']] },
  repo: { image: require('../../assets/personnages/repo.webp'), ratio: 0.8427, lueur: '#4fd0ff', couleur: '#e8732f', yeux: [[38.29, 47.33, 13.29, 13.07, '#c0fcfd'], [65.66, 54.8, 12.97, 14.13, '#bdfbfc']] },
  pyxo: { image: require('../../assets/personnages/pyxo.webp'), ratio: 0.8722, lueur: '#4fb0ff', couleur: '#2f8fd8', yeux: [[35.02, 36.79, 12.7, 16.19, '#9de6fd'], [65.15, 45.88, 13.03, 15.62, '#a8e8fc']] },
  mova: { image: require('../../assets/personnages/mova.webp'), ratio: 1.1086, lueur: '#c39bff', couleur: '#9a5cf0', yeux: [[9.51, 48.08, 7.49, 17.57, '#f0cefc'], [33.14, 52.24, 10.37, 18.85, '#f1d2fd']] },
  pulse: { image: require('../../assets/personnages/pulse.webp'), ratio: 1.0738, lueur: '#ffc847', couleur: '#d99a12', yeux: [[67.49, 53.61, 10.61, 18.62, '#feefa4'], [93.27, 58.11, 11.36, 22.15, '#fdeca2']] },
  radar: { image: require('../../assets/personnages/radar.webp'), ratio: 1.152, lueur: '#40e8d8', couleur: '#12a6a0', yeux: [[50.9, 41.97, 9.45, 16.93, '#bcfdf5'], [73.61, 48.62, 6.9, 15.37, '#bbfdf5']] },
};

export const IDS_PERSONNAGES = Object.keys(PERSONNAGES) as IdPersonnage[];

export function Personnage({ id, hauteur, rang = 0 }: { id: IdPersonnage; hauteur: number; rang?: number }) {
  const fiche = PERSONNAGES[id];
  const largeur = hauteur * fiche.ratio;
  const immobile = useReducedMotion();
  const dandine = useRef(new Animated.Value(0)).current;
  const cligne = useRef(new Animated.Value(1)).current;
  const regard = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;

  useEffect(() => {
    if (immobile) return;
    const duree = 1500 + rang * 130;
    const corps = Animated.loop(
      Animated.sequence([
        Animated.timing(dandine, { toValue: 1, duration: duree, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(dandine, { toValue: 0, duration: duree, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    const paupieres = Animated.loop(
      Animated.sequence([
        Animated.delay(3000 + ((rang * 700) % 2400)),
        Animated.timing(cligne, { toValue: 0.12, duration: 70, useNativeDriver: true }),
        Animated.timing(cligne, { toValue: 1, duration: 120, useNativeDriver: true }),
      ]),
    );
    corps.start();
    paupieres.start();

    // Le regard se pose ailleurs toutes les secondes ou deux, d'un petit pas, comme sur le site quand personne ne le guide.
    const pas = largeur * 0.035;
    let minuteur: ReturnType<typeof setTimeout>;
    const regarder = () => {
      Animated.timing(regard, {
        toValue: { x: (Math.random() * 2 - 1) * pas, y: (Math.random() * 2 - 1) * pas * 0.6 },
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
      minuteur = setTimeout(regarder, 1100 + Math.random() * 1500);
    };
    minuteur = setTimeout(regarder, 500 + rang * 90);

    return () => {
      corps.stop();
      paupieres.stop();
      clearTimeout(minuteur);
      regard.stopAnimation();
    };
  }, [cligne, dandine, immobile, largeur, rang, regard]);

  return (
    <Animated.View
      style={{
        width: largeur,
        height: hauteur,
        transform: [
          { translateY: dandine.interpolate({ inputRange: [0, 1], outputRange: [0, -7] }) },
          { rotate: dandine.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '4deg'] }) },
        ],
      }}
    >
      <Image source={fiche.image} style={styles.image} resizeMode="contain" accessibilityIgnoresInvertColors />
      {fiche.yeux.map(([x, y, l, h, clair], k) => (
        <Animated.View
          key={k}
          style={[
            styles.oeil,
            {
              left: `${x - l / 2}%`,
              top: `${y - h / 2}%`,
              width: `${l}%`,
              height: `${h}%`,
              backgroundColor: clair,
              shadowColor: fiche.lueur,
              transform: [{ translateX: regard.x }, { translateY: regard.y }, { scaleY: cligne }],
            },
          ]}
        />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  image: { width: '100%', height: '100%' },
  oeil: { position: 'absolute', borderRadius: 999, shadowOpacity: 0.95, shadowRadius: 7, shadowOffset: { width: 0, height: 0 } },
});
