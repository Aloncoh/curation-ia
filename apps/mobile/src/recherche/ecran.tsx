/**
 * Explorer : recherche des publications, comptes à découvrir et catégories. Le même écran sert deux
 * fois : en onglet de la barre du bas (« Explorer », à la place de Reels, demande de l'utilisateur
 * du 2026-12-03) et en plein écran depuis la barre de recherche du haut (app/recherche.tsx).
 *
 * Clavier : en plein écran, le champ prend le focus à l'ouverture ; en onglet, non (changer d'onglet
 * ne doit pas faire surgir le clavier). La liste reste défilable
 * au-dessus du clavier (KeyboardAvoidingView) ; un toucher sur un résultat
 * l'ouvre du premier coup même clavier ouvert (keyboardShouldPersistTaps) ;
 * faire défiler ferme le clavier (keyboardDismissMode).
 */

import { Ionicons } from '@expo/vector-icons';
import { textesDe } from '@curation/textes';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEtatAppareilFacultatif } from '../appareil/etat';
import { useChargement, useSource } from '../donnees/source';
import { LONGUEUR_MAX_REQUETE, type ReponseRecherche, type Tri } from './rechercher';
import { RepertoireActualites } from './repertoire';
import { CarteResultat } from '../ui/cartes';
import { useTextes } from '../textes/contexte';
import { Avatar, Etat, IconeDirection } from '../ui/elements';
import { MARGE, TYPO, couleurDuCompte, useTheme } from '../ui/theme';

const DELAI_SAISIE_MS = 250;

type EtatRecherche =
  | { type: 'vide' }
  | { type: 'chargement' }
  | { type: 'resultats'; reponse: ReponseRecherche; enCours: boolean }
  | { type: 'aucun'; reponse: ReponseRecherche }
  | { type: 'erreur'; message: string };

