/**
 * Un agent éditorial animé, comme sur l'accueil du site (apps/web/components/Personnages.tsx,
 * apps/web/app/vitrine.css) : le rendu fourni par l'utilisateur, détouré, yeux d'origine effacés
 * (assets/personnages, copiés de maquette/medias/agents), et des yeux lumineux redessinés par-dessus.
 *
 * Mêmes réglages que le site : position et taille des yeux en % de l'image, dandinement de −4° à 4°
 * sur 7 points de haut, clignement à 12 % de la hauteur.
 *
 * Seul : il se dandine et son regard se promène (animations CSS de Reanimated).
 * Piloté (`regard`) : son corps est animé par l'appelant, et ses yeux suivent la direction donnée,
 * lue à chaque image sur le fil d'interface. Réduction des animations : tout reste immobile.
 */

import { Image, StyleSheet, type ImageSourcePropType } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';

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

/** Direction du regard, lue sur le fil d'interface : `rx` et `ry` de -1 à 1 pour l'agent de rang donné. */
export interface Regard {
  source: { get(): { agents: { rx: number; ry: number }[] } };
  rang: number;
}

const DANDINE = { from: { transform: [{ translateY: 0 }, { rotate: '-4deg' }] }, to: { transform: [{ translateY: -7 }, { rotate: '4deg' }] } };
const CLIGNE = { '0%': { transform: [{ scaleY: 1 }] }, '93%': { transform: [{ scaleY: 1 }] }, '96%': { transform: [{ scaleY: 0.12 }] }, '100%': { transform: [{ scaleY: 1 }] } };

export function Personnage({ id, hauteur, rang = 0, regard }: { id: IdPersonnage; hauteur: number; rang?: number; regard?: Regard }) {
  const fiche = PERSONNAGES[id];
  const largeur = hauteur * fiche.ratio;
  const immobile = useReducedMotion();
  const pas = largeur * 0.055;
  // Regard qui se promène quand personne ne le guide.
  const PROMENADE = {
    '0%': { transform: [{ translateX: 0 }, { translateY: 0 }] },
    '22%': { transform: [{ translateX: pas * 0.8 }, { translateY: -pas * 0.3 }] },
    '48%': { transform: [{ translateX: -pas * 0.7 }, { translateY: pas * 0.2 }] },
    '74%': { transform: [{ translateX: pas * 0.3 }, { translateY: pas * 0.4 }] },
    '100%': { transform: [{ translateX: 0 }, { translateY: 0 }] },
  };
  const suivi = useAnimatedStyle(() => {
    if (!regard) return {};
    const a = regard.source.get().agents[regard.rang];
    return a ? { transform: [{ translateX: a.rx * pas }, { translateY: a.ry * pas * 0.7 }] } : {};
  });

  return (
    <Animated.View
      style={[
        { width: largeur, height: hauteur },
        immobile || regard ? null : { animationName: DANDINE, animationDuration: `${1500 + rang * 130}ms`, animationIterationCount: 'infinite', animationDirection: 'alternate', animationTimingFunction: 'ease-in-out' },
      ]}
    >
      <Image source={fiche.image} style={styles.image} resizeMode="contain" accessibilityIgnoresInvertColors />
      <Animated.View
        style={[
          styles.plein,
          regard ? suivi : immobile ? null : { animationName: PROMENADE, animationDuration: `${5200 + rang * 400}ms`, animationIterationCount: 'infinite', animationTimingFunction: 'ease-in-out' },
        ]}
      >
        {fiche.yeux.map(([x, y, l, h, clair], k) => (
          <Animated.View
            key={k}
            style={[
              styles.oeil,
              { left: `${x - l / 2}%`, top: `${y - h / 2}%`, width: `${l}%`, height: `${h}%`, backgroundColor: clair, shadowColor: fiche.lueur },
              immobile ? null : { animationName: CLIGNE, animationDuration: `${3600 + ((rang * 700) % 2400)}ms`, animationIterationCount: 'infinite', animationTimingFunction: 'linear' },
            ]}
          />
        ))}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  image: { width: '100%', height: '100%' },
  plein: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  oeil: { position: 'absolute', borderRadius: 999, shadowOpacity: 0.95, shadowRadius: 7, shadowOffset: { width: 0, height: 0 } },
});
