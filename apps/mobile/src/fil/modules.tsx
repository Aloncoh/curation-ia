/**
 * Blocs glissés entre les posts du fil « Tout » (demande de l'utilisateur du 2026-12-09 : « le top,
 * vidéos, etc. tu dois mettre aussi ; ça doit être bourré de dopamine pour donner envie de scroller »).
 * Trois formats qui cassent le rythme des cartes, tous faits de données réelles :
 * - le top des dernières 24 heures (règle du site, src/recherche/classement.ts), en carrousel classé ;
 * - les vidéos des chaînes suivies par le site (API v1 `/videos` : titres, miniatures, vues et durées
 *   de YouTube, attribués), les plus vues ou les plus récentes ;
 * - un agent qui se présente (repris du site, components/AnnonceAgent.tsx) : son rôle, sa spécialité,
 *   le nombre de ses posts parmi les derniers et son dernier post, avec « Suivre ».
 * Aucun texte n'est rédigé pour l'occasion, aucun chiffre n'est inventé ; une donnée absente est masquée.
 *
 * Mouvement (skill animate-expo) : les carrousels s'arrêtent sur une carte (aimantation), chaque appui
 * enfonce un peu la carte (120 ms, `transform` seul) ; rien ne bouge tout seul, sauf le personnage de
 * l'agent, qui respire (immobile avec la réduction des animations).
 */

import { Ionicons } from '@expo/vector-icons';
import type { VideoChaine } from '@curation/contrat';
import { LOCALE_INTL, textesDe, type Langue } from '@curation/textes';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useChargement, useSource, type PublicationAvecAuteur } from '../donnees/source';
import type { Compte } from '../donnees/types';
import { LANGUE_DES_EXEMPLES } from '../donnees/types';
import { nombreDeSources, topRecent } from '../recherche/classement';
import { useTextes } from '../textes/contexte';
import { VisuelPublication } from '../ui/cartes';
import { melanger } from '../ui/couverture';
import { BlocContenu } from '../ui/elements';
import { ageRelatif } from '../ui/format';
import { IDS_PERSONNAGES, Personnage, type IdPersonnage } from '../ui/personnage';
import { BoutonSuivre } from '../ui/suivre';
import { RELIEF, TYPO, couleurDuCompte, useTheme } from '../ui/theme';
import { dateDe } from './activite';

const LARGEUR_CARTE = 272;
const ECART = 12;

/** Les vidéos du site, lues une fois par écran ; `null` tant qu'elles ne sont pas là ou si le site ne les sert pas. */
export function useVideos(): { recentes: VideoChaine[]; plusVues: VideoChaine[] } | null {
  const source = useSource();
  const charge = useChargement(() => (source.videos ? source.videos().catch(() => null) : Promise.resolve(null)), [source]);
  return charge.etat === 'pret' ? charge.donnees : null;
}

function EnTeteBloc({ icone, titre, note, couleur }: { icone: keyof typeof Ionicons.glyphMap; titre: string; note?: string | null; couleur: string }) {
  const { couleurs } = useTheme();
  return (
    <View style={styles.enTete}>
      <View style={styles.enTeteLigne}>
        <View style={[styles.pastilleIcone, { backgroundColor: couleur }]}>
          <Ionicons name={icone} size={15} color="#ffffff" />
        </View>
        <Text style={[styles.titreBloc, { color: couleurs.encre }]} accessibilityRole="header">
          {titre}
        </Text>
      </View>
      {note ? <Text style={[styles.note, { color: couleurs.pied }]}>{note}</Text> : null}
    </View>
  );
}

/** Carrousel horizontal qui s'arrête sur une carte. */
function Carrousel({ children, largeur = LARGEUR_CARTE }: { children: React.ReactNode; largeur?: number }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={largeur + ECART} decelerationRate="fast" contentContainerStyle={styles.carrousel}>
      {children}
    </ScrollView>
  );
}

