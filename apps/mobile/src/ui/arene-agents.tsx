/**
 * Arène de la page d'inscription : le manège des six agents du projet.
 *
 * Demande de l'utilisateur du 2026-12-03 : « je veux que ça tourne automatiquement, qu'à chaque
 * fois que ça tourne il y a un nouvel agent ». L'anneau tourne d'un cran chaque fois que le
 * présentateur change ; celui qui arrive devant est grand et net, les autres attendent autour.
 * Demandes du 2026-11-17 conservées : pas de saut, pas de mascotte violette, ils tournent la tête
 * et regardent le doigt (calculs : src/ui/arene-vie.ts).
 *
 * Décisions (skill animate-expo) : écran vu rarement, donc budget de fantaisie admis ; but : montrer
 * qui se présente. Le tour est une valeur partagée animée sur le fil d'interface (courbe de
 * déplacement à l'écran, 760 ms) ; les têtes sont calculées à chaque image (`useFrameCallback`),
 * sans rendu React ; `transform` et opacité seulement. Réduction des animations : l'anneau passe
 * d'un agent à l'autre sans glisser et rien ne se balance.
 */

import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useFrameCallback, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { angleDe, creer, place, plusCourt, vivre, type Agent, type Attention } from './arene-vie';
import { IDS_PERSONNAGES, Personnage } from './personnage';

/** Hauteur de l'agent de devant ; les autres sont réduits, jamais agrandis (image toujours nette). */
const TAILLE = 144;
const LARGEUR_OMBRE = 100;
const NOMBRE = IDS_PERSONNAGES.length;
/** Durée d'un cran du manège, et sa courbe (déplacement à l'écran : lent, vif, lent). */
const TOUR_MS = 760;
const COURBE_TOUR = Easing.bezier(0.77, 0, 0.175, 1);

type Etat = { agents: Agent[]; temps: number };
type Partage<T> = { get(): T; set(valeur: T | ((ancienne: T) => T)): void };

function Acteur({ rang, etat, angle, largeur, hauteur }: { rang: number; etat: Partage<Etat>; angle: Partage<number>; largeur: number; hauteur: number }) {
  const style = useAnimatedStyle(() => {
    const e = etat.get();
    const a = e.agents[rang];
    if (!a) return { opacity: 0 };
    const p = place(rang, NOMBRE, angle.get(), largeur, hauteur);
    // Léger balancement, plus marqué pour celui de devant ; aucun quand rien ne doit bouger.
    const balance = e.temps > 0 ? Math.sin(e.temps * 2.1 + rang * 1.3) * (1.2 + 2.3 * p.avant) : 0;
    return {
      opacity: 0.45 + 0.55 * p.avant,
      // Devant passe devant : sept niveaux suffisent, et ne changent que pendant un tour.
      zIndex: 1 + Math.round(p.avant * 6),
      transform: [
        { translateX: p.x - TAILLE / 2 },
        // Les pieds restent au sol quelle que soit la taille.
        { translateY: p.sol - (TAILLE / 2) * (1 + p.echelle) },
        { perspective: 460 },
        { rotateY: `${a.tourne}deg` },
        { rotateX: `${a.bascule}deg` },
        { rotateZ: `${balance}deg` },
        { scale: p.echelle },
      ],
    };
  });
  return (
    <Animated.View style={[styles.acteur, style]}>
      <Personnage id={IDS_PERSONNAGES[rang]!} hauteur={TAILLE} rang={rang} regard={{ source: etat, rang }} />
    </Animated.View>
  );
}

/** Ombre au sol, sous chaque agent. */
function Ombre({ rang, angle, largeur, hauteur }: { rang: number; angle: Partage<number>; largeur: number; hauteur: number }) {
  const style = useAnimatedStyle(() => {
    const p = place(rang, NOMBRE, angle.get(), largeur, hauteur);
    return { opacity: 0.05 + 0.11 * p.avant, transform: [{ translateX: p.x - LARGEUR_OMBRE / 2 }, { translateY: p.sol - 8 }, { scale: p.echelle }] };
  });
  return <Animated.View style={[styles.ombre, style]} />;
}

/** `actif` : rang de l'agent qui se présente (il vient devant) ; -1 à l'accueil. */
export function AreneAgents({ hauteur, actif, attention, libelle }: { hauteur: number; actif: number; attention: Partage<Attention>; libelle: string }) {
  const reduit = useReducedMotion();
  const [cadre, setCadre] = useState({ largeur: 0, haut: 0 });
  const { largeur } = cadre;
  const etat = useSharedValue<Etat>({ agents: creer(NOMBRE), temps: 0 });
  const angle = useSharedValue(angleDe(actif, NOMBRE));
  const reglage = useSharedValue({ largeur: 0, hauteur, haut: 0 });

  useEffect(() => {
    reglage.set({ largeur: cadre.largeur, hauteur, haut: cadre.haut });
  }, [cadre, hauteur, reglage]);

  // Le présentateur change : le manège tourne d'un cran et amène le nouvel agent devant.
  useEffect(() => {
    const cible = plusCourt(angle.get(), angleDe(actif, NOMBRE));
    angle.set(reduit ? cible : withTiming(cible, { duration: TOUR_MS, easing: COURBE_TOUR }));
  }, [actif, angle, reduit]);

  const boucle = useFrameCallback((image) => {
    'worklet';
    const r = reglage.get();
    if (r.largeur <= 0) return;
    const dt = (image.timeSincePreviousFrame ?? 16) / 1000;
    const a = attention.get();
    const tour = angle.get();
    etat.set((e) => {
      'worklet';
      vivre(e.agents, dt, tour, r.largeur, r.hauteur, r.haut, TAILLE, a);
      // Nouvel objet : les styles animés voient le changement.
      return { agents: e.agents, temps: e.temps + dt };
    });
    if (a.reste > 0) attention.set({ x: a.x, y: a.y, reste: a.reste - dt });
  }, false);

  useEffect(() => {
    boucle.setActive(!reduit && largeur > 0);
    return () => boucle.setActive(false);
  }, [boucle, largeur, reduit]);

  return (
    <View
      onLayout={(e) => setCadre({ largeur: e.nativeEvent.layout.width, haut: e.nativeEvent.layout.y })}
      accessible
      accessibilityRole="image"
      accessibilityLabel={libelle}
      style={[styles.arene, { height: hauteur }]}
    >
      {largeur > 0 ? IDS_PERSONNAGES.map((id, i) => <Ombre key={`ombre-${id}`} rang={i} angle={angle} largeur={largeur} hauteur={hauteur} />) : null}
      {largeur > 0 ? IDS_PERSONNAGES.map((id, i) => <Acteur key={id} rang={i} etat={etat} angle={angle} largeur={largeur} hauteur={hauteur} />) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  arene: { alignSelf: 'stretch' },
  acteur: { position: 'absolute', top: 0, left: 0, width: TAILLE, height: TAILLE, alignItems: 'center', justifyContent: 'center' },
  ombre: { position: 'absolute', top: 0, left: 0, width: LARGEUR_OMBRE, height: 13, borderRadius: 7, backgroundColor: '#000000' },
});
