/**
 * Couverture d'une publication, reprise du site (apps/web/components/Couverture.tsx et
 * apps/web/app/globals.css) à la demande de l'utilisateur (2026-12-04, « reprends le front du
 * site », puis « oui, les logos ») :
 *
 * - **habituelle** : le fond de l'agent servi par le site (son avatar y est déjà dessiné, en bas à
 *   droite), un voile à gauche, l'étiquette du domaine, le logo du sujet dans une tuile blanche, une
 *   flèche de montage qui le désigne et le nom du sujet ; sans fond, un dégradé aux couleurs du
 *   sujet et de l'agent, et l'avatar de l'agent dans le coin ;
 * - **annonce** (actualité d'un éditeur de modèles dont la source donne le nom du produit) : fond
 *   sombre, arc de lumière, le sujet en petit en haut, la nouveauté en très gros, la signature de
 *   l'agent en bas ;
 * - **sans sujet** (une sélection) : le fond de l'agent voilé de sa couleur et le titre.
 *
 * Dessinée par l'application : aucune image générée, aucun texte inventé (le nom vient de l'adresse
 * officielle, le titre de la source). Le texte reste de gauche à droite, comme sur le site.
 * Écart avec le site : pas d'ombre portée sous les flèches ni de flou dans l'arc de lumière.
 */

import { textesDe } from '@curation/textes';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Image as ImageLocale, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { Visuel } from '../donnees/types';
import type { Sujet } from '../sujets/sujet';
import { useTextes } from '../textes/contexte';
import { image } from './images';
import { LogoSujet } from './logo';
import { TYPO, couleurDuCompte } from './theme';

type VisuelCouverture = Extract<Visuel, { type: 'couverture' }>;

/** Mélange de deux couleurs hexadécimales : `part` de la première (comme `color-mix` du site). */
export function melanger(a: string, b: string, part: number): string {
  const lire = (hex: string) => {
    const n = Number.parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
  };
  const [x, y] = [lire(a), lire(b)];
  return `#${x.map((c, i) => Math.round(c * part + y[i]! * (1 - part)).toString(16).padStart(2, '0')).join('')}`;
}

/** Pointe d'une flèche en `(x, y)`, orientée depuis le point de contrôle `(cx, cy)` ; renvoie aussi la base du trait. */
function pointe(cx: number, cy: number, x: number, y: number) {
  const l = Math.hypot(x - cx, y - cy);
  const [ux, uy] = [(x - cx) / l, (y - cy) / l];
  const [bx, by] = [x - ux * 12, y - uy * 12];
  const f = (n: number) => n.toFixed(1);
  return { base: `${f(bx)} ${f(by)}`, tete: `M${f(x)} ${f(y)}L${f(bx - uy * 8.5)} ${f(by + ux * 8.5)}L${f(bx + uy * 8.5)} ${f(by - ux * 8.5)}Z` };
}

/**
 * Flèches de montage qui désignent le logo : la variante et la couleur dépendent de l'identifiant du
 * post, pour que deux posts voisins ne se ressemblent pas. Repère du site : 160 × 90.
 */
export function fleches(graine: number): { couleur: string; cercle: string | null; traits: { d: string; tete: string }[] } {
  const variante = graine % 3;
  const p = variante === 0 ? pointe(80, 3, 61, 19) : pointe(80, 89, 61, 71);
  const d = variante === 0 ? `M98 9Q80 3 ${p.base}` : `M102 85Q80 89 ${p.base}`;
  return {
    couleur: graine % 2 ? '#ffd20a' : '#ff2d2d',
    cercle: variante === 2 ? 'M35 14C54 13 67 27 67 45C67 63 53 76 35 76C17 76 3 63 3 45C3 29 14 16 31 14.5' : null,
    traits: [{ d, tete: p.tete }],
  };
}

