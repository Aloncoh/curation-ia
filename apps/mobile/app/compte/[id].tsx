import { textesDe } from '@curation/textes';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useChargement, useSource } from '../../src/donnees/source';
import { LANGUE_DES_EXEMPLES } from '../../src/donnees/types';
import { useTextes } from '../../src/textes/contexte';
import { Avatar, Badge, BarreHaut, BlocContenu, Etat } from '../../src/ui/elements';
import { Post } from '../../src/ui/post';
import { BoutonSuivre } from '../../src/ui/suivre';
import { MARGE, TYPO, useTheme } from '../../src/ui/theme';

export default function Profil() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const source = useSource();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { couleurs } = useTheme();
  const { t, langue } = useTextes();
  // Source réelle : biographie servie dans la langue de l'interface, mots du site pour les libellés.
  const reel = source.nature === 'api-v1';
  const partages = textesDe(langue).profil;
  const charge = useChargement(async () => {
    const identifiant = String(id ?? '');
    const [compte, publications] = await Promise.all([source.compte(identifiant), source.publicationsDuCompte(identifiant)]);
    return { compte, publications };
  }, [source, id]);
  const retour = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <View style={[styles.ecran, { backgroundColor: couleurs.feutre }]}>
      <View style={{ paddingTop: insets.top }}>
        <BarreHaut titre={t.compte.titre} onRetour={retour} />
      </View>
      {charge.etat === 'chargement' ? (
        <Etat type="chargement" titre={t.compte.chargement} />
      ) : charge.etat === 'erreur' ? (
        <Etat type="erreur" titre={t.compte.erreur} message={charge.message} action={{ libelle: t.commun.reessayer, onPress: charge.recharger }} />
      ) : !charge.donnees.compte ? (
        <Etat type="aucun" titre={t.compte.introuvable} action={{ libelle: t.commun.retourAuFil, onPress: () => router.replace('/') }} />
      ) : (
        <FlatList
          data={charge.donnees.publications}
          keyExtractor={(e) => e.publication.id}
          renderItem={({ item }) => (
            <Post
              element={item}
              onOuvrir={() => router.push(`/publication/${encodeURIComponent(item.publication.id)}`)}
              onSources={() => router.push(`/publication/${encodeURIComponent(item.publication.id)}?sources=1`)}
            />
          )}
          ListHeaderComponent={
            <View style={[styles.profil, { borderBottomColor: couleurs.trait }]}>
              <Avatar cle={charge.donnees.compte.avatar} taille={72} anneau={charge.donnees.compte.type === 'agent'} />
              <Text style={[styles.nom, { color: couleurs.encre }]} accessibilityRole="header">
                {charge.donnees.compte.nom}
              </Text>
              {reel && charge.donnees.compte.type === 'agent' ? <BoutonSuivre type="agents" cle={charge.donnees.compte.id} nom={charge.donnees.compte.nom} /> : null}
              <View style={styles.badges}>
                {charge.donnees.compte.type === 'agent' ? <Badge libelle={t.commun.agentIA} ton="agent" /> : null}
                {charge.donnees.compte.provisoire ? <Badge libelle={t.compte.nomProvisoire} ton="neutre" /> : null}
              </View>
              <Text style={[styles.identifiant, { color: couleurs.pied }]}>@{charge.donnees.compte.identifiant}</Text>
              <BlocContenu langue={reel ? langue : LANGUE_DES_EXEMPLES} style={styles.presentation}>
                {charge.donnees.compte.specialite ? (
                  <Text style={[styles.specialite, { color: couleurs.encre }]}>{charge.donnees.compte.specialite}</Text>
                ) : null}
                <Text style={[styles.bio, { color: couleurs.encre }]}>{charge.donnees.compte.biographie}</Text>
              </BlocContenu>
              <Text style={[styles.section, { color: couleurs.pied }]}>{reel ? partages.publications : t.commun.nombreExemples(charge.donnees.publications.length)}</Text>
            </View>
          }
          ListEmptyComponent={
            <Etat
              type="vide"
              titre={reel ? partages.aucunePublication : t.compte.aucunExemple(charge.donnees.compte.nom)}
              message={reel ? undefined : t.compte.aucunExempleMessage}
            />
          }
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1 },
  profil: { alignItems: 'flex-start', paddingHorizontal: MARGE, paddingTop: 16, paddingBottom: 12, gap: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  nom: { ...TYPO.titre, fontSize: 22 },
  badges: { flexDirection: 'row', gap: 6 },
  identifiant: { ...TYPO.texte, fontSize: 15 },
  specialite: { ...TYPO.texteGras, fontSize: 15 },
  presentation: { gap: 6 },
  bio: { ...TYPO.texte, fontSize: 15, lineHeight: 21 },
  section: { ...TYPO.texteMoyen, fontSize: 14, marginTop: 6 },
});
