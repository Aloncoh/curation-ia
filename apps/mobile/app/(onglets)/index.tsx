/**
 * Fil : « Pour toi » et « Abonnements », sous la barre commune des onglets.
 * « Pour toi » est ordonné selon les centres d'intérêt (formule dans src/fil/pour-toi.ts).
 *
 * Fluidité, comme sur X : la rangée du haut (profil, recherche, messages, notifications)
 * suit le doigt et s'efface quand on descend, revient dès qu'on remonte ; les onglets
 * « Pour toi / Abonnements » restent visibles. Le mouvement suit le défilement sur le fil
 * d'interface (Reanimated) ; avec la réduction des animations, l'en-tête reste fixe.
 */

import { textesDe } from '@curation/textes';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEtatAppareilFacultatif } from '../../src/appareil/etat';
import { useSource, type PublicationAvecAuteur, type SourceDeDonnees } from '../../src/donnees/source';
import type { Publication } from '../../src/donnees/types';
import { ordonnerPourToi } from '../../src/fil/pour-toi';
import { useTextes } from '../../src/textes/contexte';
import { Etat, SqueletteFil } from '../../src/ui/elements';
import { EnTeteOnglets, HAUTEUR_LIGNE } from '../../src/ui/en-tete';
import { Post } from '../../src/ui/post';
import { TYPO, useTheme } from '../../src/ui/theme';

type OngletFil = 'pour-toi' | 'ressources' | 'abonnements';
type Natures = readonly Publication['nature'][];

/**
 * Avec la source réelle, l'application s'ouvre sur les actualités de l'IA (nouveaux modèles,
 * nouvelles fonctionnalités, annonces) ; les ressources pour construire ont leur propre onglet
 * (demande de l'utilisateur du 2026-11-17).
 */
const ACTUALITES: Natures = ['actualite'];
const RESSOURCES: Natures = ['projet'];

/** Estimation avant la première mesure : rangée du haut + onglets. */
const HAUTEUR_EN_TETE_INITIALE = HAUTEUR_LIGNE + 46;

type EtatFil =
  | { etat: 'chargement' }
  | { etat: 'erreur'; message: string }
  | { etat: 'pret'; elements: PublicationAvecAuteur[]; curseur: string | null; total: number | null; suite: 'repos' | 'chargement' | 'erreur' };

/** Première page du fil, puis la suite à la demande (fin de liste atteinte ou « Afficher plus »). */
function useFil(source: SourceDeDonnees, natures: Natures | undefined, limite: number) {
  const [fil, setFil] = useState<EtatFil>({ etat: 'chargement' });
  const [essai, setEssai] = useState(0);
  const enCours = useRef(false);

  useEffect(() => {
    let annule = false;
    enCours.current = false;
    setFil({ etat: 'chargement' });
    source.fil({ limite, natures }).then(
      (page) => {
        if (!annule) setFil({ etat: 'pret', elements: page.elements, curseur: page.curseurSuivant, total: page.total, suite: 'repos' });
      },
      (erreur: unknown) => {
        if (!annule) setFil({ etat: 'erreur', message: erreur instanceof Error ? erreur.message : String(erreur) });
      },
    );
    return () => {
      annule = true;
    };
  }, [source, natures, limite, essai]);

  const chargerSuite = useCallback(() => {
    if (fil.etat !== 'pret' || !fil.curseur || enCours.current) return;
    enCours.current = true;
    const depart = fil.curseur;
    setFil({ ...fil, suite: 'chargement' });
    source.fil({ limite, natures, curseur: depart }).then(
      (page) => {
        enCours.current = false;
        setFil((actuel) => {
          // Une réponse arrivée après un changement d'onglet ou de langue est ignorée.
          if (actuel.etat !== 'pret' || actuel.curseur !== depart) return actuel;
          const connus = new Set(actuel.elements.map((e) => e.publication.id));
          const nouveaux = page.elements.filter((e) => !connus.has(e.publication.id));
          return { ...actuel, elements: [...actuel.elements, ...nouveaux], curseur: page.curseurSuivant, suite: 'repos' };
        });
      },
      () => {
        enCours.current = false;
        setFil((actuel) => (actuel.etat === 'pret' && actuel.curseur === depart ? { ...actuel, suite: 'erreur' } : actuel));
      },
    );
  }, [fil, source, natures, limite]);

  const recharger = useCallback(() => setEssai((n) => n + 1), []);
  return { fil, chargerSuite, recharger };
}