/** `dansOnglet` : onglet Explorer (ni retour ni clavier d'office ; les réglages restent à portée). */
export function EcranExplorer({ dansOnglet = false }: { dansOnglet?: boolean }) {
  const source = useSource();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { couleurs } = useTheme();
  const { t, langue } = useTextes();
  // Source réelle : les mots du site (catalogue partagé) ; exemples : ceux de la maquette.
  const reel = source.nature === 'api-v1';
  const partages = textesDe(langue).recherche;
  const { guillemets } = t.commun;
  const nombreDePublications = reel ? partages.resultats : t.commun.nombreExemples;
  const champ = useRef<ComponentRef<typeof TextInput>>(null);

  const [saisie, setSaisie] = useState('');
  const [requete, setRequete] = useState('');
  const [essai, setEssai] = useState(0);
  const [etat, setEtat] = useState<EtatRecherche>({ type: 'vide' });
  const [focus, setFocus] = useState(false);
  const [tri, setTri] = useState<Tri>('pertinence');
  // Recherches récentes, gardées sur l'appareil ; comptes réels à ouvrir d'un toucher.
  const appareil = useEtatAppareilFacultatif();
  const recentes = appareil?.recherches ?? [];
  const comptes = useChargement(() => (reel ? source.comptes() : Promise.resolve([])), [source, reel]);

  const suggestions = useChargement(() => source.suggestions(), [source]);
  // Nombre de publications couvertes : connu pour les exemples seulement (l'API v1 ne le donne pas).
  const total = useChargement(() => (reel ? Promise.resolve(null) : source.fil({ limite: 1 }).then((p) => p.total)), [source, reel]);

  // Recherche lancée après une courte pause de frappe, ou tout de suite avec la touche « Rechercher ».
  useEffect(() => {
    const minuteur = setTimeout(() => setRequete(saisie), DELAI_SAISIE_MS);
    return () => clearTimeout(minuteur);
  }, [saisie]);

  useEffect(() => {
    if (!requete.trim()) {
      setEtat({ type: 'vide' });
      return;
    }
    let annule = false;
    setEtat((e) => (e.type === 'resultats' ? { ...e, enCours: true } : { type: 'chargement' }));
    source.rechercher(requete, { tri }).then(
      (reponse) => {
        if (annule) return;
        setEtat(reponse.total > 0 ? { type: 'resultats', reponse, enCours: false } : { type: 'aucun', reponse });
        AccessibilityInfo.announceForAccessibility(
          reponse.total > 0 ? t.recherche.resultats(reponse.total) : t.recherche.aucunResultat,
        );
      },
      (erreur: unknown) => {
        if (!annule) setEtat({ type: 'erreur', message: erreur instanceof Error ? erreur.message : String(erreur) });
      },
    );
    return () => {
      annule = true;
    };
    // L'annonce vocale garde la langue du moment de la recherche ; changer de langue ne relance pas la recherche.
  }, [requete, source, essai, tri]);

  const effacer = () => {
    setSaisie('');
    setRequete('');
    champ.current?.focus();
  };
  const lancer = (texte: string) => {
    setSaisie(texte);
    setRequete(texte);
  };
  const retour = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const reponse = etat.type === 'resultats' || etat.type === 'aucun' ? etat.reponse : null;
  const termesProches = reponse?.termesProches ?? [];
  const nombreExemples = total.etat === 'pret' ? total.donnees : null;

  return (
    // En onglet, le papier lilas du réseau du site, sur lequel les cartes des posts se détachent.
    <View style={[styles.ecran, { backgroundColor: dansOnglet && reel ? couleurs.fondFil : couleurs.feutre }]}>
      <View style={[styles.haut, { paddingTop: insets.top + 6, borderBottomColor: couleurs.trait, backgroundColor: couleurs.feutre }]}>
        <View style={styles.ligne}>
          {dansOnglet ? null : (
            <Pressable onPress={retour} accessibilityRole="button" accessibilityLabel={t.commun.retourAuFil} hitSlop={10} style={styles.retour}>
              <IconeDirection name="chevron-back" size={26} color={couleurs.encre} />
            </Pressable>
          )}
          <View
            style={[
              styles.champ,
              dansOnglet && styles.champOnglet,
              { backgroundColor: couleurs.coton, borderColor: focus ? couleurs.focus : couleurs.trait },
            ]}
          >
            <Ionicons name="search" size={20} color={couleurs.pied} />
            <TextInput
              ref={champ}
              testID="champ-recherche"
              value={saisie}
              onChangeText={setSaisie}
              onSubmitEditing={() => {
                setRequete(saisie);
                appareil?.noterRecherche(saisie);
              }}
              onFocus={() => setFocus(true)}
              onBlur={() => setFocus(false)}
              autoFocus={!dansOnglet}
              placeholder={t.recherche.indication}
              placeholderTextColor={couleurs.pied}
              returnKeyType="search"
              enterKeyHint="search"
              inputMode="search"
              autoCorrect={false}
              autoCapitalize="none"
              spellCheck={false}
              maxLength={LONGUEUR_MAX_REQUETE}
              accessibilityLabel={reel ? partages.indice : t.recherche.champ}
              style={[styles.saisie, { color: couleurs.encre }]}
            />
            {etat.type === 'chargement' || (etat.type === 'resultats' && etat.enCours) ? (
              <ActivityIndicator size="small" color={couleurs.pied} accessibilityLabel={t.recherche.enCours} />
            ) : null}
            {saisie.length > 0 ? (
              <Pressable onPress={effacer} accessibilityRole="button" accessibilityLabel={t.recherche.effacerSaisie} hitSlop={12} style={styles.effacer}>
                <Ionicons name="close-circle" size={22} color={couleurs.pied} />
              </Pressable>
            ) : null}
          </View>
          {dansOnglet ? (
            <Pressable onPress={() => router.push('/reglages')} accessibilityRole="button" accessibilityLabel={textesDe(langue).reglages.titre} hitSlop={4} style={styles.retour}>
              <Ionicons name="settings-outline" size={24} color={couleurs.encre} />
            </Pressable>
          ) : null}
        </View>
        {dansOnglet ? (
          <Text style={[styles.titre, { color: couleurs.encre }]} accessibilityRole="header">
            {t.onglets.explorer}
          </Text>
        ) : null}
        {termesProches.length > 0 ? (
          <Text style={[styles.note, { color: couleurs.pied }]} testID="termes-proches">
            {t.recherche.termesProches}
            {termesProches.map((t) => `${guillemets(t.saisie)} ↔ ${t.equivalents.map(guillemets).join(', ')}`).join(' ; ')}
          </Text>
        ) : null}
      </View>

      <KeyboardAvoidingView style={styles.ecran} behavior="padding">
        <FlatList
          data={etat.type === 'resultats' ? etat.reponse.resultats : []}
          keyExtractor={(r) => r.publication.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          renderItem={({ item }) => (
            <CarteResultat
              element={{ publication: item.publication, auteur: item.auteur }}
              titre={item.titre}
              extrait={item.extrait}
              viaTermesProches={item.viaTermesProches}
              onOuvrir={() => {
                appareil?.noterRecherche(requete);
                router.push(`/publication/${encodeURIComponent(item.publication.id)}`);
              }}
            />
          )}
          ListHeaderComponent={
            etat.type === 'resultats' ? (
              <View>
                <Text style={[styles.compte, { color: couleurs.pied }]} accessibilityLiveRegion="polite">
                  {t.recherche.pour(nombreDePublications(etat.reponse.total), guillemets(etat.reponse.requete))}
                </Text>
                {reel ? (
                  <View style={styles.tri} accessibilityRole="radiogroup" accessibilityLabel={partages.tri}>
                    {(['pertinence', 'recents'] as const).map((choix) => {
                      const actif = tri === choix;
                      return (
                        <Pressable
                          key={choix}
                          onPress={() => setTri(choix)}
                          accessibilityRole="radio"
                          accessibilityState={{ checked: actif }}
                          style={[styles.puce, { backgroundColor: actif ? couleurs.actifFond : couleurs.lavandeVoile }]}
                        >
                          <Text style={[styles.puceTexte, { color: actif ? couleurs.actifTexte : couleurs.lavandeEncre }]}>{partages[choix]}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            etat.type === 'vide' && dansOnglet && reel ? (
              // Rien n'est cherché : les dernières publications du site, rangées (top du jour, entreprises).
              <RepertoireActualites />
            ) : etat.type === 'vide' ? (
              <Etat
                type="vide"
                compact
                titre={t.recherche.videTitre}
                message={reel ? partages.exploreIntro : t.recherche.videMessage}
              >
                {recentes.length > 0 ? (
                  <View style={styles.suggestions}>
                    <View style={styles.ligneTitre}>
                      <Text style={[styles.sousTitre, { color: couleurs.encre }]}>{t.recherche.recentes}</Text>
                      <Text onPress={() => appareil?.effacerRecherches()} accessibilityRole="button" suppressHighlighting style={[styles.lien, { color: couleurs.lavandeEncre }]}>
                        {t.recherche.effacerRecentes}
                      </Text>
                    </View>
                    <View style={styles.puces}>
                      {recentes.map((r) => (
                        <Pressable
                          key={r}
                          onPress={() => lancer(r)}
                          accessibilityRole="button"
                          accessibilityLabel={t.recherche.rechercherTerme(r)}
                          style={({ pressed }) => [styles.puce, styles.puceIcone, { backgroundColor: couleurs.coton, opacity: pressed ? 0.8 : 1 }]}
                        >
                          <Ionicons name="time-outline" size={15} color={couleurs.pied} />
                          <Text style={[styles.puceTexte, { color: couleurs.encre }]}>{r}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ) : null}
                {comptes.etat === 'pret' && comptes.donnees.length > 0 ? (
                  <View style={styles.suggestions}>
                    <Text style={[styles.sousTitre, { color: couleurs.encre }]}>{t.relations.comptesADecouvrir}</Text>
                    <View style={styles.agents}>
                      {comptes.donnees.map((c) => (
                        <Pressable
                          key={c.id}
                          onPress={() => router.push(`/compte/${encodeURIComponent(c.id)}`)}
                          accessibilityRole="button"
                          accessibilityLabel={t.relations.compteIA(c.nom, c.specialite ?? null)}
                          style={({ pressed }) => [styles.agent, { opacity: pressed ? 0.7 : 1 }]}
                        >
                          <Avatar cle={c.avatar} taille={48} anneau couleur={couleurDuCompte(c.id)} />
                          <Text style={[styles.agentNom, { color: couleurs.encre }]} numberOfLines={1}>
                            {c.nom}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ) : null}
                {suggestions.etat === 'pret' && suggestions.donnees.length > 0 ? (
                  <View style={styles.suggestions}>
                    <Text style={[styles.sousTitre, { color: couleurs.encre }]}>{t.recherche.categoriesExemples}</Text>
                    <View style={styles.puces}>
                      {suggestions.donnees.map((s) => (
                        <Pressable
                          key={s}
                          onPress={() => lancer(s)}
                          accessibilityRole="button"
                          accessibilityLabel={t.recherche.rechercherTerme(s)}
                          style={({ pressed }) => [styles.puce, { backgroundColor: couleurs.lavandeVoile, opacity: pressed ? 0.8 : 1 }]}
                        >
                          <Text style={[styles.puceTexte, { color: couleurs.lavandeEncre }]}>{s}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ) : null}
                {reel ? null : (
                  <Text style={[styles.note, styles.centre, { color: couleurs.pied }]}>
                    {t.recherche.formulations(guillemets('code review'), guillemets('revue de code'))}
                  </Text>
                )}
              </Etat>
            ) : etat.type === 'chargement' ? (
              <Etat type="chargement" compact titre={t.recherche.chargement} />
            ) : etat.type === 'aucun' ? (
              <Etat
                type="aucun"
                compact
                titre={t.recherche.aucunPour(guillemets(etat.reponse.requete))}
                message={reel ? partages.aucunResultatMessage : t.recherche.aucunMessage}
                action={{ libelle: t.recherche.effacerRecherche, onPress: effacer, icone: 'close' }}
              >
                {nombreExemples != null ? (
                  <Text style={[styles.note, styles.centre, { color: couleurs.pied }]}>
                    {t.recherche.porteeExemples(nombreDePublications(nombreExemples))}
                  </Text>
                ) : null}
              </Etat>
            ) : etat.type === 'erreur' ? (
              <Etat
                type="erreur"
                compact
                titre={t.recherche.erreur}
                message={etat.message}
                action={{ libelle: t.commun.reessayer, onPress: () => setEssai((n) => n + 1), icone: 'refresh' }}
              />
            ) : undefined
          }
          contentContainerStyle={{ paddingTop: 14, paddingBottom: (dansOnglet ? 0 : insets.bottom) + 24 }}
        />
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1 },
  haut: { paddingHorizontal: 8, paddingBottom: 10, gap: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  retour: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  champ: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    borderRadius: 999,
    borderWidth: 1.5,
    paddingStart: 14,
    paddingEnd: 6,
    marginEnd: 8,
  },
  // En onglet : pas de bouton de retour devant, les réglages derrière.
  champOnglet: { marginStart: 8, marginEnd: 0 },
  titre: { ...TYPO.titre, fontSize: 22, paddingHorizontal: 8, paddingTop: 4 },
  // Sur le web, le contour du navigateur doublerait la bordure de focus de la pilule (déjà visible).
  saisie: { flex: 1, ...TYPO.texte, fontSize: 17, paddingVertical: 10, minWidth: 0, ...Platform.select({ web: { outlineStyle: 'none' } as unknown as TextStyle }) },
  effacer: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  note: { ...TYPO.texte, fontSize: 13, lineHeight: 18, paddingHorizontal: MARGE - 8 },
  centre: { textAlign: 'center' },
  compte: { ...TYPO.texteMoyen, fontSize: 14, paddingHorizontal: MARGE, paddingBottom: 10 },
  suggestions: { alignSelf: 'stretch', gap: 8, marginTop: 4 },
  sousTitre: { ...TYPO.titreFort, fontSize: 15, textAlign: 'center' },
  puces: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  puce: { borderRadius: 999, paddingHorizontal: 14, minHeight: 36, justifyContent: 'center' },
  puceTexte: { ...TYPO.texteMoyen, fontSize: 14 },
  puceIcone: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ligneTitre: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 12 },
  lien: { ...TYPO.texteMoyen, fontSize: 14 },
  agents: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 14 },
  agent: { alignItems: 'center', gap: 4, width: 64 },
  agentNom: { ...TYPO.texteMoyen, fontSize: 13 },
  tri: { flexDirection: 'row', gap: 8, paddingHorizontal: MARGE, paddingBottom: 10 },
});
