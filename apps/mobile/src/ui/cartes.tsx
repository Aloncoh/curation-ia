/**
 * Visuel d'un post (montage d'exemple ou schéma) et ligne de résultat de recherche.
 * Le post complet du fil est dans src/ui/post.tsx.
 */

import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { PublicationAvecAuteur } from '../donnees/source';
import { LANGUE_DES_EXEMPLES, type Visuel } from '../donnees/types';
import type { Extrait, Segment } from '../recherche/rechercher';
import { useTextes } from '../textes/contexte';
import { Avatar, BadgeExemple, BlocContenu, TexteSurligne } from './elements';
import { image } from './images';
import { MARGE, TYPO, couleurDuCompte, useTheme } from './theme';

/** Visuel unique, arrondi, sans légende visible : la légende passe dans le libellé d'accessibilité. */
export function VisuelPublication({ visuel }: { visuel: Visuel | null }) {
  const { couleurs } = useTheme();
  if (!visuel) return null;
  if (visuel.type === 'montage') {
    const source = image(visuel.image);
    if (!source) return null;
    return (
      // Le cadre fixe le format 4:5 des montages ; l'image le remplit (le web ignore aspectRatio sur Image).
      <View style={[cartes.montage, { borderColor: couleurs.trait, backgroundColor: couleurs.coton }]}>
        <Image source={source} accessibilityLabel={[visuel.alt, visuel.legende].filter(Boolean).join('. ')} style={cartes.remplir} resizeMode="cover" />
      </View>
    );
  }
  if (visuel.type === 'image') {
    // Montage servi par le site : le cadre reprend ses proportions réelles.
    const proportion = visuel.largeur > 0 && visuel.hauteur > 0 ? visuel.largeur / visuel.hauteur : 4 / 5;
    return (
      <View style={[cartes.montage, { aspectRatio: proportion, borderColor: couleurs.trait, backgroundColor: couleurs.coton }]}>
        <Image source={{ uri: visuel.uri }} accessibilityLabel={visuel.alt} style={cartes.remplir} resizeMode="cover" />
      </View>
    );
  }
  if (visuel.type === 'couverture') {
    // Couverture à la couleur de l'agent : son fond servi par le site, voilé de sa couleur, le nom
    // du sujet en grand et le personnage de l'agent. Rien n'y est inventé.
    const teinte = couleurDuCompte(visuel.compteId);
    const personnage = image(`agent-${visuel.compteId}`);
    return (
      <View style={[cartes.couverture, { backgroundColor: teinte }]} accessible accessibilityRole="image" accessibilityLabel={visuel.titre}>
        {visuel.fond ? <Image source={{ uri: visuel.fond }} style={cartes.plein} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
        <View style={[cartes.plein, { backgroundColor: teinte, opacity: visuel.fond ? 0.62 : 1 }]} />
        <View style={[cartes.plein, cartes.ombreBas]} />
        <Text style={cartes.couvertureTitre} numberOfLines={3}>
          {visuel.titre}
        </Text>
        {personnage ? <Image source={personnage} style={cartes.personnage} accessibilityIgnoresInvertColors /> : null}
      </View>
    );
  }
  return (
    <View style={[cartes.schema, { borderColor: couleurs.trait }]} accessible accessibilityLabel={visuel.legende}>
      {visuel.elements.map((e, i) => (
        <View key={i} style={cartes.etape}>
          <Text style={[cartes.etapeNumero, { color: couleurs.lavandeEncre, borderColor: couleurs.trait }]}>{i + 1}</Text>
          <Text style={[cartes.etapeTexte, { color: couleurs.encre }]}>{e}</Text>
        </View>
      ))}
    </View>
  );
}

/** Diapositives d'un carrousel de l'API v1, sur la page du post : cartes à faire défiler, texte en anglais comme sur le site. */
export function Diapositives({ titre, diapositives, compteId }: { titre: string; diapositives: { libelle: string; texte: string }[]; compteId: string }) {
  const { couleurs } = useTheme();
  const teinte = couleurDuCompte(compteId);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel={titre} contentContainerStyle={cartes.carrousel}>
      {diapositives.map((d, i) => (
        <View key={i} style={[cartes.diapositive, { borderColor: teinte, backgroundColor: couleurs.coton }]}>
          <Text style={[cartes.diapoLibelle, { color: teinte }]}>{d.libelle}</Text>
          <Text style={[cartes.diapoTexte, { color: couleurs.encre }]}>{d.texte}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

/** Résultat de recherche : une ligne plate, avec les termes trouvés surlignés. */
export function CarteResultat({
  element,
  titre,
  extrait,
  viaTermesProches,
  onOuvrir,
}: {
  element: PublicationAvecAuteur;
  titre?: Segment[];
  extrait?: Extrait | null;
  viaTermesProches?: boolean;
  onOuvrir: () => void;
}) {
  const { couleurs } = useTheme();
  const { t } = useTextes();
  const { publication: p, auteur } = element;
  const apercu: Extrait | null = extrait ?? (p.description ? { champ: 'Aperçu', cle: 'apercu', segments: [{ texte: p.description, surligne: false }] } : null);
  return (
    <Pressable
      onPress={onOuvrir}
      accessibilityRole="button"
      accessibilityLabel={p.estExemple ? t.carte.exempleTitreAuteur(p.titre, auteur?.nom ?? null) : [p.titre, auteur?.nom].filter(Boolean).join('. ')}
      accessibilityHint={t.commun.ouvreLaPublication}
      style={({ pressed }) => [cartes.resultat, { borderBottomColor: couleurs.trait, backgroundColor: pressed ? couleurs.appui : couleurs.feutre }]}
    >
      <View style={cartes.tete}>
        <Avatar cle={auteur?.avatar} taille={24} />
        <Text style={[cartes.petit, { color: couleurs.pied }]} numberOfLines={1}>
          {auteur ? <Text style={[cartes.auteurNom, { color: couleurs.encre }]}>{auteur.nom}</Text> : null}
          {auteur ? `  @${auteur.identifiant}` : ''}
        </Text>
        {p.estExemple ? <BadgeExemple /> : null}
      </View>
      <BlocContenu langue={p.api?.langue ?? LANGUE_DES_EXEMPLES} style={cartes.contenu}>
        <TexteSurligne segments={titre ?? [{ texte: p.titre, surligne: false }]} style={[cartes.titre, { color: couleurs.encre }]} />
        {apercu ? (
          <View style={cartes.apercu}>
            {apercu.cle !== 'apercu' ? (
              <Text style={[cartes.champ, { color: couleurs.pied }]}>{t.carte.trouveDans(apercu.cle ? t.champs[apercu.cle] : apercu.champ)}</Text>
            ) : null}
            <TexteSurligne segments={apercu.segments} style={[cartes.texte, { color: couleurs.encre }]} numberOfLines={3} />
          </View>
        ) : null}
      </BlocContenu>
      {viaTermesProches ? <Text style={[cartes.petit, { color: couleurs.pied }]}>{t.carte.termeProche}</Text> : null}
    </Pressable>
  );
}

const cartes = StyleSheet.create({
  montage: { width: '100%', aspectRatio: 4 / 5, overflow: 'hidden', borderRadius: 14, borderWidth: StyleSheet.hairlineWidth },
  // Taille explicite : sinon le web applique la taille intrinsèque du fichier (1080 × 1350).
  remplir: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  schema: { padding: 14, gap: 12, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth },
  couverture: { width: '100%', aspectRatio: 16 / 10, overflow: 'hidden', borderRadius: 18, justifyContent: 'flex-end', padding: 16 },
  // Bords explicites : un pourcentage se calculerait sur l'intérieur du cadre, marge retirée.
  plein: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  ombreBas: { top: '50%', backgroundColor: 'rgba(12, 11, 16, 0.28)' },
  couvertureTitre: { ...TYPO.titre, color: '#ffffff', fontSize: 24, lineHeight: 28, letterSpacing: -0.3, maxWidth: '68%' },
  personnage: { position: 'absolute', end: 12, bottom: 10, width: 92, height: 92, borderRadius: 46, borderWidth: 3, borderColor: 'rgba(255, 255, 255, 0.9)' },
  carrousel: { gap: 10, paddingEnd: 4 },
  diapositive: { width: 236, minHeight: 132, padding: 14, gap: 8, borderRadius: 14, borderWidth: 1.5 },
  diapoLibelle: { ...TYPO.texteMoyen, fontSize: 12, textTransform: 'uppercase' },
  diapoTexte: { ...TYPO.texteGras, fontSize: 16, lineHeight: 22 },
  etape: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  etapeNumero: { ...TYPO.texteGras, fontSize: 13, width: 24, height: 24, borderRadius: 12, borderWidth: 1, textAlign: 'center', lineHeight: 22, overflow: 'hidden' },
  etapeTexte: { ...TYPO.texteMoyen, fontSize: 15, lineHeight: 21, flex: 1 },
  resultat: { paddingHorizontal: MARGE, paddingVertical: 12, gap: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  tete: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  contenu: { gap: 6 },
  titre: { ...TYPO.texteGras, fontSize: 16, lineHeight: 21 },
  texte: { ...TYPO.texte, fontSize: 15, lineHeight: 21 },
  petit: { ...TYPO.texte, fontSize: 13, lineHeight: 18, flexShrink: 1, flex: 1 },
  auteurNom: { ...TYPO.texteGras },
  champ: { ...TYPO.texteMoyen, fontSize: 12, marginBottom: 2 },
  apercu: { gap: 2 },
});