export default function Fil() {
  const source = useSource();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { couleurs } = useTheme();
  const { t, langue } = useTextes();
  const reel = source.nature === 'api-v1';
  const partages = textesDe(langue).fil;
  const reduit = useReducedMotion();
  const [onglet, setOnglet] = useState<OngletFil>('pour-toi');
  const [hauteurEnTete, setHauteurEnTete] = useState(HAUTEUR_EN_TETE_INITIALE);
  const natures = !reel ? undefined : onglet === 'ressources' ? RESSOURCES : ACTUALITES;
  const { fil, chargerSuite, recharger } = useFil(source, natures, reel ? 30 : 50);
  const interets = useEtatAppareilFacultatif()?.interets;
  // Source réelle : l'ordre du serveur (le plus récent d'abord) est gardé ; exemples : « Pour toi ».
  const elements = useMemo(
    () => (fil.etat !== 'pret' ? [] : reel ? fil.elements : ordonnerPourToi(fil.elements, interets ?? [])),
    [fil, interets, reel],
  );

  // Part de la rangée du haut déjà effacée (0 à HAUTEUR_LIGNE).
  const decalage = useSharedValue(0);
  const dernierY = useSharedValue(0);
  const surDefilement = useAnimatedScrollHandler({
    onScroll: (e) => {
      const y = Math.max(e.contentOffset.y, 0);
      const ecart = y - dernierY.get();
      dernierY.set(y);
      if (reduit) return;
      decalage.set(Math.min(Math.max(decalage.get() + ecart, 0), HAUTEUR_LIGNE));
    },
    // À l'arrêt, la rangée ne reste jamais à moitié cachée.
    onMomentumEnd: () => {
      if (reduit) return;
      const cacher = decalage.get() > HAUTEUR_LIGNE / 2 && dernierY.get() > HAUTEUR_LIGNE;
      decalage.set(withTiming(cacher ? HAUTEUR_LIGNE : 0, { duration: 180 }));
    },
  });
  const styleEnTete = useAnimatedStyle(() => ({ transform: [{ translateY: -decalage.get() }] }));
  const styleLigne = useAnimatedStyle(() => ({ opacity: 1 - decalage.get() / HAUTEUR_LIGNE }));

  const choisirOnglet = (id: OngletFil) => {
    decalage.set(0);
    setOnglet(id);
  };

  const ongletFil = (id: OngletFil, libelle: string) => {
    const actif = onglet === id;
    return (
      <Pressable
        onPress={() => choisirOnglet(id)}
        accessibilityRole="tab"
        accessibilityState={{ selected: actif }}
        style={({ pressed }) => [styles.ongletFil, { backgroundColor: pressed ? couleurs.appui : 'transparent' }]}
      >
        <Text style={[styles.ongletTexte, { color: actif ? couleurs.encre : couleurs.pied }, actif ? TYPO.texteGras : TYPO.texteMoyen]}>{libelle}</Text>
        <View style={[styles.souligne, { backgroundColor: actif ? couleurs.lavandeEncre : 'transparent' }]} />
      </Pressable>
    );
  };

  const haut = insets.top + hauteurEnTete;
  const ouvrir = (e: PublicationAvecAuteur, sources = false) =>
    router.push(`/publication/${encodeURIComponent(e.publication.id)}${sources ? '?sources=1' : ''}`);

  return (
    <View style={[styles.ecran, { backgroundColor: couleurs.feutre }]}>
      {onglet === 'abonnements' ? (
        <View style={{ paddingTop: haut }}>
          <Etat
            type="vide"
            titre={t.fil.abonnementsTitre}
            message={t.fil.abonnementsMessage}
            action={{ libelle: t.fil.decouvrirComptes, onPress: () => router.push('/relations'), icone: 'people-outline' }}
          />
        </View>
      ) : fil.etat === 'chargement' ? (
        <View style={{ paddingTop: haut }}>
          <SqueletteFil />
        </View>
      ) : fil.etat === 'erreur' ? (
        <View style={{ paddingTop: haut }}>
          <Etat type="erreur" titre={t.fil.erreur} message={fil.message} action={{ libelle: t.commun.reessayer, onPress: recharger, icone: 'refresh' }} />
        </View>
      ) : (
        <Animated.FlatList
          data={elements}
          keyExtractor={(e) => e.publication.id}
          onScroll={surDefilement}
          scrollEventThrottle={16}
          renderItem={({ item }) => (
            <Post
              element={item}
              onOuvrir={() => ouvrir(item)}
              onSources={() => ouvrir(item, true)}
              onAuteur={() => router.push(`/compte/${encodeURIComponent(item.publication.compteId)}`)}
            />
          )}
          ListEmptyComponent={<Etat type="vide" titre={t.fil.videTitre} message={t.fil.videMessage} />}
          onEndReached={chargerSuite}
          onEndReachedThreshold={0.6}
          ListFooterComponent={
            elements.length === 0 ? undefined : !reel ? (
              <Etat type="fin" titre={t.fil.finTitre} message={t.commun.nombreExemples(fil.total ?? elements.length)} />
            ) : fil.suite === 'chargement' ? (
              <ActivityIndicator style={styles.suite} color={couleurs.pied} accessibilityLabel={t.fil.chargement} />
            ) : fil.curseur ? (
              <Text onPress={chargerSuite} accessibilityRole="button" suppressHighlighting style={[styles.suite, styles.suiteTexte, { color: couleurs.lavandeEncre }]}>
                {partages.suivant}
              </Text>
            ) : (
              <Etat type="fin" titre={partages.fin} />
            )
          }
          contentContainerStyle={{ paddingTop: haut, paddingBottom: 96 }}
          scrollIndicatorInsets={{ top: haut }}
        />
      )}

      <Animated.View
        style={[styles.enTete, { top: insets.top }, styleEnTete]}
        onLayout={(e) => setHauteurEnTete(e.nativeEvent.layout.height)}
      >
        <EnTeteOnglets margeHaute={false} styleLigne={styleLigne}>
          <View style={styles.onglets} accessibilityRole="tablist">
            {ongletFil('pour-toi', reel ? t.fil.actualites : t.fil.pourToi)}
            {reel ? ongletFil('ressources', t.fil.ressources) : null}
            {ongletFil('abonnements', t.fil.abonnements)}
          </View>
        </EnTeteOnglets>
      </Animated.View>
      {/* Zone de la barre d'état : opaque, au-dessus de l'en-tête qui glisse dessous. */}
      <View style={[styles.barreEtat, { height: insets.top, backgroundColor: couleurs.feutre }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1 },
  enTete: { position: 'absolute', left: 0, right: 0, zIndex: 1 },
  barreEtat: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2 },
  onglets: { flexDirection: 'row' },
  ongletFil: { flex: 1, alignItems: 'center', paddingTop: 10, minHeight: 46, justifyContent: 'space-between' },
  ongletTexte: { fontSize: 15 },
  souligne: { height: 4, width: 56, borderRadius: 2 },
  suite: { paddingVertical: 24, alignSelf: 'center' },
  suiteTexte: { ...TYPO.texteMoyen, fontSize: 15 },
});
