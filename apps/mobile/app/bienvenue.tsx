/**
 * Page d'entrée : inscription et connexion (refaite le 2026-11-17 à la demande de l'utilisateur,
 * qui voulait une vraie séquence animée, « comme sur le site », avec un texte qui s'écrit).
 *
 * Une scène sombre. La mascotte se présente la première, puis les six agents à tour de rôle :
 * chacun entre, se dandine, regarde autour de lui et cligne des yeux (mêmes réglages que le site,
 * src/ui/personnage.tsx) pendant que son nom et sa spécialité s'écrivent lettre par lettre. Les
 * repères du bas montrent qui parle ; on peut toucher la scène pour passer au suivant.
 *
 * Rien n'est inventé : la phrase d'accueil est celle du site, les spécialités sont celles que
 * sert l'API. Rien ne bloque : les boutons sont là dès l'arrivée. Avec la réduction des
 * animations, les textes apparaissent d'un coup et rien ne bouge.
 *
 * Connexion obligatoire dans le produit cible. Les trois modes de connexion sont affichés tels
 * qu'ils seront, mais aucun n'est encore branché (« Bientôt ») et n'envoie rien nulle part.
 * L'accès de démonstration est TEMPORAIRE (src/config.ts).
 */

import { Ionicons } from '@expo/vector-icons';
import { textesDe } from '@curation/textes';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEtatAppareil } from '../src/appareil/etat';
import { ACCES_DEMO } from '../src/config';
import { useChargement, useSource } from '../src/donnees/source';
import { MASCOTTE_BIENVENUE } from '../src/ouverture/Ouverture';
import { useTextes } from '../src/textes/contexte';
import type { Textes } from '../src/textes/en';
import { Avatar } from '../src/ui/elements';
import { FondAnime } from '../src/ui/fond-anime';
import { IDS_PERSONNAGES, PERSONNAGES, Personnage, type IdPersonnage } from '../src/ui/personnage';
import { Pressoir } from '../src/ui/pressoir';
import { TexteEcrit } from '../src/ui/texte-ecrit';
import { MARGE, TYPO } from '../src/ui/theme';

type Icone = keyof typeof Ionicons.glyphMap;
type Connexion = 'google' | 'apple' | 'email';

const CONNEXIONS: { icone: Icone; libelle: Connexion & keyof Textes['bienvenue'] }[] = [
  { icone: 'logo-google', libelle: 'google' },
  { icone: 'logo-apple', libelle: 'apple' },
  { icone: 'mail-outline', libelle: 'email' },
];

/** La scène garde ses couleurs quel que soit le thème : c'est une ouverture, pas un écran de lecture. */
const SCENE = {
  fond: '#0c0b10',
  surface: 'rgba(255, 255, 255, 0.07)',
  trait: 'rgba(255, 255, 255, 0.16)',
  texte: '#f6f4fb',
  // Presque blanc : le fond animé passe par des couleurs moyennes, un gris y perdrait son contraste.
  pied: '#ebe8f4',
  violet: '#b6adf6',
  violetFonce: '#15131b',
} as const;

const HAUTEUR_SCENE = 196;
const HAUTEUR_PERSONNAGE = 168;
/** Temps laissé pour lire une présentation avant la suivante. */
const PAUSE_MS = 1700;

type Presentateur = { id: 'mascotte' | IdPersonnage; nom: string; ligne: string; couleur: string; lueur: string };

