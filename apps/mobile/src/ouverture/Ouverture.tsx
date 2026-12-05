/**
 * Ouverture : les six avatars des comptes éditoriaux orbitent, se resserrent et
 * se réunissent au centre ; la mascotte principale naît de leur réunion puis
 * glisse jusqu'à sa place sur « Bienvenue » pendant que le fond s'efface.
 *
 * - Une seule valeur partagée (p) pilote tout, sur le fil d'interface (Reanimated).
 * - Aucune attente ajoutée : l'écran suivant est déjà prêt dessous ; un toucher termine l'animation.
 * - Ouvertures suivantes : version abrégée (apparition de la mascotte seulement).
 * - Réduction des animations : aucun mouvement ni changement d'échelle ; un fondu.
 * Visuels : avatars et mascotte réels (assets/brand), rien de nouveau dessiné.
 */

import { useCallback, useEffect, useRef } from 'react';
import { Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { image } from '../ui/images';
import { useTextes } from '../textes/contexte';
import { useTheme } from '../ui/theme';
import {
  DEBUT_ABREGEE,
  DUREE_ABREGEE_MS,
  DUREE_COMPLETE_MS,
  DUREE_PASSER_MS,
  DUREE_REDUITE_MS,
  TAILLE_AVATAR,
  TAILLE_HALO,
  TAILLE_MASCOTTE,
  etatAvatar,
  etatFil,
  etatHalo,
  etatMascotte,
  opaciteFond,
} from './chronologie';

/** Les six comptes éditoriaux, dans l'ordre de la maquette. */
const AVATARS = ['agent-nodi', 'agent-repo', 'agent-pyxo', 'agent-mova', 'agent-pulse', 'agent-radar'] as const;

/** Place de la mascotte sur « Bienvenue » (sous la zone sûre du haut) : son point de départ dans l'arène, d'où elle tombe avec les agents. */
export const MASCOTTE_BIENVENUE = { haut: 88, taille: 84 } as const;

export type CibleOuverture = { centreY: number; taille: number } | null;

export function Ouverture({
  abregee,
  cible,
  onFin,
  progressionFigee,
}: {
  abregee: boolean;
  /** Position finale de la mascotte ; `null` : elle s'efface sur place (utilisateur déjà entré). */
  cible: CibleOuverture;
  onFin: () => void;
  /** Aperçu seulement : image arrêtée à cette progression. */
  progressionFigee?: number;
}) {
  const reduit = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const { couleurs } = useTheme();
  const { t } = useTextes();
  const p = useSharedValue(progressionFigee ?? (abregee ? DEBUT_ABREGEE : 0));
  const fondu = useSharedValue(1);
  const fini = useRef(false);

  const terminer = useCallback(() => {
    if (fini.current) return;
    fini.current = true;
    onFin();
  }, [onFin]);

  const rappel = (termine?: boolean) => {
    'worklet';
    if (termine) scheduleOnRN(terminer);
  };

  useEffect(() => {
    if (progressionFigee != null) return;
    if (reduit) {
      fondu.set(withTiming(0, { duration: DUREE_REDUITE_MS, easing: Easing.linear }, rappel));
    } else {
      p.set(withTiming(1, { duration: abregee ? DUREE_ABREGEE_MS : DUREE_COMPLETE_MS, easing: Easing.linear }, rappel));
    }
    // L'animation part une seule fois, au montage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const passer = () => {
    if (progressionFigee != null) return;
    if (reduit) {
      fondu.set(withTiming(0, { duration: 120, easing: Easing.linear }, rappel));
      return;
    }
    const reste = 1 - p.get();
    p.set(withTiming(1, { duration: Math.max(60, Math.round(DUREE_PASSER_MS * reste)), easing: Easing.linear }, rappel));
  };

  const cx = width / 2;
  const cy = height / 2;
  const rayon = Math.min(width * 0.3, 118);
  const dyCible = cible ? cible.centreY - cy : null;
  const echelleCible = cible ? cible.taille / TAILLE_MASCOTTE : 1;

  const styleFond = useAnimatedStyle(() => ({ opacity: reduit ? fondu.get() : opaciteFond(p.get()) }));
  const styleFil = useAnimatedStyle(() => {
    const f = etatFil(p.get());
    return { opacity: f.opacite, transform: [{ scale: f.echelle }] };
  });
  const styleHalo = useAnimatedStyle(() => {
    const h = etatHalo(p.get());
    return { opacity: h.opacite, transform: [{ scale: h.echelle }] };
  });
  const styleMascotte = useAnimatedStyle(() => {
    if (reduit) {
      // Pas de mouvement : la mascotte est déjà à sa place, seul le fond s'efface.
      return {
        opacity: dyCible === null ? fondu.get() : 1,
        transform: [{ translateY: dyCible ?? 0 }, { scale: echelleCible }],
      };
    }
    const m = etatMascotte(p.get(), dyCible, echelleCible);
    return { opacity: m.opacite, transform: [{ translateY: m.y }, { scale: m.echelle }] };
  });

  return (
    <Pressable
      testID="ouverture"
      style={StyleSheet.absoluteFill}
      onPress={passer}
      accessibilityRole="button"
      accessibilityLabel={t.ouverture.libelle}
      accessibilityHint="Touchez pour passer"
    >
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: couleurs.feutre }, styleFond]} />
      {reduit ? null : (
        <>
          <Animated.View
            pointerEvents="none"
            style={[styles.halo, { backgroundColor: couleurs.lavande, left: cx - TAILLE_HALO / 2, top: cy - TAILLE_HALO / 2 }, styleHalo]}
          />
          {/* Le fil qui relie les comptes : signature « étiquettes cousues » des montages. */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.fil,
              { borderColor: couleurs.lavande, width: rayon * 2, height: rayon * 2, borderRadius: rayon, left: cx - rayon, top: cy - rayon },
              styleFil,
            ]}
          />
          {AVATARS.map((cle, i) => (
            <AvatarEnOrbite key={cle} cle={cle} index={i} p={p} gauche={cx - TAILLE_AVATAR / 2} haut={cy - TAILLE_AVATAR / 2} rayon={rayon} bord={couleurs.trait} />
          ))}
        </>
      )}
      <Animated.Image
        testID="ouverture-mascotte"
        source={image('mascotte-principale')}
        accessibilityIgnoresInvertColors
        style={[
          styles.mascotte,
          { left: cx - TAILLE_MASCOTTE / 2, top: cy - TAILLE_MASCOTTE / 2, borderColor: couleurs.trait, backgroundColor: couleurs.lueur },
          styleMascotte,
        ]}
      />
    </Pressable>
  );
}

