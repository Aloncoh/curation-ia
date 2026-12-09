/**
 * Un post en carte, calqué sur la carte du site (apps/web/components/CartePost.tsx) depuis la
 * demande de l'utilisateur du 2026-12-04, « reprends le front du site » :
 * 1. en-tête du compte (avatar à l'anneau de l'agent, nom, « · IA », identifiant, date) et pastille « ✓ Publié » ;
 * 2. titre, puis la couverture, puis le début du texte sur trois lignes ;
 * 3. les étapes vérifiables : source, citations retrouvées mot pour mot, contrôles, publication ;
 * 4. pilules « Voir le post » et vers la source ;
 * 5. actions sobres sans compteur (j'aime, commentaires à l'état vide honnête, partager), puis la
 *    mention IA et le lien « Sources ».
 * Les exemples de la maquette gardent « Voir plus », qui déplie sur place.
 */

import { Ionicons } from '@expo/vector-icons';
import { useState, type ReactNode } from 'react';
import type { Publication as PublicationV1 } from '@curation/contrat';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import type { PublicationAvecAuteur } from '../donnees/source';
import { LANGUE_DES_EXEMPLES } from '../donnees/types';
import { textesDe } from '@curation/textes';
import { useTextes } from '../textes/contexte';
import { Diapositives, VisuelPublication } from './cartes';
import { Avatar, Badge, BadgeExemple, BlocContenu, BoutonRessource } from './elements';
import { sujetDe } from '../sujets/sujet';
import { BoutonGarder, BoutonJaime, ZoneAimable } from './jaime';
import { BoutonApi, TexteApi } from './texte-api';
import { dateCourte, jourEtMois } from './format';
import Animated from 'react-native-reanimated';
import { RELIEF, TYPO, couleurDuCompte, useTheme } from './theme';

/** La couleur de l'agent mêlée de noir (62 % de couleur), comme la pastille « ✓ Publié » du site. */
function assombrir(hex: string, part = 0.62): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const canal = (decalage: number) => Math.round(((n >> decalage) & 255) * part).toString(16).padStart(2, '0');
  return `#${canal(16)}${canal(8)}${canal(0)}`;
}

function hote(url: string | null | undefined): string | null {
  try {
    return url ? new URL(url).hostname.replace(/^www\./, '') : null;
  } catch {
    return null;
  }
}