export default function Bienvenue() {
  const etat = useEtatAppareil();
  const insets = useSafeAreaInsets();
  const { t, langue } = useTextes();
  const source = useSource();
  const reduit = useReducedMotion();
  const [indisponible, setIndisponible] = useState(false);
  const comptes = useChargement(() => source.comptes(), [source]);

  const presentateurs = useMemo<Presentateur[]>(() => {
    const servis = comptes.etat === 'pret' ? comptes.donnees : [];
    return [
      { id: 'mascotte', nom: t.bienvenue.titre, ligne: textesDe(langue).vitrine.accroche, couleur: '#7a6ed6', lueur: SCENE.violet },
      ...IDS_PERSONNAGES.map((id) => {
        const compte = servis.find((c) => c.id === id);
        return {
          id,
          nom: compte?.nom ?? id.charAt(0).toUpperCase() + id.slice(1),
          ligne: compte?.specialite ?? '',
          couleur: PERSONNAGES[id].couleur,
          lueur: PERSONNAGES[id].lueur,
        };
      }),
    ];
  }, [comptes, langue, t]);

  const [rang, setRang] = useState(0);
  const [etape, setEtape] = useState<'nom' | 'ligne' | 'pause'>('nom');
  const actuel = presentateurs[rang] ?? presentateurs[0]!;

  const aller = useCallback((suivant: number) => {
    setRang(suivant);
    setEtape('nom');
  }, []);

  // Entrée du présentateur : il monte un peu en apparaissant, son halo respire.
  const entree = useRef(new Animated.Value(0)).current;
  const halo = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    entree.setValue(0);
    Animated.timing(entree, { toValue: 1, duration: reduit ? 1 : 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [entree, rang, reduit]);
  useEffect(() => {
    if (reduit) return;
    const respiration = Animated.loop(
      Animated.sequence([
        Animated.timing(halo, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(halo, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    respiration.start();
    return () => respiration.stop();
  }, [halo, reduit]);

  // Une fois la présentation écrite, on la laisse lire, puis le suivant entre.
  useEffect(() => {
    if (etape !== 'pause') return;
    const minuteur = setTimeout(() => aller((rang + 1) % presentateurs.length), PAUSE_MS);
    return () => clearTimeout(minuteur);
  }, [aller, etape, presentateurs.length, rang]);

  // La mascotte de l'ouverture se pose au centre de la scène (src/ouverture/Ouverture.tsx).
  const hautScene = MASCOTTE_BIENVENUE.haut + MASCOTTE_BIENVENUE.taille / 2 - HAUTEUR_SCENE / 2;

  return (
    <View style={[styles.ecran, { paddingTop: insets.top }]}>
      <FondAnime accent={actuel.couleur} />
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={[styles.contenu, { paddingBottom: insets.bottom + 16 }]} bounces={false} showsVerticalScrollIndicator={false}>
        <View>
          <Pressable
            onPress={() => aller((rang + 1) % presentateurs.length)}
            accessibilityRole="button"
            accessibilityLabel={actuel.nom}
            style={[styles.scene, { marginTop: hautScene }]}
          >
            {[220, 164, 116].map((taille, i) => (
              <Animated.View
                key={taille}
                style={[
                  styles.halo,
                  {
                    width: taille,
                    height: taille,
                    borderRadius: taille / 2,
                    backgroundColor: actuel.couleur,
                    opacity: 0.1 + i * 0.07,
                    transform: [{ scale: halo.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05 + i * 0.02] }) }],
                  },
                ]}
              />
            ))}
            <Animated.View
              style={{
                opacity: entree,
                transform: [
                  { translateY: entree.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) },
                  { scale: entree.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) },
                ],
              }}
            >
              {actuel.id === 'mascotte' ? (
                <Avatar cle="mascotte-principale" taille={MASCOTTE_BIENVENUE.taille} />
              ) : (
                <Personnage key={actuel.id} id={actuel.id} hauteur={HAUTEUR_PERSONNAGE} rang={rang} />
              )}
            </Animated.View>
          </Pressable>

          <View style={styles.paroles}>
            <TexteEcrit
              key={`nom-${rang}-${langue}`}
              texte={actuel.nom}
              accent={actuel.lueur}
              vitesse={34}
              onFin={() => setEtape('ligne')}
              style={[styles.nom, actuel.id === 'mascotte' ? null : { color: actuel.lueur }]}
            />
            <TexteEcrit
              key={`ligne-${rang}-${langue}-${actuel.ligne.length}`}
              texte={actuel.ligne}
              accent={actuel.lueur}
              actif={etape !== 'nom'}
              onFin={() => setEtape('pause')}
              style={styles.ligne}
            />
          </View>

          <View style={styles.reperes} accessibilityRole="tablist">
            {presentateurs.map((p, i) => {
              const actif = i === rang;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => aller(i)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: actif }}
                  accessibilityLabel={p.nom}
                  hitSlop={8}
                  style={[styles.repere, { width: actif ? 26 : 9, backgroundColor: actif ? p.lueur : SCENE.trait }]}
                />
              );
            })}
          </View>
        </View>

        <View style={styles.bas}>
          {CONNEXIONS.map((c) => (
            <Pressoir
              key={c.libelle}
              onPress={() => setIndisponible(true)}
              accessibilityRole="button"
              accessibilityLabel={t.bienvenue[c.libelle]}
              accessibilityHint={t.commun.bientotDisponible}
              accessibilityState={{ disabled: true }}
              style={styles.connexion}
            >
              <Ionicons name={c.icone} size={20} color={SCENE.texte} />
              <Text style={styles.connexionTexte} numberOfLines={2}>
                {t.bienvenue[c.libelle]}
              </Text>
              <View style={styles.pastille}>
                <Text style={styles.pastilleTexte}>{t.commun.bientot}</Text>
              </View>
            </Pressoir>
          ))}
          {indisponible ? (
            <Text style={styles.note} accessibilityLiveRegion="polite">
              {t.bienvenue.connexionPasOuverte}
            </Text>
          ) : null}

          {ACCES_DEMO ? (
            <View style={styles.demo}>
              <View style={styles.separateur}>
                <View style={styles.trait} />
                <Text style={styles.ou}>{t.bienvenue.ou}</Text>
                <View style={styles.trait} />
              </View>
              <Pressoir onPress={etat.ouvrirDemo} accessibilityRole="button" accessibilityLabel={t.bienvenue.essayerDemo} style={styles.principal}>
                <Text style={styles.principalTexte}>{t.bienvenue.essayerDemo}</Text>
              </Pressoir>
              <Text style={styles.note}>{source.nature === 'api-v1' ? t.bienvenue.noteDemoReel : t.bienvenue.noteDemo}</Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: SCENE.fond },
  contenu: { flexGrow: 1, justifyContent: 'space-between', gap: 20 },
  scene: { height: HAUTEUR_SCENE, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute' },
  paroles: { alignItems: 'center', paddingHorizontal: MARGE * 1.5, gap: 8, marginTop: 18, minHeight: 142 },
  nom: { ...TYPO.titre, color: SCENE.texte, fontSize: 30, lineHeight: 35, letterSpacing: -0.5, textAlign: 'center' },
  ligne: { ...TYPO.texte, color: SCENE.pied, fontSize: 16, lineHeight: 22, textAlign: 'center', maxWidth: 330 },
  reperes: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7, marginTop: 6 },
  repere: { height: 9, borderRadius: 5 },
  bas: { paddingHorizontal: MARGE * 1.5, gap: 10 },
  connexion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 50,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: SCENE.trait,
    backgroundColor: SCENE.surface,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  connexionTexte: { flex: 1, ...TYPO.texteMoyen, color: SCENE.texte, fontSize: 15, lineHeight: 19 },
  pastille: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, backgroundColor: 'rgba(182, 173, 246, 0.18)' },
  pastilleTexte: { ...TYPO.texteMoyen, color: SCENE.violet, fontSize: 12 },
  note: { ...TYPO.texte, color: SCENE.pied, fontSize: 13, lineHeight: 18, textAlign: 'center' },
  demo: { gap: 10, marginTop: 4 },
  separateur: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 2 },
  trait: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: SCENE.trait },
  ou: { ...TYPO.texte, color: SCENE.pied, fontSize: 13 },
  principal: { minHeight: 52, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, backgroundColor: SCENE.violet },
  principalTexte: { ...TYPO.texteGras, color: SCENE.violetFonce, fontSize: 16 },
});