function AvatarEnOrbite({
  cle,
  index,
  p,
  gauche,
  haut,
  rayon,
  bord,
}: {
  cle: string;
  index: number;
  p: SharedValue<number>;
  gauche: number;
  haut: number;
  rayon: number;
  bord: string;
}) {
  const style = useAnimatedStyle(() => {
    const e = etatAvatar(p.get(), index, rayon);
    return { opacity: e.opacite, transform: [{ translateX: e.x }, { translateY: e.y }, { scale: e.echelle }] };
  });
  return (
    <Animated.Image
      testID={`ouverture-${cle}`}
      source={image(cle)}
      accessibilityIgnoresInvertColors
      style={[styles.avatar, { left: gauche, top: haut, borderColor: bord }, style]}
    />
  );
}

const styles = StyleSheet.create({
  halo: { position: 'absolute', width: TAILLE_HALO, height: TAILLE_HALO, borderRadius: TAILLE_HALO / 2 },
  fil: { position: 'absolute', borderWidth: 1.5, borderStyle: 'dashed' },
  avatar: { position: 'absolute', width: TAILLE_AVATAR, height: TAILLE_AVATAR, borderRadius: TAILLE_AVATAR / 2, borderWidth: 1 },
  mascotte: { position: 'absolute', width: TAILLE_MASCOTTE, height: TAILLE_MASCOTTE, borderRadius: TAILLE_MASCOTTE / 2, borderWidth: 1 },
});
