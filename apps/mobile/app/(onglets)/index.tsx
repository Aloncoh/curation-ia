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
import { Ionicons } from '@expo/vector-icons';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEtatAppareilFacultatif } from '../../src/appareil/etat';
import { useChargement, useSource, type PublicationAvecAuteur, type SourceDeDonnees } from '../../src/donnees/source';
import type { Publication } from '../../src/donnees/types';
import { estNouvelle, plusRecente } from '../../src/fil/activite';
import { Pouls } from '../../src/fil/pouls';
import { CORRESPONDANCES, ordonnerPourToi } from '../../src/fil/pour-toi';
import { INTERETS, type Interet } from '../../src/interets';
import { useTextes } from '../../src/textes/contexte';
import { ChargementAgent, PointsQuiTournent } from '../../src/ui/chargement-agent';
import { Etat } from '../../src/ui/elements';
import type { IdPersonnage } from '../../src/ui/personnage';
import { EnTeteOnglets, HAUTEUR_LIGNE } from '../../src/ui/en-tete';
import { Post } from '../../src/ui/post';
import { TYPO, couleurDuCompte, useTheme } from '../../src/ui/theme';

/** Arrivée du fil : il monte de quelques points en apparaissant (courbe de sortie, 280 ms). */
const ARRIVEE = { from: { opacity: 0, transform: [{ translateY: 14 }] }, to: { opacity: 1, transform: [{ translateY: 0 }] } };

/** « pour-toi » : le fil d'ouverture ; un centre d'intérêt : son sujet (source réelle) ; « abonnements » : exemples seulement. */
type OngletFil = 'pour-toi' | 'abonnements' | Interet;
type Natures = readonly Publication['nature'][];

/**
 * Avec la source réelle, l'application s'ouvre sur les actualités de l'IA (nouveaux modèles,
 * nouvelles fonctionnalités, annonces) ; les ressources pour construire ont leur propre onglet
 * (demande de l'utilisateur du 2026-11-17).
 */
const ACTUALITES: Natures = ['actualite'];

/** Estimation avant la première mesure : rangée du haut + onglets. */
const HAUTEUR_EN_TETE_INITIALE = HAUTEUR_LIGNE + 46;

type EtatFil =
  | { etat: 'chargement' }
  | { etat: 'erreur'; message: string }
  | { etat: 'pret'; elements: PublicationAvecAuteur[]; curseur: string | null; total: number | null; suite: 'repos' | 'chargement' | 'erreur' };

