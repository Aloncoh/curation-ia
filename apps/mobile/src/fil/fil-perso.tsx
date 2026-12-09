/**
 * Fils « Pour vous » et « Enregistrés » de l'accueil, repris du site (2026-12-09) :
 * - « Pour vous » : en haut, ce que l'on suit (à cocher) ; dessous, parmi les 50 derniers posts,
 *   ceux d'une entreprise, d'un agent ou d'un thème suivis, ou du sujet d'un post aimé, dans l'ordre
 *   du fil, chacun avec sa raison (« Vous suivez Nodi ») ;
 * - « Enregistrés » : les posts enregistrés, du plus récent enregistrement au plus ancien.
 * Tout ce qui est suivi ou enregistré reste sur le téléphone. Rien n'est noté ni remonté.
 */

import { textesDe } from '@curation/textes';
import { useMemo } from 'react';
import { RefreshControl, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import Animated from 'react-native-reanimated';
import { useEtatAppareilFacultatif } from '../appareil/etat';
import { useChargement, useSource, type PublicationAvecAuteur } from '../donnees/source';
import { repertorier } from '../recherche/classement';
import { useTextes } from '../textes/contexte';
import { ChargementAgent } from '../ui/chargement-agent';
import { Etat } from '../ui/elements';
import { Post } from '../ui/post';
import { ChoixSuivis } from '../ui/suivre';
import { TYPO, useTheme } from '../ui/theme';
import { useDerniers } from './derniers';
import { aChoisi, pourVous } from './gouts';
import { texteRaison, useGouts } from './use-gouts';

/** Posts enregistrés absents des 50 derniers : lus un par un, vingt au plus. */
const MAX_LUS_A_PART = 20;

type Defilement = (e: NativeSyntheticEvent<NativeScrollEvent>) => void;

export function FilPerso({
  vue,
  haut,
  surDefilement,
  onOuvrir,
  onAuteur,
}: {
  vue: 'pour-vous' | 'gardes';
  haut: number;
  surDefilement: unknown;
  onOuvrir: (e: PublicationAvecAuteur, sources?: boolean) => void;
  onAuteur: (id: string) => void;
}) {
  const source = useSource();
  const { couleurs } = useTheme();
  const { t, langue } = useTextes();
  const g = textesDe(langue).gouts;
  const appareil = useEtatAppareilFacultatif();
  const gouts = useGouts();
  const derniers = useDerniers();
  const comptes = useChargement(() => source.comptes(), [source]);
  const gardes = appareil?.gardes ?? [];

  // Enregistrés : ceux des 50 derniers, puis les autres lus à part.
  const cleGardes = gardes.join(',');
  const aPart = useChargement(async () => {
    if (vue !== 'gardes' || derniers.etat !== 'pret') return [] as PublicationAvecAuteur[];
    const connus = new Set(derniers.donnees.map((e) => e.publication.id));
    const manquants = gardes.filter((id) => !connus.has(id)).slice(0, MAX_LUS_A_PART);
    const lus = await Promise.all(manquants.map((id) => source.publication(id).catch(() => null)));
    return lus.filter((e): e is PublicationAvecAuteur => e !== null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vue, derniers.etat, source, cleGardes]);

  const lignes = useMemo((): { element: PublicationAvecAuteur; raison: string | null }[] => {
    if (derniers.etat !== 'pret') return [];
    if (vue === 'pour-vous') return pourVous(derniers.donnees, gouts).map(({ element, raison }) => ({ element, raison: texteRaison(raison, g) }));
    const parId = new Map([...derniers.donnees, ...(aPart.etat === 'pret' ? aPart.donnees : [])].map((e) => [e.publication.id, e]));
    return gardes.flatMap((id) => (parId.has(id) ? [{ element: parId.get(id)!, raison: null }] : []));
  }, [derniers, vue, gouts, g, aPart, gardes]);

  const entreprises = useMemo(() => (derniers.etat === 'pret' ? repertorier(derniers.donnees, new Date()).entreprises.map((e) => e.cle) : []), [derniers]);

  if (derniers.etat === 'chargement') {
    return (
      <View style={[styles.attente, { paddingTop: haut }]} accessibilityRole="progressbar" accessibilityLabel={g.chargement}>
        <ChargementAgent />
      </View>
    );
  }
  if (derniers.etat === 'erreur') {
    return (
      <View style={{ paddingTop: haut }}>
        <Etat type="erreur" titre={textesDe(langue).fil.erreur} message={derniers.message} action={{ libelle: t.commun.reessayer, onPress: derniers.recharger, icone: 'refresh' }} />
      </View>
    );
  }

  const choisi = aChoisi(gouts);
  return (
    <Animated.FlatList
      data={lignes}
      keyExtractor={(l) => l.element.publication.id}
      onScroll={surDefilement as Defilement}
      scrollEventThrottle={16}
      renderItem={({ item }) => (
        <Post
          element={item.element}
          raison={item.raison}
          onOuvrir={() => onOuvrir(item.element)}
          onSources={() => onOuvrir(item.element, true)}
          onAuteur={() => onAuteur(item.element.publication.compteId)}
        />
      )}
      ListHeaderComponent={vue === 'pour-vous' ? <ChoixSuivis comptes={comptes.etat === 'pret' ? comptes.donnees : []} entreprises={entreprises} /> : undefined}
      ListEmptyComponent={
        vue === 'gardes' ? (
          aPart.etat === 'chargement' && gardes.length > 0 ? (
            <View style={styles.attente}>
              <ChargementAgent />
            </View>
          ) : (
            <Etat type="vide" titre={g.gardesVide} message={g.gardesVideTexte} />
          )
        ) : choisi ? (
          <Text style={[styles.vide, { color: couleurs.pied }]}>{g.aucunPost}</Text>
        ) : undefined
      }
      refreshControl={<RefreshControl refreshing={false} onRefresh={derniers.recharger} tintColor={couleurs.lavandeEncre} colors={[couleurs.lavandeEncre]} progressViewOffset={haut} />}
      contentContainerStyle={{ paddingTop: haut + 14, paddingBottom: 96 }}
      scrollIndicatorInsets={{ top: haut }}
    />
  );
}

const styles = StyleSheet.create({
  attente: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 120 },
  vide: { ...TYPO.texteMoyen, fontSize: 15, textAlign: 'center', paddingHorizontal: 24, paddingVertical: 24 },
});