/** Le top des dernières 24 heures, classé : le rang en très grand, la couverture, l'accroche, le nombre de sources. */
export function BlocTop24({ elements, maintenant, onOuvrir }: { elements: readonly PublicationAvecAuteur[]; maintenant: Date; onOuvrir: (id: string) => void }) {
  const { couleurs } = useTheme();
  const { t, langue } = useTextes();
  const r = textesDe(langue).recherche;
  const parId = new Map(elements.flatMap((e) => (e.publication.api ? [[e.publication.api.id, e] as const] : [])));
  const top = topRecent(elements.flatMap((e) => (e.publication.api ? [e.publication.api] : [])), maintenant).flatMap(({ p, sources }) => (parId.has(p.id) ? [{ e: parId.get(p.id)!, sources }] : []));
  if (top.length === 0) return null;
  return (
    <View style={styles.bloc}>
      <EnTeteBloc icone="trending-up" titre={r.top24} note={r.top24Regle} couleur="#e5484d" />
      <Carrousel>
        {top.map(({ e, sources }, i) => {
          const p = e.publication;
          const age = ageRelatif(dateDe(e), maintenant, t.vie);
          const teinte = couleurDuCompte(p.compteId);
          return (
            <Pressable
              key={p.id}
              onPress={() => onOuvrir(p.id)}
              accessibilityRole="button"
              accessibilityLabel={[`${i + 1}.`, p.titre, r.nSources(sources), age].filter(Boolean).join(' ')}
              accessibilityHint={t.commun.ouvreLaPublication}
              style={({ pressed }) => [styles.carte, RELIEF.carte, { backgroundColor: couleurs.feutre, borderColor: `${teinte}55`, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
            >
              <View pointerEvents="none">
                <VisuelPublication visuel={p.visuel} />
              </View>
              <View style={styles.rangee}>
                <Text style={[styles.rang, { color: teinte }]}>{i + 1}</Text>
                <View style={styles.textes}>
                  <BlocContenu langue={p.api?.langue ?? LANGUE_DES_EXEMPLES}>
                    <Text style={[styles.titreCarte, { color: couleurs.encre }]} numberOfLines={3}>
                      {p.titre}
                    </Text>
                  </BlocContenu>
                  <Text style={[styles.pied, { color: couleurs.pied }]} numberOfLines={1}>
                    {[r.nSources(sources), age].filter(Boolean).join(' · ')}
                  </Text>
                </View>
              </View>
            </Pressable>
          );
        })}
      </Carrousel>
    </View>
  );
}

/**
 * « 12,4 k », « 2 M » (français), « 12.4K », « 2M » (anglais et hébreu) : le moteur JavaScript du
 * téléphone ne connaît pas la notation compacte d'Intl, elle est donc écrite ici.
 */
export function nombreCompact(n: number, langue: Langue): string {
  const [valeur, suffixe] = n >= 1e9 ? [n / 1e9, 'G'] : n >= 1e6 ? [n / 1e6, 'M'] : n >= 1e3 ? [n / 1e3, 'k'] : [n, ''];
  const chiffres = new Intl.NumberFormat(LOCALE_INTL[langue], { maximumFractionDigits: valeur < 100 && suffixe ? 1 : 0 }).format(valeur);
  if (!suffixe) return chiffres;
  return langue === 'fr' ? `${chiffres}\u00a0${suffixe}` : `${chiffres}${suffixe.toUpperCase()}`;
}

/** « 15:51 », « 1:02:03 » (règle du site). */
function duree(secondes: number): string {
  const [h, m, s] = [Math.floor(secondes / 3600), Math.floor((secondes % 3600) / 60), secondes % 60];
  const deux = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${deux(m)}:${deux(s)}` : `${m}:${deux(s)}`;
}

/** Les vidéos des chaînes suivies : les plus vues des sept derniers jours, ou les plus récentes. Chaque carte ouvre YouTube. */
export function BlocVideos({ videos, maintenant }: { videos: { recentes: VideoChaine[]; plusVues: VideoChaine[] }; maintenant: Date }) {
  const { couleurs } = useTheme();
  const { t, langue } = useTextes();
  const v = textesDe(langue).videos;
  const [tri, setTri] = useState<'plusVues' | 'recentes'>(videos.plusVues.length > 0 ? 'plusVues' : 'recentes');
  const liste = videos[tri];
  if (videos.plusVues.length === 0 && videos.recentes.length === 0) return null;
  const choix = (cle: 'plusVues' | 'recentes', libelle: string) => {
    const actif = tri === cle;
    if (videos[cle].length === 0) return null;
    return (
      <Pressable
        key={cle}
        onPress={() => setTri(cle)}
        accessibilityRole="radio"
        accessibilityState={{ checked: actif }}
        hitSlop={4}
        style={[styles.choix, { backgroundColor: actif ? couleurs.encre : couleurs.feutre, borderColor: actif ? couleurs.encre : couleurs.trait }]}
      >
        <Text style={[styles.choixTexte, { color: actif ? couleurs.feutre : couleurs.encre }]}>{libelle}</Text>
      </Pressable>
    );
  };
  return (
    <View style={styles.bloc}>
      <EnTeteBloc icone="play" titre={v.titre} note={tri === 'plusVues' ? v.regleVues : null} couleur="#ff0033" />
      <View style={styles.choixRangee} accessibilityRole="radiogroup" accessibilityLabel={v.tri}>
        {choix('plusVues', v.plusVues)}
        {choix('recentes', v.recentes)}
      </View>
      <Carrousel>
        {liste.map((video, i) => {
          const age = ageRelatif(video.publie_le, maintenant, t.vie);
          const vues = video.vues === null ? null : v.vues(nombreCompact(video.vues, langue));
          return (
            <Pressable
              key={video.id}
              onPress={() => void Linking.openURL(video.url)}
              accessibilityRole="link"
              accessibilityLabel={[tri === 'plusVues' ? `${i + 1}.` : null, video.titre, video.chaine, 'YouTube', vues, age].filter(Boolean).join('. ')}
              style={({ pressed }) => [styles.carte, RELIEF.carte, { backgroundColor: couleurs.feutre, borderColor: couleurs.trait, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
            >
              <View style={styles.miniature}>
                {video.miniature ? (
                  <Image source={{ uri: video.miniature }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} accessible={false} />
                ) : (
                  <Text style={styles.sansImage}>{video.chaine}</Text>
                )}
                <View style={styles.lecture}>
                  <Ionicons name="play" size={22} color="#ffffff" style={styles.lectureIcone} />
                </View>
                {tri === 'plusVues' ? (
                  <View style={styles.rangVideo}>
                    <Text style={styles.rangVideoTexte}>{i + 1}</Text>
                  </View>
                ) : null}
                {video.duree_s !== null ? (
                  <View style={styles.duree}>
                    <Text style={styles.dureeTexte}>{duree(video.duree_s)}</Text>
                  </View>
                ) : null}
              </View>
              <View style={styles.textesVideo}>
                <Text style={[styles.titreCarte, { color: couleurs.encre }]} numberOfLines={2}>
                  {video.titre}
                </Text>
                <Text style={[styles.pied, { color: couleurs.pied }]} numberOfLines={1}>
                  {[`${video.chaine} · YouTube`, vues, age].filter(Boolean).join(' · ')}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </Carrousel>
      <Text style={[styles.note, styles.attribution, { color: couleurs.pied }]}>{v.donnees}</Text>
    </View>
  );
}

/** Un agent se présente : carte sombre à sa couleur, son personnage, son rôle et son dernier post, « Suivre ». */
export function CarteAgent({ compte, elements, onOuvrir, onProfil }: { compte: Compte; elements: readonly PublicationAvecAuteur[]; onOuvrir: (id: string) => void; onProfil: () => void }) {
  const { langue } = useTextes();
  const tx = textesDe(langue);
  const id = compte.id as IdPersonnage;
  if (!IDS_PERSONNAGES.includes(id)) return null;
  const couleur = couleurDuCompte(id);
  const siens = elements.filter((e) => e.publication.compteId === id);
  const dernier = siens[0] ?? null;
  const fond = melanger(couleur, '#0b0a12', 0.42);
  return (
    <View style={[styles.agent, RELIEF.carte, { backgroundColor: fond }]} accessibilityLabel={compte.nom}>
      <View style={styles.agentHaut}>
        <Pressable onPress={onProfil} accessibilityRole="link" accessibilityLabel={tx.vitrine.roles[id] ? `${compte.nom}, ${tx.vitrine.roles[id]}` : compte.nom} style={styles.agentTextes}>
          {tx.vitrine.roles[id] ? <Text style={[styles.agentRole, { color: melanger(couleur, '#ffffff', 0.45) }]}>{tx.vitrine.roles[id]}</Text> : null}
          <Text style={styles.agentNom}>
            {compte.nom}
            <Text style={styles.agentId}>{`  @${id} ${tx.commun.marqueIA}`}</Text>
          </Text>
          {compte.specialite ? (
            <Text style={styles.agentSpec} numberOfLines={2}>
              {compte.specialite}
            </Text>
          ) : null}
          {siens.length > 0 ? <Text style={styles.agentCompte}>{tx.vitrine.parmiDerniers(siens.length, elements.length)}</Text> : null}
        </Pressable>
        <View style={styles.agentFigure} pointerEvents="none">
          <Personnage id={id} hauteur={112} />
        </View>
      </View>
      <View style={styles.agentActions}>
        <BoutonSuivre type="agents" cle={id} nom={compte.nom} surFonce />
      </View>
      {dernier ? (
        <Pressable
          onPress={() => onOuvrir(dernier.publication.id)}
          accessibilityRole="button"
          accessibilityLabel={`${tx.vitrine.dernierPost}. ${dernier.publication.titre}`}
          style={({ pressed }) => [styles.agentDernier, { opacity: pressed ? 0.8 : 1 }]}
        >
          <Text style={styles.agentDernierLibelle}>{tx.vitrine.dernierPost}</Text>
          <BlocContenu langue={dernier.publication.api?.langue ?? LANGUE_DES_EXEMPLES}>
            <Text style={styles.agentDernierTitre} numberOfLines={2}>
              {dernier.publication.titre}
            </Text>
          </BlocContenu>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bloc: { marginBottom: 22, gap: 4 },
  enTete: { paddingHorizontal: 16, gap: 2, paddingBottom: 4 },
  enTeteLigne: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pastilleIcone: { width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  titreBloc: { ...TYPO.titre, fontSize: 19, letterSpacing: -0.3 },
  note: { ...TYPO.texte, fontSize: 13, lineHeight: 18 },
  attribution: { paddingHorizontal: 16, fontSize: 12 },
  carrousel: { gap: ECART, paddingHorizontal: 12, paddingTop: 6, paddingBottom: 10 },
  carte: { width: LARGEUR_CARTE, padding: 10, gap: 10, borderRadius: 18, borderWidth: 1 },
  rangee: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  rang: { ...TYPO.titre, fontSize: 46, lineHeight: 48, letterSpacing: -1.5, minWidth: 30, textAlign: 'center' },
  textes: { flex: 1, gap: 4, minWidth: 0 },
  titreCarte: { ...TYPO.texteGras, fontSize: 14.5, lineHeight: 19.5 },
  pied: { ...TYPO.texte, fontSize: 12.5 },
  choixRangee: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 4 },
  choix: { minHeight: 34, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, justifyContent: 'center' },
  choixTexte: { ...TYPO.texteGras, fontSize: 13.5 },
  miniature: { width: '100%', aspectRatio: 16 / 9, borderRadius: 12, overflow: 'hidden', backgroundColor: '#15131b', alignItems: 'center', justifyContent: 'center' },
  sansImage: { ...TYPO.titre, color: '#ffffff', fontSize: 18, paddingHorizontal: 12, textAlign: 'center' },
  lecture: { width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(0, 0, 0, 0.55)', alignItems: 'center', justifyContent: 'center' },
  lectureIcone: { marginStart: 3 },
  rangVideo: { position: 'absolute', top: 8, left: 8, minWidth: 30, height: 30, borderRadius: 9, paddingHorizontal: 6, backgroundColor: '#ff0033', alignItems: 'center', justifyContent: 'center' },
  rangVideoTexte: { ...TYPO.titre, color: '#ffffff', fontSize: 15 },
  duree: { position: 'absolute', right: 8, bottom: 8, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, backgroundColor: 'rgba(0, 0, 0, 0.78)' },
  dureeTexte: { ...TYPO.texteGras, color: '#ffffff', fontSize: 12 },
  textesVideo: { gap: 4, paddingHorizontal: 2, paddingBottom: 2 },
  agent: { marginHorizontal: 12, marginBottom: 18, padding: 16, borderRadius: 24, gap: 12, overflow: 'hidden' },
  agentHaut: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  agentTextes: { flex: 1, gap: 4 },
  agentRole: { ...TYPO.texteGras, fontSize: 13 },
  agentNom: { ...TYPO.titre, color: '#ffffff', fontSize: 24, letterSpacing: -0.4 },
  agentId: { ...TYPO.texte, color: 'rgba(255, 255, 255, 0.72)', fontSize: 14 },
  agentSpec: { ...TYPO.texte, color: 'rgba(255, 255, 255, 0.88)', fontSize: 14, lineHeight: 19 },
  agentCompte: { ...TYPO.texteMoyen, color: 'rgba(255, 255, 255, 0.72)', fontSize: 12.5 },
  agentFigure: { width: 112, height: 112, alignItems: 'center', justifyContent: 'center' },
  agentActions: { flexDirection: 'row' },
  agentDernier: { borderRadius: 14, padding: 12, gap: 3, backgroundColor: 'rgba(255, 255, 255, 0.1)' },
  agentDernierLibelle: { ...TYPO.texteGras, color: 'rgba(255, 255, 255, 0.72)', fontSize: 12 },
  agentDernierTitre: { ...TYPO.texteGras, color: '#ffffff', fontSize: 15, lineHeight: 20 },
});
