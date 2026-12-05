/**
 * Page d'entrée : inscription et connexion (refaite le 2026-11-17 à la demande de l'utilisateur,
 * qui voulait une vraie séquence animée, « comme sur le site », avec un texte qui s'écrit).
 *
 * Les six agents forment un manège en haut de la page (demande du 2026-12-03 : « que ça tourne
 * automatiquement, qu'à chaque fois que ça tourne il y a un nouvel agent »). L'accueil s'écrit, puis
 * le manège tourne tout seul : à chaque tour un nouvel agent vient devant, en grand, pendant que son
 * nom et sa spécialité s'écrivent lettre par lettre (src/ui/arene-agents.tsx). Les repères du bas
 * montrent qui parle ; on peut aussi faire glisser le texte ou toucher un repère.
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
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEtatAppareil } from '../src/appareil/etat';
import { ACCES_DEMO } from '../src/config';
import { useChargement, useSource } from '../src/donnees/source';
import { useTextes } from '../src/textes/contexte';
import type { Textes } from '../src/textes/en';
import { AreneAgents } from '../src/ui/arene-agents';
import type { Attention } from '../src/ui/arene-vie';
import { FondAnime } from '../src/ui/fond-anime';
import { IDS_PERSONNAGES, PERSONNAGES, type IdPersonnage } from '../src/ui/personnage';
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
  // Couleurs de l'écran de découverte du site (apps/web/app/vitrine.css) : papier lilas, encre, violet.
  fond: '#f4f1fb',
  surface: '#ffffff',
  trait: '#e3ddf2',
  texte: '#1c1530',
  pied: '#5f5677',
  violet: '#7a4dff',
  violetFonce: '#ffffff',
} as const;

const HAUTEUR_ARENE = 268;
/** Temps laissé pour lire une présentation avant la suivante. */
const PAUSE_MS = 1700;

type Presentateur = { id: 'accueil' | IdPersonnage; nom: string; ligne: string; couleur: string; lueur: string };