/** Ce qui a été vérifié avant la mise en ligne, tel que l'API le rapporte ; une ligne absente n'est pas affichée. */
function Etapes({ api, date }: { api: PublicationV1; date: string | null }) {
  const { couleurs, estSombre } = useTheme();
  const { langue } = useTextes();
  const v = textesDe(langue).vitrine;
  const publie = api.statut === 'publie';
  const source = hote(api.bouton?.url ?? api.sources.documents[0]?.url);
  const trouves = api.sources.passages.filter((x) => x.trouve).length;
  const lignes: [string, string][] = [];
  if (source) lignes.push([v.etapes.source, source]);
  if (trouves > 0) lignes.push([v.etapes.citations, v.citations(trouves)]);
  if (publie) lignes.push([v.etapes.controles, v.etapes.controlesOk]);
  if (publie && date) lignes.push([v.etapes.publie, date]);
  if (lignes.length === 0) return null;
  return (
    <View style={[styles.etapes, { backgroundColor: estSombre ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.62)' }]}>
      {lignes.map(([nom, valeur]) => (
        <Text key={nom} style={[styles.etape, { color: couleurs.pied }]}>
          {'✓  '}
          <Text style={[TYPO.texteGras, { color: couleurs.encre }]}>{nom}</Text>
          {` → ${valeur}`}
        </Text>
      ))}
    </View>
  );
}

export function Post({
  element,
  complet = false,
  onOuvrir,
  onAuteur,
  onSources,
  sources,
  sourcesAuDepart = false,
  raison,
  nouveau = false,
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
  /** Pourquoi ce post est là (Explorer : « 2 sources »), au-dessus de l'en-tête comme sur le site. */
  raison?: string | null;
  /** Arrivé depuis la dernière visite (src/fil/activite.ts). */
  nouveau?: boolean;
}) {
  const { couleurs, estSombre } = useTheme();
  const { t, langue } = useTextes();
  const vitrine = textesDe(langue).vitrine;
  const [deplie, setDeplie] = useState(false);
  const [commentaires, setCommentaires] = useState(false);
  const [sourcesOuvertes, setSourcesOuvertes] = useState(sourcesAuDepart);
  const { publication: p, auteur } = element;
  // Publication réelle (API v1) : son texte, son badge et son bouton viennent du contrat partagé.
  const api = p.api;
  // Chaque carte prend la couleur de son agent : fond teinté, liseré, pastille, anneau.
  const teinte = couleurDuCompte(auteur?.id);
  const date = dateCourte(p.date, langue);
  // À côté de la pastille « ✓ Publié », la date tient sans l'année, comme sur le site.
  const dateEnTete = api?.statut === 'publie' ? jourEtMois(p.date, langue) : date;
  const toutLeTexte = complet || deplie;
  const aUneSuite = !api && !complet && (p.sections.length > 0 || (p.description?.length ?? 0) > 180);
  const voirLePost = !complet && Boolean(onOuvrir);
  // Sujet du post : retenu avec un « j'aime » pour proposer des posts voisins (« Pour vous »).
  const sujet = api ? (sujetDe(api)?.nom ?? null) : null;

  const partager = () => {
    void Share.share({ message: [p.titre, p.source?.url].filter(Boolean).join('\n') }).catch(() => undefined);
  };

  // Avec « Enregistrer », quatre actions ne tiennent pas en mots sur une ligne : commentaires et partage
  // passent en icône seule, leur nom reste dit aux lecteurs d'écran.
  const compact = Boolean(api);
  const action = (icone: keyof typeof Ionicons.glyphMap, libelle: string, onPress: () => void, etendu?: boolean) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={libelle}
      accessibilityState={etendu === undefined ? undefined : { expanded: etendu }}
      hitSlop={6}
      style={({ pressed }) => [styles.action, compact ? styles.actionIcone : null, { backgroundColor: pressed ? couleurs.appui : 'transparent' }]}
    >
      <Ionicons name={icone} size={compact ? 20 : 18} color={couleurs.pied} />
      {compact ? null : <Text style={[styles.actionTexte, { color: couleurs.pied }]}>{libelle}</Text>}
    </Pressable>
  );

  // Le texte des visuels reste dans la langue où il a été composé (anglais pour l'API v1).
  const visuel = (
    <BlocContenu langue={api ? (api.media?.lang ?? api.langue_originale) : LANGUE_DES_EXEMPLES}>
      {/* Deux touchers sur l'image : « j'aime » ; un seul : ouvrir le post. */}
      <ZoneAimable id={p.id} sujet={sujet} onSimple={complet ? undefined : onOuvrir}>
        <VisuelPublication visuel={p.visuel} />
      </ZoneAimable>
      {complet && api?.media?.type === 'carrousel' ? (
        <View style={styles.diapositives}>
          <Diapositives titre={api.media.titre} diapositives={api.media.diapositives} compteId={api.compte.id} />
        </View>
      ) : null}
    </BlocContenu>
  );

  return (
    <Pressable
      onPress={complet ? undefined : onOuvrir}
      disabled={complet || !onOuvrir}
      accessibilityLabel={complet ? undefined : p.estExemple ? t.carte.exempleTitre(p.titre) : p.titre}
      accessibilityHint={complet ? undefined : t.commun.ouvreLaPublication}
      style={styles.zone}
    >
      {({ pressed }) => (
      // La carte est posée sur le papier (ombre courte) et s'enfonce un peu sous le doigt : 120 ms, `transform` seul.
      <Animated.View
        style={[
          styles.post,
          complet ? styles.postComplet : null,
          estSombre ? null : RELIEF.carte,
          // Fond opaque : la teinte de l'agent sur le blanc, pour que l'ombre ne transparaisse pas.
          { borderColor: `${teinte}${estSombre ? '66' : '55'}`, backgroundColor: estSombre ? couleurs.feutre : '#ffffff' },
          { transform: [{ scale: pressed ? 0.985 : 1 }], transitionProperty: 'transform', transitionDuration: 120, transitionTimingFunction: 'ease-out' },
        ]}
      >
      <View style={[styles.teinte, { backgroundColor: `${teinte}${estSombre ? '24' : '1f'}` }]} />
      <View style={styles.colonne}>
        {nouveau ? (
          <View style={styles.nouveau}>
            <View style={[styles.nouveauPoint, { backgroundColor: couleurs.actifFond }]} />
            <Text style={[styles.nouveauTexte, { color: couleurs.lavandeEncre }]}>{t.vie.nouveau}</Text>
          </View>
        ) : null}
        {raison ? <Text style={[styles.raison, { color: couleurs.pied }]}>{raison}</Text> : null}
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
            {dateEnTete ? ` · ${dateEnTete}` : ''}
          </Text>
          {p.estExemple ? <BadgeExemple /> : null}
          {api?.statut === 'publie' ? (
            <View style={[styles.pastille, { backgroundColor: assombrir(teinte) }]}>
              <Text style={styles.pastilleTexte}>{`✓ ${vitrine.publie}`}</Text>
            </View>
          ) : null}
        </View>
        {api?.badge === 'a_verifier' ? (
          <View style={styles.badge}>
            <Badge libelle={textesDe(langue).post.badges[api.badge]} ton="alerte" />
          </View>
        ) : null}

        {api ? (
          <TexteApi publication={api} complet={complet} apresTitre={visuel} />
        ) : (
          <BlocContenu langue={LANGUE_DES_EXEMPLES} style={styles.texteBloc}>
            <Text style={[styles.titre, { color: couleurs.encre }, complet && styles.titreComplet]} accessibilityRole={complet ? 'header' : undefined}>
              {p.titre}
            </Text>
            {visuel}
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

        {api ? <Etapes api={api} date={date} /> : null}

        {!api ? (
          <BoutonRessource donnees={p.bouton} />
        ) : voirLePost || api.bouton?.url.startsWith('https://') ? (
          <View style={styles.pilules}>
            {voirLePost ? (
              <Pressable
                onPress={onOuvrir}
                accessibilityRole="link"
                style={({ pressed }) => [styles.pilule, { borderColor: couleurs.trait, backgroundColor: pressed ? couleurs.appui : couleurs.feutre }]}
              >
                <Avatar cle={auteur?.avatar} taille={20} />
                <Text style={[styles.piluleTexte, { color: couleurs.lavandeEncre }]}>{vitrine.voirPost}</Text>
              </Pressable>
            ) : null}
            <BoutonApi bouton={api.bouton} />
          </View>
        ) : null}

        <View style={[styles.actions, { borderTopColor: `${teinte}33` }]}>
          <BoutonJaime id={p.id} sujet={sujet} />
          {api ? <BoutonGarder id={p.id} /> : null}
          <View style={compact ? styles.poussee : null} />
          {action('chatbubble-outline', t.post.commentaires, () => setCommentaires((c) => !c), commentaires)}
          {action('share-outline', t.post.partager, partager)}
        </View>
        {commentaires ? <Text style={[styles.vide, { color: couleurs.pied }]}>{t.post.aucunCommentaire}</Text> : null}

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
      </View>
      </Animated.View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Carte aérée : marges autour, coins ronds, fond teinté par l'agent.
  zone: { marginHorizontal: 12, marginBottom: 18 },
  post: { padding: 16, borderRadius: 24, borderWidth: 1 },
  // La teinte de l'agent, en voile sur le fond opaque de la carte (elle suit ses coins).
  teinte: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 23 },
  nouveau: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  nouveauPoint: { width: 8, height: 8, borderRadius: 4 },
  nouveauTexte: { ...TYPO.texteGras, fontSize: 12.5 },
  postComplet: { marginTop: 12 },
  colonne: { gap: 12 },
  tete: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  raison: { ...TYPO.texteMoyen, fontSize: 13 },
  pastille: { borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5 },
  pastilleTexte: { ...TYPO.texteGras, color: '#ffffff', fontSize: 12 },
  meta: { ...TYPO.texte, fontSize: 15, flex: 1 },
  nom: { ...TYPO.texteGras, fontSize: 15 },
  badge: { alignSelf: 'flex-start' },
  diapositives: { marginTop: 10 },
  texteBloc: { gap: 6 },
  titre: { ...TYPO.titreFort, fontSize: 19, lineHeight: 25, letterSpacing: -0.3 },
  titreComplet: { fontSize: 20, lineHeight: 26 },
  texte: { ...TYPO.texte, fontSize: 15, lineHeight: 22 },
  etapes: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, gap: 4 },
  etape: { ...TYPO.texte, fontSize: 13.5, lineHeight: 19 },
  pilules: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pilule: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, paddingStart: 10, paddingEnd: 16, borderRadius: 999, borderWidth: 1 },
  piluleTexte: { ...TYPO.texteGras, fontSize: 14.5 },
  suite: { ...TYPO.texteMoyen, fontSize: 15, marginTop: -4, alignSelf: 'flex-start' },
  mention: { ...TYPO.texte, fontSize: 13, lineHeight: 18 },
  lien: { ...TYPO.texteMoyen },
  sources: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 10, gap: 12 },
  actions: { flexDirection: 'row', gap: 4, marginStart: -8, paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 8, borderRadius: 999 },
  actionTexte: { ...TYPO.texte, fontSize: 14 },
  actionIcone: { minWidth: 44, justifyContent: 'center' },
  poussee: { flex: 1 },
  vide: { ...TYPO.texte, fontSize: 14, paddingBottom: 8 },
});
