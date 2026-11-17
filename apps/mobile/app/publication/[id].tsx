/**
 * Page de publication : le même post, en entier (SPEC §6 bis), sans encadrés ni rubriques
 * techniques. Citations, témoignages, questions à tester, liens et origine de l'exemple
 * sont derrière « Sources ». Les mesures du dépôt et les catégories restent en base,
 * hors de l'affichage.
 */

import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useChargement, useSource } from '../../src/donnees/source';
import { LANGUE_DES_EXEMPLES } from '../../src/donnees/types';
import { useTextes } from '../../src/textes/contexte';
import { Attributions, Passages, Rubrique } from '../../src/ui/detail';
import { BarreHaut, BlocContenu, Etat, LienExterne } from '../../src/ui/elements';
import { Post } from '../../src/ui/post';
import { SourcesApi } from '../../src/ui/texte-api';
import { TYPO, useTheme } from '../../src/ui/theme';

export default function PagePublication() {
  const { id, sources } = useLocalSearchParams<{ id: string; sources?: string }>();
  const source = useSource();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { couleurs } = useTheme();
  const { t } = useTextes();
  const charge = useChargement(() => source.publication(String(id ?? '')), [source, id]);
  const retour = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <View style={[styles.ecran, { backgroundColor: couleurs.feutre }]}>
      <View style={{ paddingTop: insets.top }}>
        <BarreHaut titre={t.publication.titre} onRetour={retour} />
      </View>
      {charge.etat === 'chargement' ? (
        <Etat type="chargement" titre={t.publication.chargement} />
      ) : charge.etat === 'erreur' ? (
        <Etat type="erreur" titre={t.publication.erreur} message={charge.message} action={{ libelle: t.commun.reessayer, onPress: charge.recharger }} />
      ) : !charge.donnees ? (
        <Etat type="aucun" titre={t.publication.introuvable} message={t.publication.introuvableMessage} action={{ libelle: t.commun.retourAuFil, onPress: () => router.replace('/') }} />
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
          {(() => {
            const { publication: p } = charge.donnees;
            const passagesSections = p.sections.filter((s) => s.passages.length > 0);
            // Publication réelle : origine, traduction, passages cités et documents servis par l'API v1.
            const panneau = p.api ? (
              <SourcesApi publication={p} />
            ) : (
              <>
                <Text style={[styles.note, { color: couleurs.pied }]}>{t.post.origine}</Text>
                {p.titrePassages.length > 0 || passagesSections.length > 0 ? (
                  <Rubrique titre={t.detail.passagesCites(2)}>
                    <BlocContenu langue={LANGUE_DES_EXEMPLES} style={styles.groupe}>
                      <Passages passages={p.titrePassages} />
                      {passagesSections.map((s, i) => (
                        <View key={`${s.titre}-${i}`} style={styles.groupe}>
                          <Text style={[styles.section, { color: couleurs.pied }]}>{s.titre}</Text>
                          <Passages passages={s.passages} />
                        </View>
                      ))}
                    </BlocContenu>
                  </Rubrique>
                ) : null}
                {p.attributions.length > 0 ? (
                  <Rubrique titre={t.publication.benchmarksTemoignages}>
                    <Attributions attributions={p.attributions} />
                  </Rubrique>
                ) : null}
                {p.questionsATester.length > 0 ? (
                  <Rubrique titre={t.publication.questionsATester}>
                    <Text style={[styles.note, { color: couleurs.pied }]}>{t.publication.pasEncoreTeste}</Text>
                    <BlocContenu langue={LANGUE_DES_EXEMPLES} style={styles.groupe}>
                      {p.questionsATester.map((q, i) => (
                        <Text key={i} style={[styles.texte, { color: couleurs.encre }]}>
                          • {q}
                        </Text>
                      ))}
                    </BlocContenu>
                  </Rubrique>
                ) : null}
                {p.source || p.liens.length > 0 ? (
                  <Rubrique titre={t.publication.sources}>
                    {p.source ? <LienExterne libelle={p.source.libelle} url={p.source.url} /> : null}
                    {p.liens.map((l) => (
                      <LienExterne key={l.url} libelle={l.libelle} url={l.url} />
                    ))}
                  </Rubrique>
                ) : null}
              </>
            );
            return (
              <Post
                element={charge.donnees}
                complet
                sources={panneau}
                sourcesAuDepart={sources === '1'}
                onAuteur={() => router.push(`/compte/${encodeURIComponent(p.compteId)}`)}
              />
            );
          })()}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1 },
  note: { ...TYPO.texte, fontSize: 13, lineHeight: 18 },
  groupe: { gap: 8 },
  section: { ...TYPO.texteMoyen, fontSize: 13 },
  texte: { ...TYPO.texte, fontSize: 15, lineHeight: 21 },
});