/** Première page du fil, puis la suite à la demande (fin de liste atteinte ou « Afficher plus »). */
function useFil(source: SourceDeDonnees, natures: Natures | undefined, comptes: readonly string[] | undefined, limite: number) {
  const [fil, setFil] = useState<EtatFil>({ etat: 'chargement' });
  const [essai, setEssai] = useState(0);
  const enCours = useRef(false);
  /** Heure de la dernière lecture réussie de la première page. */
  const [chargeLe, setChargeLe] = useState<Date | null>(null);
  const [rafraichit, setRafraichit] = useState(false);
  /** Numéro du fil affiché : une réponse arrivée après un changement de sujet ou de langue est ignorée. */
  const generation = useRef(0);

  useEffect(() => {
    let annule = false;
    enCours.current = false;
    generation.current += 1;
    setRafraichit(false);
    setFil({ etat: 'chargement' });
    source.fil({ limite, natures, comptes }).then(
      (page) => {
        if (annule) return;
        setFil({ etat: 'pret', elements: page.elements, curseur: page.curseurSuivant, total: page.total, suite: 'repos' });
        setChargeLe(new Date());
      },
      (erreur: unknown) => {
        if (!annule) setFil({ etat: 'erreur', message: erreur instanceof Error ? erreur.message : String(erreur) });
      },
    );
    return () => {
      annule = true;
    };
  }, [source, natures, comptes, limite, essai]);

  const chargerSuite = useCallback(() => {
    if (fil.etat !== 'pret' || !fil.curseur || enCours.current) return;
    enCours.current = true;
    const depart = fil.curseur;
    setFil({ ...fil, suite: 'chargement' });
    source.fil({ limite, natures, comptes, curseur: depart }).then(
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
  }, [fil, source, natures, comptes, limite]);

  const recharger = useCallback(() => setEssai((n) => n + 1), []);

  /** Tirer pour rafraîchir : relit la première page et garde la liste à l'écran pendant ce temps. */
  const rafraichir = useCallback(() => {
    if (fil.etat !== 'pret' || rafraichit) return;
    const depart = generation.current;
    setRafraichit(true);
    source
      .fil({ limite, natures, comptes })
      .then(
        (page) => {
          if (generation.current !== depart) return;
          setFil({ etat: 'pret', elements: page.elements, curseur: page.curseurSuivant, total: page.total, suite: 'repos' });
          setChargeLe(new Date());
        },
        // Échec : la liste déjà affichée reste, avec son heure de mise à jour inchangée.
        () => undefined,
      )
      .finally(() => {
        if (generation.current === depart) setRafraichit(false);
      });
  }, [fil.etat, rafraichit, source, natures, comptes, limite]);

  return { fil, chargerSuite, recharger, rafraichir, rafraichit, chargeLe };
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
  const appareil = useEtatAppareilFacultatif();
  const interets = appareil?.interets;
  // Source réelle : « Actualités » d'abord, puis un sujet par centre d'intérêt, ceux de la personne en tête.
  const sujet = reel && onglet !== 'pour-toi' && onglet !== 'abonnements' ? onglet : null;
  const natures = reel && !sujet ? ACTUALITES : undefined;
  const comptes = sujet ? CORRESPONDANCES[sujet].comptes : undefined;
  const { fil, chargerSuite, recharger, rafraichir, rafraichit, chargeLe } = useFil(source, natures, comptes, reel ? 30 : 50);
  // Les six agents, pour le pouls du fil (src/fil/pouls.tsx).
  const agents = useChargement(() => (reel ? source.comptes() : Promise.resolve([])), [source, reel]);
  const agentDuSujet = (sujet ? CORRESPONDANCES[sujet].comptes[0] : 'nodi') as IdPersonnage;
  const sujets = useMemo(() => {
    const choisis = interets ?? [];
    return [...INTERETS].sort((a, b) => Number(choisis.includes(b.id)) - Number(choisis.includes(a.id)));
  }, [interets]);
  // Source réelle : l'ordre du serveur (le plus récent d'abord) est gardé ; exemples : « Pour toi ».
  const elements = useMemo(
    () => (fil.etat !== 'pret' ? [] : reel ? fil.elements : ordonnerPourToi(fil.elements, interets ?? [])),
    [fil, interets, reel],
  );

  // Ce qui est nouveau se mesure contre la visite précédente : la valeur est figée à la première lecture
  // de la séance, puis l'appareil retient la publication la plus récente vue.
  const [vueAvant, setVueAvant] = useState<string | null | undefined>(undefined);
  const noterDerniereVue = appareil?.noterDerniereVue;
  const derniereVueGardee = appareil?.derniereVue ?? null;
  useEffect(() => {
    if (!reel || fil.etat !== 'pret') return;
    if (vueAvant === undefined) setVueAvant(derniereVueGardee);
    const recente = plusRecente(fil.elements);
    if (recente && noterDerniereVue && (derniereVueGardee === null || recente > derniereVueGardee)) noterDerniereVue(recente);
  }, [reel, fil, vueAvant, derniereVueGardee, noterDerniereVue]);
  const derniereVue = vueAvant ?? null;

  // Part de la rangée du haut déjà effacée (0 à HAUTEUR_LIGNE).
  const decalage = useSharedValue(0);
  const dernierY = useSharedValue(0);
  const surDefilement = useAnimatedScrollHandler({
    onScroll: (e) => {
      const y = Math.max(e.contentOffset.y, 0);
      const ecart = y - dernierY.get();
      dernierY.set(y);
      if (reduit) return;
      // Jamais plus effacée que ce qui a défilé : revenu en haut, le fil ne laisse pas de trou sous l'en-tête.
      decalage.set(Math.min(Math.max(decalage.get() + ecart, 0), HAUTEUR_LIGNE, y));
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
    dernierY.set(0);
    setOnglet(id);
  };
  // Une liste qui vient d'être (re)chargée repart du haut : la rangée de recherche est entière.
  const pret = fil.etat === 'pret';
  useEffect(() => {
    if (!pret) return;
    decalage.set(0);
    dernierY.set(0);
  }, [pret, decalage, dernierY]);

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

  const sujetFil = (id: OngletFil, libelle: string, icone: keyof typeof Ionicons.glyphMap, teinte: string) => {
    const actif = onglet === id;
    return (
      <Pressable
        key={id}
        onPress={() => choisirOnglet(id)}
        accessibilityRole="tab"
        accessibilityState={{ selected: actif }}
        accessibilityLabel={libelle}
        style={({ pressed }) => [styles.sujet, { borderColor: teinte, backgroundColor: actif ? teinte : 'transparent', opacity: pressed ? 0.8 : 1 }]}
      >
        <Ionicons name={icone} size={15} color={actif ? '#ffffff' : teinte} />
        <Text style={[styles.sujetTexte, { color: actif ? '#ffffff' : couleurs.encre }]}>{libelle}</Text>
      </Pressable>
    );
  };

  const haut = insets.top + hauteurEnTete;
  const ouvrir = (e: PublicationAvecAuteur, sources = false) =>
    router.push(`/publication/${encodeURIComponent(e.publication.id)}${sources ? '?sources=1' : ''}`);

  return (
    <View style={[styles.ecran, { backgroundColor: couleurs.fondFil }]}>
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
        // Chargement : l'agent du sujet choisi, les couleurs des six agents tournent autour de lui.
        <View style={[styles.chargement, { paddingTop: haut }]} accessibilityRole="progressbar" accessibilityLabel={t.fil.chargement}>
          <ChargementAgent id={agentDuSujet} />
        </View>
      ) : fil.etat === 'erreur' ? (
        <View style={{ paddingTop: haut }}>
          <Etat type="erreur" titre={t.fil.erreur} message={fil.message} action={{ libelle: t.commun.reessayer, onPress: recharger, icone: 'refresh' }} />
        </View>
      ) : (
        // L'arrivée du fil est animée une fois, sur son conteneur (jamais ligne par ligne dans une liste défilante).
        <Animated.View key={onglet} style={[styles.ecran, reduit ? null : { animationName: ARRIVEE, animationDuration: '280ms', animationTimingFunction: 'ease-out' }]}>
        <Animated.FlatList
          data={elements}
          keyExtractor={(e) => e.publication.id}
          onScroll={surDefilement}
          scrollEventThrottle={16}
          renderItem={({ item }) => (
            <Post
              element={item}
              nouveau={reel && estNouvelle(item, derniereVue)}
              onOuvrir={() => ouvrir(item)}
              onSources={() => ouvrir(item, true)}
              onAuteur={() => router.push(`/compte/${encodeURIComponent(item.publication.compteId)}`)}
            />
          )}
          ListHeaderComponent={
            reel && onglet === 'pour-toi' && elements.length > 0 ? (
              <Pouls
                elements={elements}
                comptes={agents.etat === 'pret' ? agents.donnees : []}
                derniereVue={derniereVue}
                misAJour={chargeLe}
                onAgent={(id) => router.push(`/compte/${encodeURIComponent(id)}`)}
              />
            ) : undefined
          }
          refreshControl={
            reel ? <RefreshControl refreshing={rafraichit} onRefresh={rafraichir} tintColor={couleurs.lavandeEncre} colors={[couleurs.lavandeEncre]} progressViewOffset={haut} /> : undefined
          }
          ListEmptyComponent={<Etat type="vide" titre={t.fil.videTitre} message={t.fil.videMessage} />}
          onEndReached={chargerSuite}
          onEndReachedThreshold={0.6}
          ListFooterComponent={
            elements.length === 0 ? undefined : !reel ? (
              <Etat type="fin" titre={t.fil.finTitre} message={t.commun.nombreExemples(fil.total ?? elements.length)} />
            ) : fil.suite === 'chargement' ? (
              <View style={styles.suite} accessibilityRole="progressbar" accessibilityLabel={t.fil.chargement}>
                <PointsQuiTournent />
              </View>
            ) : fil.curseur ? (
              <Text onPress={chargerSuite} accessibilityRole="button" suppressHighlighting style={[styles.suite, styles.suiteTexte, { color: couleurs.lavandeEncre }]}>
                {partages.suivant}
              </Text>
            ) : (
              <Etat type="fin" titre={partages.fin} />
            )
          }
          contentContainerStyle={{ paddingTop: haut + 14, paddingBottom: 96 }}
          scrollIndicatorInsets={{ top: haut }}
        />
        </Animated.View>
      )}

      <Animated.View
        style={[styles.enTete, { top: insets.top }, styleEnTete]}
        onLayout={(e) => setHauteurEnTete(e.nativeEvent.layout.height)}
      >
        <EnTeteOnglets margeHaute={false} styleLigne={styleLigne}>
          {reel ? (
            // Sujets à toucher, chacun à la couleur de son agent ; les centres d'intérêt choisis viennent en premier.
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sujets} accessibilityRole="tablist">
              {sujetFil('pour-toi', t.fil.actualites, 'flash', couleurs.lavandeEncre)}
              {sujets.map((s) => sujetFil(s.id, t.interets[s.id], s.icone, couleurDuCompte(CORRESPONDANCES[s.id].comptes[0])))}
            </ScrollView>
          ) : (
            <View style={styles.onglets} accessibilityRole="tablist">
              {ongletFil('pour-toi', t.fil.pourToi)}
              {ongletFil('abonnements', t.fil.abonnements)}
            </View>
          )}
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
  sujets: { gap: 8, paddingHorizontal: 4, paddingTop: 8, paddingBottom: 10 },
  sujet: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5 },
  sujetTexte: { ...TYPO.texteMoyen, fontSize: 14 },
  suite: { paddingVertical: 24, alignSelf: 'center' },
  chargement: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 120 },
  suiteTexte: { ...TYPO.texteMoyen, fontSize: 15 },
});
