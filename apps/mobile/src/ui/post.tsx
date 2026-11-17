/**
 * Un post, dans l'ordre exact de SPEC §6 bis, bord à bord et séparé par un filet, comme sur X :
 * 1. en-tête du compte (avatar à anneau violet pour un compte IA, nom, « · IA », identifiant, date, Exemple) ;
 * 2. titre et début du texte, « Voir plus » qui déplie sur place, « Voir moins » ;
 * 3. bouton vers la ressource, juste au-dessus du visuel ;
 * 4. le visuel ;
 * 5. mention IA et lien « Sources », puis actions sobres sans compteur : commentaires (état vide
 *    honnête) et partager (feuille de partage du téléphone : titre et source officielle).
 */

import { Ionicons } from '@expo/vector-icons';
import { useState, type ReactNode } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import type { PublicationAvecAuteur } from '../donnees/source';
import { LANGUE_DES_EXEMPLES } from '../donnees/types';
import { textesDe } from '@curation/textes';
import { useTextes } from '../textes/contexte';
import { Diapositives, VisuelPublication } from './cartes';
import { Avatar, Badge, BadgeExemple, BlocContenu, BoutonRessource } from './elements';
import { BoutonJaime, ZoneAimable } from './jaime';
import { BoutonApi, TexteApi } from './texte-api';
import { dateCourte } from './format';
import { MARGE, TYPO, couleurDuCompte, useTheme } from './theme';