function Habituelle({ visuel, sujet, largeur, domaine }: { visuel: VisuelCouverture; sujet: Sujet; largeur: number; domaine: string }) {
  const agent = couleurDuCompte(visuel.compteId);
  const hauteur = (largeur * 9) / 16;
  const tuile = largeur * 0.3;
  const f = fleches(visuel.graine ?? 0);
  const personnage = image(`agent-${visuel.compteId}`);
  return (
    <>
      {visuel.fond ? (
        <Image source={{ uri: visuel.fond }} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={{ right: 0, bottom: 0 }} accessible={false} />
      ) : null}
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 160 90" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="voile" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#0e081a" stopOpacity={0.62} />
            <Stop offset="0.55" stopColor="#0e081a" stopOpacity={0.38} />
            <Stop offset="0.85" stopColor="#0e081a" stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id="fond" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={sujet.couleur} />
            <Stop offset="0.6" stopColor={melanger(sujet.couleur, '#6c47e8', 0.45)} />
            <Stop offset="1" stopColor="#2a1450" />
          </LinearGradient>
          <RadialGradient id="clair" cx="0" cy="0" r="0.9">
            <Stop offset="0" stopColor={melanger(sujet.couleur, '#ffffff', 0.45)} stopOpacity={1} />
            <Stop offset="0.6" stopColor={melanger(sujet.couleur, '#ffffff', 0.45)} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="agent" cx="1" cy="1" r="0.85">
            <Stop offset="0" stopColor={agent} stopOpacity={0.85} />
            <Stop offset="0.7" stopColor={agent} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        {visuel.fond ? (
          <Rect width="160" height="90" fill="url(#voile)" />
        ) : (
          <>
            <Rect width="160" height="90" fill="url(#fond)" />
            <Rect width="160" height="90" fill="url(#clair)" />
            <Rect width="160" height="90" fill="url(#agent)" />
            <Circle cx="132" cy="18" r="42" fill="#ffffff" opacity={0.1} />
          </>
        )}
        {[
          { trait: '#ffffff', large: 9 },
          { trait: f.couleur, large: 5 },
        ].map(({ trait, large }) => (
          <Path key={trait} d={[f.cercle, ...f.traits.map((t) => t.d)].filter(Boolean).join('')} fill="none" stroke={trait} strokeWidth={large} strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {[
          { trait: '#ffffff', large: 9 },
          { trait: f.couleur, large: 5 },
        ].map(({ trait, large }) => (
          <Path key={`tete-${trait}`} d={f.traits.map((t) => t.tete).join('')} fill={trait} stroke={trait} strokeWidth={large} strokeLinejoin="round" />
        ))}
      </Svg>
      <View style={styles.domaine}>
        <Text style={styles.domaineTexte}>{domaine}</Text>
      </View>
      <View style={[styles.tuile, { width: tuile, height: tuile, left: largeur * 0.07, top: (hauteur - tuile) / 2, borderRadius: tuile * 0.24 }]}>
        <LogoSujet logo={sujet.logo} couleur={sujet.couleur} taille={tuile * 0.62} />
      </View>
      <View style={[styles.titre, { left: largeur * 0.43, right: largeur * 0.06 }]}>
        <Text style={[styles.nom, sujet.nom.length > 13 ? styles.nomLong : null]} numberOfLines={3}>
          {sujet.nom}
        </Text>
        {sujet.detail ? (
          <Text style={styles.detail} numberOfLines={1}>
            {sujet.detail}
          </Text>
        ) : null}
      </View>
      {/* Le fond fourni porte déjà l'avatar de l'agent, en bas à droite. */}
      {!visuel.fond && personnage ? (
        <View style={[styles.agent, { borderColor: agent }]}>
          <ImageLocale source={personnage} style={styles.agentImage} accessible={false} />
        </View>
      ) : null}
    </>
  );
}

function Annonce({ visuel, sujet, titre, largeur, domaine }: { visuel: VisuelCouverture; sujet: Sujet; titre: string; largeur: number; domaine: string }) {
  const agent = couleurDuCompte(visuel.compteId);
  const personnage = image(`agent-${visuel.compteId}`);
  const pc = (n: number) => (largeur * n) / 100;
  const taille = titre.length > 44 ? { fontSize: pc(5.7), lineHeight: pc(5.7) * 1.12 } : titre.length > 20 ? { fontSize: pc(8), lineHeight: pc(8) * 1.06 } : { fontSize: pc(11), lineHeight: pc(11) * 1.03 };
  return (
    <>
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 160 90" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="arc" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0.14" stopColor={melanger(sujet.couleur, '#3d7bff', 0.8)} />
            <Stop offset="0.44" stopColor={melanger(sujet.couleur, agent, 0.45)} />
            <Stop offset="0.66" stopColor={agent} />
            <Stop offset="0.92" stopColor="#7a4dff" />
          </LinearGradient>
          <LinearGradient id="fondu" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0.62" stopColor="#07060c" stopOpacity={0} />
            <Stop offset="1" stopColor="#07060c" stopOpacity={0.5} />
          </LinearGradient>
        </Defs>
        {/* L'arc : une grande ellipse colorée qui monte du bas ; son halo, sans flou, est une ellipse plus large et pâle. */}
        <Ellipse cx="70.4" cy="124" rx="131" ry="70.5" fill="url(#arc)" opacity={0.2} transform="rotate(-5 70.4 124)" />
        <Ellipse cx="70.4" cy="126.9" rx="124.8" ry="67.5" fill="url(#arc)" transform="rotate(-5 70.4 126.9)" />
        <Rect width="160" height="90" fill="url(#fondu)" />
      </Svg>
      <View style={[styles.annonce, { paddingTop: pc(5.4), paddingHorizontal: pc(6), paddingBottom: pc(4.6) }]}>
        <View style={[styles.rangee, { gap: pc(2.2) }]}>
          <View style={[styles.petitLogo, { width: pc(6.6), height: pc(6.6), borderRadius: pc(6.6) * 0.28 }]}>
            <LogoSujet logo={sujet.logo} couleur={sujet.couleur} taille={pc(6.6) * 0.66} />
          </View>
          <Text style={[styles.annonceSujet, { fontSize: Math.max(pc(3.7), 11) }]} numberOfLines={1}>
            {sujet.nom}
          </Text>
        </View>
        <View style={[styles.annonceMilieu, { paddingBottom: pc(5) }]}>
          <Text style={[styles.annonceTitre, taille]} numberOfLines={3}>
            {titre}
          </Text>
        </View>
        <View style={[styles.rangee, { gap: pc(2) }]}>
          {personnage ? <ImageLocale source={personnage} style={{ width: pc(6.2), height: pc(6.2), borderRadius: pc(3.1), backgroundColor: '#ffffff' }} accessible={false} /> : null}
          <Text style={[styles.annonceSigne, { fontSize: Math.max(pc(3.4), 10.5) }]}>{visuel.agentNom ?? ''}</Text>
          <Text style={[styles.annonceSigne, styles.annonceDomaine, { fontSize: Math.max(pc(3.4), 10.5) }]}>{domaine}</Text>
        </View>
      </View>
    </>
  );
}

export function Couverture({ visuel }: { visuel: VisuelCouverture }) {
  const { langue } = useTextes();
  const t = textesDe(langue).post;
  const [largeur, setLargeur] = useState(0);
  const sujet = visuel.sujet ?? null;
  const teinte = couleurDuCompte(visuel.compteId);

  if (!sujet) {
    // Sans sujet unique : le fond de l'agent, voilé de sa couleur, et le titre. Rien n'y est inventé.
    const personnage = image(`agent-${visuel.compteId}`);
    return (
      <View style={[styles.cadre, styles.simple, { backgroundColor: teinte }]} accessible accessibilityRole="image" accessibilityLabel={visuel.titre}>
        {visuel.fond ? <Image source={{ uri: visuel.fond }} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} /> : null}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: teinte, opacity: visuel.fond ? 0.62 : 1 }]} />
        <Text style={styles.simpleTitre} numberOfLines={3}>
          {visuel.titre}
        </Text>
        {personnage ? <ImageLocale source={personnage} style={styles.simplePersonnage} accessible={false} /> : null}
      </View>
    );
  }

  const domaine = t.domaines[sujet.domaine];
  const annonce = visuel.annonce ?? null;
  return (
    <View
      style={[styles.cadre, { backgroundColor: annonce ? '#07060c' : '#1d1530' }]}
      onLayout={(e) => setLargeur(e.nativeEvent.layout.width)}
      accessible
      accessibilityRole="image"
      accessibilityLabel={t.couverture(annonce ?? sujet.nom)}
    >
      {largeur <= 0 ? null : annonce ? (
        <Annonce visuel={visuel} sujet={sujet} titre={annonce} largeur={largeur} domaine={domaine} />
      ) : (
        <Habituelle visuel={visuel} sujet={sujet} largeur={largeur} domaine={domaine} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Toujours de gauche à droite, comme sur le site : la composition ne se retourne pas en hébreu.
  cadre: { width: '100%', aspectRatio: 16 / 9, overflow: 'hidden', borderRadius: 16, direction: 'ltr' },
  domaine: { position: 'absolute', top: 12, left: 12, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(255, 255, 255, 0.92)' },
  domaineTexte: { ...TYPO.titre, fontSize: 12, color: '#24163d' },
  tuile: { position: 'absolute', alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff', overflow: 'hidden' },
  titre: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center', gap: 4 },
  nom: { ...TYPO.titre, color: '#ffffff', fontSize: 20, lineHeight: 22, letterSpacing: -0.2, textShadowColor: 'rgba(0, 0, 0, 0.35)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 14 },
  nomLong: { fontSize: 17, lineHeight: 19 },
  detail: { ...TYPO.texteGras, color: '#ffffff', fontSize: 13, opacity: 0.9 },
  agent: { position: 'absolute', right: 10, bottom: 10, padding: 3, borderRadius: 999, backgroundColor: '#ffffff', borderWidth: 2 },
  agentImage: { width: 22, height: 22, borderRadius: 11 },
  annonce: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'space-between' },
  rangee: { flexDirection: 'row', alignItems: 'center' },
  petitLogo: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff', overflow: 'hidden' },
  annonceSujet: { ...TYPO.texteMoyen, color: 'rgba(255, 255, 255, 0.92)', flexShrink: 1 },
  annonceMilieu: { flex: 1, justifyContent: 'center' },
  annonceTitre: { ...TYPO.texteMoyen, color: '#ffffff', letterSpacing: -0.6 },
  annonceSigne: { ...TYPO.texteGras, color: '#ffffff' },
  annonceDomaine: { ...TYPO.texteMoyen, marginLeft: 'auto', opacity: 0.85 },
  simple: { justifyContent: 'flex-end', padding: 16 },
  simpleTitre: { ...TYPO.titre, color: '#ffffff', fontSize: 24, lineHeight: 28, letterSpacing: -0.3, maxWidth: '68%' },
  simplePersonnage: { position: 'absolute', right: 12, bottom: 10, width: 76, height: 76, borderRadius: 38, borderWidth: 3, borderColor: 'rgba(255, 255, 255, 0.9)' },
});