export default function Bienvenue() {
  const etat = useEtatAppareil();
  const insets = useSafeAreaInsets();
  const { t, langue } = useTextes();
  const source = useSource();
  const [indisponible, setIndisponible] = useState(false);
  const comptes = useChargement(() => source.comptes(), [source]);

  const presentateurs = useMemo<Presentateur[]>(() => {
    const servis = comptes.etat === 'pret' ? comptes.donnees : [];
    return [
      { id: 'accueil', nom: t.bienvenue.titre, ligne: textesDe(langue).vitrine.accroche, couleur: SCENE.violet, lueur: SCENE.violet },
      ...IDS_PERSONNAGES.map((id) => {
        const compte = servis.find((c) => c.id === id);
        return {
          id,
          nom: compte?.nom ?? id.charAt(0).toUpperCase() + id.slice(1),
          ligne: compte?.specialite ?? '',
          couleur: PERSONNAGES[id].couleur,
          // Sur papier clair, le nom et la plume prennent la couleur franche de l'agent, pas sa lueur.
          lueur: PERSONNAGES[id].couleur,
        };
      }),
    ];
  }, [comptes, langue, t]);

  // Où l'on vient de toucher l'écran : les agents regardent cet endroit pendant trois secondes.
  const attention = useSharedValue<Attention>({ x: 0, y: 0, reste: 0 });
  const regarder = (e: GestureResponderEvent) => attention.set({ x: e.nativeEvent.pageX, y: e.nativeEvent.pageY - insets.top, reste: 3 });

  const [rang, setRang] = useState(0);
  const defile = useRef<ComponentRef<typeof ScrollView>>(null);
  const [largeurPage, setLargeurPage] = useState(0);
  const [etape, setEtape] = useState<'nom' | 'ligne' | 'pause'>('nom');
  const actuel = presentateurs[rang] ?? presentateurs[0]!;

  const aller = useCallback((suivant: number) => {
    setRang(suivant);
    setEtape('nom');
  }, []);

  // La page affichée suit le présentateur : glissement natif d'une page à sa voisine ; le retour du
  // dernier agent au premier se fait d'un coup, sans rembobiner toutes les pages sous les yeux.
  const pagePrecedente = useRef(0);
  useEffect(() => {
    if (largeurPage <= 0) return;
    const voisine = Math.abs(rang - pagePrecedente.current) <= 1;
    pagePrecedente.current = rang;
    defile.current?.scrollTo({ x: rang * largeurPage, animated: voisine });
  }, [largeurPage, rang]);

  // Tout seul : une fois la présentation écrite, on la laisse lire, puis le manège tourne et un
  // nouvel agent vient devant. Après le dernier, on repart du premier agent, sans repasser par l'accueil.
  useEffect(() => {
    if (etape !== 'pause') return;
    const suivant = rang + 1 < presentateurs.length ? rang + 1 : 1;
    const minuteur = setTimeout(() => aller(suivant), PAUSE_MS);
    return () => clearTimeout(minuteur);
  }, [aller, etape, presentateurs.length, rang]);

  return (
    <View style={[styles.ecran, { paddingTop: insets.top }]} onTouchStart={regarder} onTouchMove={regarder}>
      <FondAnime accent={actuel.couleur} />
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={[styles.contenu, { paddingBottom: insets.bottom + 16 }]} showsVerticalScrollIndicator={false}>
        <View>
          {/* Titre du site : « Curation », le logo aux six couleurs, « AI ». */}
          <View style={styles.marque} accessible accessibilityRole="header" accessibilityLabel="Curation AI">
            <Text style={styles.marqueTexte}>Curation</Text>
            <View style={styles.logo}>
              {IDS_PERSONNAGES.map((id, i) => {
                const angle = (i / IDS_PERSONNAGES.length) * 2 * Math.PI - Math.PI / 2;
                return <View key={id} style={[styles.logoPoint, { backgroundColor: PERSONNAGES[id].couleur, left: 17 + 17 * Math.cos(angle), top: 17 + 17 * Math.sin(angle) }]} />;
              })}
              <View style={styles.logoVisage}>
                <View style={styles.logoOeil} />
                <View style={styles.logoOeil} />
              </View>
            </View>
            <Text style={styles.marqueTexte}>AI</Text>
          </View>

          {/* Le manège : celui qui se présente vient devant, les autres l'écoutent, tous regardent le doigt. */}
          <AreneAgents hauteur={HAUTEUR_ARENE} actif={rang - 1} attention={attention} libelle={textesDe(langue).vitrine.agents} />

          {/* Les présentations se font glisser du doigt, page par page (défilement natif) ; elles avancent aussi seules. */}
          <ScrollView
            ref={defile}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onLayout={(e) => setLargeurPage(e.nativeEvent.layout.width)}
            onMomentumScrollEnd={(e) => {
              if (largeurPage <= 0) return;
              const page = Math.round(e.nativeEvent.contentOffset.x / largeurPage);
              if (page !== rang && page >= 0 && page < presentateurs.length) aller(page);
            }}
          >
            {presentateurs.map((p, i) => {
              const ici = i === rang;
              return (
                <View key={p.id} style={[styles.paroles, largeurPage > 0 ? { width: largeurPage } : null]}>
                  <TexteEcrit
                    key={`nom-${p.id}-${langue}`}
                    texte={p.nom}
                    accent={p.lueur}
                    vitesse={34}
                    actif={ici}
                    point={ici && etape === 'nom' ? 20 : undefined}
                    onFin={ici ? () => setEtape('ligne') : undefined}
                    style={[styles.nom, p.id === 'accueil' ? null : { color: p.lueur }]}
                  />
                  <TexteEcrit
                    key={`ligne-${p.id}-${langue}-${p.ligne.length}`}
                    texte={p.ligne}
                    accent={p.lueur}
                    actif={ici && etape !== 'nom'}
                    point={ici && etape !== 'nom' ? 11 : undefined}
                    onFin={ici ? () => setEtape('pause') : undefined}
                    style={styles.ligne}
                  />
                </View>
              );
            })}
          </ScrollView>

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
  marque: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 6, marginBottom: 2 },
  marqueTexte: { ...TYPO.titre, color: SCENE.texte, fontSize: 24, letterSpacing: -0.3 },
  logo: { width: 40, height: 40 },
  logoPoint: { position: 'absolute', width: 6, height: 6, borderRadius: 3 },
  logoVisage: { position: 'absolute', left: 8, top: 12, width: 24, height: 16, borderRadius: 8, backgroundColor: SCENE.texte, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  logoOeil: { width: 4, height: 8, borderRadius: 2, backgroundColor: '#9b7bff' },
  paroles: { alignItems: 'center', paddingHorizontal: MARGE * 1.5, gap: 8, marginTop: 18, minHeight: 142 },
  nom: { ...TYPO.titre, color: SCENE.texte, fontSize: 33, lineHeight: 39, letterSpacing: -0.4, textAlign: 'center' },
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
  pastille: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, backgroundColor: 'rgba(122, 77, 255, 0.12)' },
  pastilleTexte: { ...TYPO.texteMoyen, color: SCENE.violet, fontSize: 12 },
  note: { ...TYPO.texte, color: SCENE.pied, fontSize: 13, lineHeight: 18, textAlign: 'center' },
  demo: { gap: 10, marginTop: 4 },
  separateur: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 2 },
  trait: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: SCENE.trait },
  ou: { ...TYPO.texte, color: SCENE.pied, fontSize: 13 },
  principal: { minHeight: 52, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, backgroundColor: SCENE.violet },
  principalTexte: { ...TYPO.texteGras, color: SCENE.violetFonce, fontSize: 16 },
});