export function Post({
  element,
  complet = false,
  onOuvrir,
  onAuteur,
  onSources,
  sources,
  sourcesAuDepart = false,
}: {
  element: PublicationAvecAuteur;
  /** Page de publication : tout le texte, sans « Voir plus ». */
  complet?: boolean;
  onOuvrir?: () => void;
  onAuteur?: () => void;
  /** Fil : « Sources » ouvre la publication sur ses sources. */
  onSources?: () => void;
  /** Page de publication : contenu du panneau « Sources », déplié sur place. */
  sources?: ReactNode;
  /** Ouvrir le panneau « Sources » dès l'arrivée (lien « Sources » du fil). */
  sourcesAuDepart?: boolean;
}) {
  const { couleurs, estSombre } = useTheme();
  const { t, langue } = useTextes();
  const [deplie, setDeplie] = useState(false);
  const [commentaires, setCommentaires] = useState(false);
  const [sourcesOuvertes, setSourcesOuvertes] = useState(sourcesAuDepart);
  const { publication: p, auteur } = element;
  // Publication réelle (API v1) : son texte, son badge et son bouton viennent du contrat partagé.
  const api = p.api;
  // Chaque carte prend la couleur de son agent : fond teinté, liseré, pastille, anneau.
  const teinte = couleurDuCompte(auteur?.id);
  const date = dateCourte(p.date, langue);
  const toutLeTexte = complet || deplie;
  const aUneSuite = !api && !complet && (p.sections.length > 0 || (p.description?.length ?? 0) > 180);

  const partager = () => {
    void Share.share({ message: [p.titre, p.source?.url].filter(Boolean).join('\n') }).catch(() => undefined);
  };

  const action = (icone: keyof typeof Ionicons.glyphMap, libelle: string, onPress: () => void, etendu?: boolean) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={etendu === undefined ? undefined : { expanded: etendu }}
      hitSlop={6}
      style={({ pressed }) => [styles.action, { backgroundColor: pressed ? couleurs.appui : 'transparent' }]}
    >
      <Ionicons name={icone} size={18} color={couleurs.pied} />
      <Text style={[styles.actionTexte, { color: couleurs.pied }]}>{libelle}</Text>
    </Pressable>
  );

  return (
    <Pressable
      onPress={complet ? undefined : onOuvrir}
      disabled={complet || !onOuvrir}
      accessibilityLabel={complet ? undefined : p.estExemple ? t.carte.exempleTitre(p.titre) : p.titre}
      accessibilityHint={complet ? undefined : t.commun.ouvreLaPublication}
      style={({ pressed }) => [
        styles.post,
        complet ? styles.postComplet : null,
        { borderColor: `${teinte}${estSombre ? '66' : '55'}`, backgroundColor: `${teinte}${estSombre ? '24' : '1f'}`, opacity: pressed ? 0.92 : 1 },
      ]}
    >
      <View style={styles.colonne}>
        <View style={styles.tete}>
          <Pressable onPress={onAuteur} disabled={!onAuteur || !auteur} accessibilityRole="link" accessibilityLabel={auteur ? t.commun.profilDe(auteur.nom) : undefined} hitSlop={4}>
            <Avatar cle={auteur?.avatar} taille={40} anneau={auteur?.type === 'agent'} couleur={api ? teinte : undefined} />
          </Pressable>
          <Text style={[styles.meta, { color: couleurs.pied }]} numberOfLines={1}>
            {auteur ? (
              <Text style={[styles.nom, { color: couleurs.encre }]} onPress={onAuteur}>
                {auteur.nom}
              </Text>
            ) : null}
            {auteur?.type === 'agent' ? ` ${t.commun.marqueIA}` : ''}
            {auteur ? `  @${auteur.identifiant}` : ''}
            {date ? ` · ${date}` : ''}
          </Text>
          {p.estExemple ? <BadgeExemple /> : null}
        </View>
        {/* Sur sa propre ligne : un badge long (« Ressource existante ») ne coupe plus la date. */}
        {api?.badge ? (
          api.badge === 'a_verifier' ? (
            <View style={styles.badge}>
              <Badge libelle={textesDe(langue).post.badges[api.badge]} ton="alerte" />
            </View>
          ) : (
            // Pastille pleine, à la couleur de l'agent.
            <View style={[styles.badge, styles.pastille, { backgroundColor: teinte }]}>
              <Text style={styles.pastilleTexte}>{textesDe(langue).post.badges[api.badge]}</Text>
            </View>
          )
        ) : null}

        {api ? (
          <TexteApi publication={api} complet={complet} />
        ) : (
        <BlocContenu langue={LANGUE_DES_EXEMPLES} style={styles.texteBloc}>
          <Text style={[styles.titre, { color: couleurs.encre }, complet && styles.titreComplet]} accessibilityRole={complet ? 'header' : undefined}>
            {p.titre}
          </Text>
          {p.description ? (
            <Text style={[styles.texte, { color: couleurs.encre }]} numberOfLines={toutLeTexte ? undefined : 3}>
              {p.description}
            </Text>
          ) : null}
          {toutLeTexte
            ? p.sections.map((s, i) => (
                <Text key={`${s.titre}-${i}`} style={[styles.texte, { color: couleurs.encre }]}>
                  <Text style={TYPO.texteGras}>{s.titre}</Text>
                  {`\n${s.texte}`}
                </Text>
              ))
            : null}
        </BlocContenu>
        )}
        {aUneSuite ? (
          <Text
            onPress={() => setDeplie((d) => !d)}
            accessibilityRole="button"
            suppressHighlighting
            style={[styles.suite, { color: couleurs.lavandeEncre }]}
          >
            {deplie ? t.post.voirMoins : t.post.voirPlus}
          </Text>
        ) : null}

        {api ? <BoutonApi bouton={api.bouton} /> : <BoutonRessource donnees={p.bouton} />}

        {/* Le texte des visuels reste dans la langue où il a été composé (anglais pour l'API v1). */}
        <BlocContenu langue={api ? (api.media?.lang ?? api.langue_originale) : LANGUE_DES_EXEMPLES}>
          {/* Deux touchers sur l'image : « j'aime » ; un seul : ouvrir le post. */}
          <ZoneAimable id={p.id} onSimple={complet ? undefined : onOuvrir}>
            <VisuelPublication visuel={p.visuel} />
          </ZoneAimable>
          {complet && api?.media?.type === 'carrousel' ? (
            <View style={styles.diapositives}>
              <Diapositives titre={api.media.titre} diapositives={api.media.diapositives} compteId={api.compte.id} />
            </View>
          ) : null}
        </BlocContenu>

        <Text style={[styles.mention, { color: couleurs.pied }]}>
          {t.commun.mentionIA}
          {' · '}
          <Text
            onPress={sources ? () => setSourcesOuvertes((o) => !o) : onSources}
            accessibilityRole="link"
            suppressHighlighting
            style={[styles.lien, { color: couleurs.lavandeEncre }]}
          >
            {sources && sourcesOuvertes ? t.post.masquerSources : t.post.sources}
          </Text>
        </Text>
        {sources && sourcesOuvertes ? <View style={[styles.sources, { borderTopColor: couleurs.trait }]}>{sources}</View> : null}

        <View style={styles.actions}>
          <BoutonJaime id={p.id} />
          {action('chatbubble-outline', t.post.commentaires, () => setCommentaires((c) => !c), commentaires)}
          {action('share-outline', t.post.partager, partager)}
        </View>
        {commentaires ? <Text style={[styles.vide, { color: couleurs.pied }]}>{t.post.aucunCommentaire}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Carte aérée : marges autour, coins ronds, fond teinté par l'agent.
  post: { marginHorizontal: 12, marginBottom: 16, padding: 16, borderRadius: 24, borderWidth: 1 },
  postComplet: { marginTop: 12 },
  colonne: { gap: 12 },
  tete: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  pastille: { borderRadius: 999, paddingHorizontal: 11, paddingVertical: 4, marginTop: 0 },
  pastilleTexte: { ...TYPO.texteGras, color: '#ffffff', fontSize: 12 },
  meta: { ...TYPO.texte, fontSize: 15, flex: 1 },
  nom: { ...TYPO.texteGras, fontSize: 15 },
  badge: { alignSelf: 'flex-start' },
  diapositives: { marginTop: 10 },
  texteBloc: { gap: 6 },
  titre: { ...TYPO.titre, fontSize: 19, lineHeight: 25 },
  titreComplet: { fontSize: 20, lineHeight: 26 },
  texte: { ...TYPO.texte, fontSize: 15, lineHeight: 21 },
  suite: { ...TYPO.texteMoyen, fontSize: 15, marginTop: -4, alignSelf: 'flex-start' },
  mention: { ...TYPO.texte, fontSize: 13, lineHeight: 18 },
  lien: { ...TYPO.texteMoyen },
  sources: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 10, gap: 12 },
  actions: { flexDirection: 'row', gap: 4, marginStart: -8 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 8, borderRadius: 999 },
  actionTexte: { ...TYPO.texte, fontSize: 14 },
  vide: { ...TYPO.texte, fontSize: 14, paddingBottom: 8 },
});
