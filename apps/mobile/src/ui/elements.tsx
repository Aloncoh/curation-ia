/**
 * Éléments d'interface partagés : badges, mention IA, avatar, en-tête d'auteur,
 * catégories, texte surligné, états (vide, chargement, erreur, fin), barre du haut.
 */

import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Image, Linking, Platform, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import type { Compte, Publication } from '../donnees/types';
import { boutonAffichable, type DestinationBouton, type DonneesBouton } from '../ressources/bouton';
import type { Segment } from '../recherche/rechercher';
import { useTextes } from '../textes/contexte';
import { dateCourte } from './format';
import { ChargementAgent } from './chargement-agent';
import { image } from './images';
import { MARGE, TYPO, useTheme } from './theme';

type Ton = 'exemple' | 'agent' | 'neutre' | 'alerte';

export function Badge({ libelle, ton }: { libelle: string; ton: Ton }) {
  const { couleurs } = useTheme();
  const palette = {
    exemple: { fond: couleurs.miel, texte: couleurs.mielEncre, bord: couleurs.mielTrait },
    agent: { fond: couleurs.actifFond, texte: couleurs.actifTexte, bord: couleurs.actifFond },
    neutre: { fond: couleurs.lavandeVoile, texte: couleurs.lavandeEncre, bord: couleurs.lavandeVoile },
    alerte: { fond: couleurs.alerteVoile, texte: couleurs.alerte, bord: couleurs.alerte },
  }[ton];
  return (
    <View
      accessible
      accessibilityLabel={libelle}
      style={[styles.badge, { backgroundColor: palette.fond, borderColor: palette.bord }]}
    >
      <Text style={[styles.badgeTexte, { color: palette.texte }]}>{libelle}</Text>
    </View>
  );
}

export function BadgeExemple() {
  const { t } = useTextes();
  return <Badge libelle={t.commun.exemple} ton="exemple" />;
}

export function MentionIA() {
  const { couleurs } = useTheme();
  const { t } = useTextes();
  return <Text style={[styles.petit, { color: couleurs.pied }]}>{t.commun.mentionIA}.</Text>;
}

/** Icône de direction (retour, suite) : retournée quand l'interface se lit de droite à gauche. */
export function IconeDirection({ name, size, color }: { name: keyof typeof Ionicons.glyphMap; size: number; color: string }) {
  const { sens } = useTextes();
  return <Ionicons name={name} size={size} color={color} style={sens === 'rtl' ? styles.miroir : undefined} />;
}

/**
 * Contenu dans sa propre langue (les exemples sont en français) : il garde son sens de
 * lecture quand l'interface est dans l'autre sens. Web : attribut `dir`. iPhone : style
 * `direction` (réservé à iOS par React Native 0.88). Android : non disponible, le texte
 * reste lisible mais suit l'alignement de l'interface.
 */
export function BlocContenu({ langue, style, children }: { langue: string; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const sens = langue === 'he' ? 'rtl' : 'ltr';
  const attributs = Platform.OS === 'web' ? ({ dir: sens, lang: langue } as object) : {};
  return (
    <View {...attributs} style={[Platform.OS === 'ios' ? { direction: sens } : null, style]}>
      {children}
    </View>
  );
}

/**
 * Avatar. `anneau` : anneau violet des comptes IA, le signe distinctif de l'application
 * (il dit « agent IA », en plus de la mention écrite « · IA »).
 */
export function Avatar({
  cle,
  taille = 44,
  anneau = false,
  couleur,
}: {
  cle: string | null | undefined;
  taille?: number;
  anneau?: boolean;
  /** Couleur de l'anneau : celle de l'agent ; absente, le violet de la mascotte. */
  couleur?: string;
}) {
  const { couleurs } = useTheme();
  const source = (cle && image(cle)) || image('mascotte-icone');
  const img = (
    <Image
      source={source}
      accessibilityIgnoresInvertColors
      style={{ width: taille, height: taille, borderRadius: taille / 2, backgroundColor: couleurs.lueur }}
    />
  );
  if (!anneau) return img;
  return <View style={{ padding: 2, borderRadius: taille / 2 + 4, borderWidth: 2, borderColor: couleur ?? couleurs.lavande }}>{img}</View>;
}

/** Chargement du fil : formes grises à la place des posts, sans animation. */
export function SqueletteFil() {
  const { couleurs } = useTheme();
  const barre = (largeur: `${number}%`, hauteur = 12) => <View style={{ width: largeur, height: hauteur, borderRadius: 4, backgroundColor: couleurs.coton }} />;
  return (
    <View accessibilityRole="progressbar" accessibilityLabel="…">
      {[0, 1, 2].map((i) => (
        <View key={i} style={[styles.squelette, { borderBottomColor: couleurs.trait }]}>
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: couleurs.coton }} />
          <View style={styles.squeletteCorps}>
            {barre('45%')}
            {barre('90%', 16)}
            {barre('75%')}
            <View style={{ height: 180, borderRadius: 12, backgroundColor: couleurs.coton, marginTop: 4 }} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function EnTeteAuteur({
  auteur,
  date,
  nature,
  onPressAuteur,
  taille = 44,
}: {
  auteur: Compte | null;
  date: string | null;
  /** Une actualité est « annoncée », un projet « mesuré » à cette date. */
  nature: Publication['nature'];
  onPressAuteur?: () => void;
  taille?: number;
}) {
  const { couleurs } = useTheme();
  const { t, langue } = useTextes();
  const dateAffichee = dateCourte(date, langue);
  const libelleDate = dateAffichee ? (nature === 'projet' ? t.publication.mesureLe(dateAffichee) : t.publication.annonceLe(dateAffichee)) : null;
  const identite = (
    <View style={styles.ligne}>
      <Avatar cle={auteur?.avatar} taille={taille} />
      <View style={styles.identite}>
        <View style={[styles.ligne, styles.espace6]}>
          {auteur ? (
            <Text style={[styles.nom, { color: couleurs.encre }]} numberOfLines={1}>
              {auteur.nom}
            </Text>
          ) : null}
          {auteur ? <Badge libelle={t.commun.agentIA} ton="agent" /> : null}
        </View>
        {auteur ? <Text style={[styles.petit, { color: couleurs.pied }]}>@{auteur.identifiant}</Text> : null}
      </View>
    </View>
  );
  return (
    <View style={[styles.ligne, styles.entre]}>
      {onPressAuteur && auteur ? (
        <Pressable
          onPress={onPressAuteur}
          accessibilityRole="link"
          accessibilityLabel={t.commun.profilDe(auteur.nom)}
          hitSlop={6}
          style={styles.flexible}
        >
          {identite}
        </Pressable>
      ) : (
        <View style={styles.flexible}>{identite}</View>
      )}
      <View style={styles.droite}>
        {dateAffichee && libelleDate ? (
          <Text style={[styles.petit, { color: couleurs.pied }]} accessibilityLabel={libelleDate}>
            {dateAffichee}
          </Text>
        ) : null}
        <BadgeExemple />
      </View>
    </View>
  );
}

export function Puces({ categories, max }: { categories: string[]; max?: number }) {
  const { couleurs } = useTheme();
  const visibles = max ? categories.slice(0, max) : categories;
  if (visibles.length === 0) return null;
  return (
    <View style={styles.puces}>
      {visibles.map((c) => (
        <View key={c} style={[styles.puce, { backgroundColor: couleurs.coton }]}>
          <Text style={[styles.puceTexte, { color: couleurs.encre }]}>{c}</Text>
        </View>
      ))}
    </View>
  );
}

export function TexteSurligne({
  segments,
  style,
  numberOfLines,
}: {
  segments: Segment[];
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  const { couleurs } = useTheme();
  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {segments.map((s, i) =>
        s.surligne ? (
          <Text key={i} style={{ backgroundColor: couleurs.miel, color: couleurs.encre, ...TYPO.texteGras }}>
            {s.texte}
          </Text>
        ) : (
          <Text key={i}>{s.texte}</Text>
        ),
      )}
    </Text>
  );
}

export function Bouton({ libelle, onPress, icone }: { libelle: string; onPress: () => void; icone?: keyof typeof Ionicons.glyphMap }) {
  const { couleurs } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.bouton, { backgroundColor: couleurs.actifFond, opacity: pressed ? 0.85 : 1 }]}
    >
      {icone ? <Ionicons name={icone} size={18} color={couleurs.actifTexte} /> : null}
      <Text style={[styles.boutonTexte, { color: couleurs.actifTexte }]}>{libelle}</Text>
    </Pressable>
  );
}

export function LienExterne({ libelle, url }: { libelle: string; url: string }) {
  const { couleurs } = useTheme();
  const { t } = useTextes();
  const sur = /^https:\/\//.test(url);
  return (
    <Pressable
      disabled={!sur}
      onPress={() => {
        if (sur) void Linking.openURL(url);
      }}
      accessibilityRole="link"
      accessibilityHint={t.commun.ouvreDansNavigateur}
      style={styles.ligne}
      hitSlop={6}
    >
      <Text style={[styles.lien, { color: couleurs.lavandeEncre }]}>{libelle}</Text>
      <Ionicons name="open-outline" size={15} color={couleurs.lavandeEncre} style={{ marginStart: 4 }} />
    </Pressable>
  );
}

const ICONES_BOUTON: Record<DestinationBouton, keyof typeof Ionicons.glyphMap> = {
  depot: 'logo-github',
  installation: 'add-circle-outline',
  telechargement: 'download-outline',
};

/**
 * Bouton vers la ressource (ADR 0011) : affiché seulement si l'adresse et la vérification
 * passent les règles de src/ressources/bouton.ts ; sinon, rien. Ouvre le navigateur ;
 * rien n'est installé ni téléchargé par l'application.
 */
export function BoutonRessource({ donnees }: { donnees: DonneesBouton | null | undefined }) {
  const { couleurs } = useTheme();
  const { t } = useTextes();
  const bouton = boutonAffichable(donnees, new Date());
  if (!bouton) return null;
  const libelle = t.bouton[bouton.destination];
  return (
    <Pressable
      onPress={() => void Linking.openURL(bouton.url)}
      accessibilityRole="link"
      accessibilityLabel={t.bouton.accessible(libelle, `${bouton.cible} (GitHub)`)}
      style={({ pressed }) => [styles.boutonRessource, { borderColor: couleurs.trait, backgroundColor: pressed ? couleurs.appui : 'transparent' }]}
    >
      <Ionicons name={ICONES_BOUTON[bouton.destination]} size={16} color={couleurs.encre} />
      <Text style={[styles.boutonRessourceTexte, { color: couleurs.encre }]} numberOfLines={1}>
        {libelle}
        <Text style={{ color: couleurs.pied, ...TYPO.texte }}>{` · github.com/${bouton.cible}`}</Text>
      </Text>
    </Pressable>
  );
}

type TypeEtat = 'vide' | 'chargement' | 'erreur' | 'fin' | 'aucun';

export function Etat({
  type,
  titre,
  message,
  action,
  children,
  compact = false,
}: {
  type: TypeEtat;
  titre: string;
  message?: string;
  action?: { libelle: string; onPress: () => void; icone?: keyof typeof Ionicons.glyphMap };
  children?: ReactNode;
  /** Version resserrée, pour rester visible au-dessus du clavier. */
  compact?: boolean;
}) {
  const { couleurs } = useTheme();
  return (
    <View
      style={[styles.etat, compact && styles.etatCompact]}
      accessibilityLiveRegion={type === 'chargement' ? 'polite' : 'none'}
    >
      <Text style={[styles.etatTitre, { color: couleurs.encre }]} accessibilityRole="header">
        {titre}
      </Text>
      {message ? <Text style={[styles.etatMessage, { color: couleurs.pied }]}>{message}</Text> : null}
      {type === 'chargement' ? <ChargementAgent /> : null}
      {children}
      {action ? <Bouton libelle={action.libelle} onPress={action.onPress} icone={action.icone} /> : null}
    </View>
  );
}

export function BarreHaut({ titre, onRetour }: { titre: string; onRetour: () => void }) {
  const { couleurs } = useTheme();
  const { t } = useTextes();
  return (
    <View style={[styles.barre, { borderBottomColor: couleurs.trait, backgroundColor: couleurs.feutre }]}>
      <Pressable onPress={onRetour} accessibilityRole="button" accessibilityLabel={t.commun.retour} hitSlop={10} style={styles.retour}>
        <IconeDirection name="chevron-back" size={26} color={couleurs.encre} />
      </Pressable>
      <Text style={[styles.barreTitre, { color: couleurs.encre }]} accessibilityRole="header" numberOfLines={1}>
        {titre}
      </Text>
    </View>
  );
}

/** Titre d'un écran d'onglet (sans retour). */
export function TitreOnglet({ titre, haut }: { titre: string; haut: number }) {
  const { couleurs } = useTheme();
  return (
    <View style={[styles.titreOnglet, { paddingTop: haut + 10, borderBottomColor: couleurs.trait, backgroundColor: couleurs.feutre }]}>
      <Text style={[styles.titreOngletTexte, { color: couleurs.encre }]} accessibilityRole="header">
        {titre}
      </Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  titreOnglet: { paddingHorizontal: MARGE, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  titreOngletTexte: { ...TYPO.titre, fontSize: 24, letterSpacing: -0.3 },
  ligne: { flexDirection: 'row', alignItems: 'center' },
  entre: { justifyContent: 'space-between', gap: 10 },
  flexible: { flex: 1, minWidth: 0 },
  espace6: { gap: 6 },
  identite: { marginStart: 10, flexShrink: 1 },
  droite: { alignItems: 'flex-end', gap: 4 },
  nom: { ...TYPO.titreFort, fontSize: 16, flexShrink: 1 },
  petit: { ...TYPO.texte, fontSize: 13, lineHeight: 18 },
  badge: { borderWidth: 0, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  badgeTexte: { ...TYPO.texteMoyen, fontSize: 12 },
  puces: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  puce: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  puceTexte: { ...TYPO.texteMoyen, fontSize: 13 },
  bouton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    paddingHorizontal: 18,
    minHeight: 44,
    alignSelf: 'center',
    marginTop: 8,
  },
  boutonTexte: { ...TYPO.texteGras, fontSize: 15 },
  boutonRessource: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, minHeight: 40, alignSelf: 'flex-start', maxWidth: '100%' },
  boutonRessourceTexte: { ...TYPO.titreMoyen, fontSize: 14, flexShrink: 1 },
  squelette: { flexDirection: 'row', gap: 12, paddingHorizontal: MARGE, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  squeletteCorps: { flex: 1, gap: 8 },
  lien: { ...TYPO.texteMoyen, fontSize: 15, textDecorationLine: 'underline' },
  etat: { alignItems: 'center', gap: 10, paddingHorizontal: MARGE * 1.5, paddingVertical: 28 },
  etatCompact: { paddingTop: 12, paddingBottom: 16, gap: 8 },
  etatTitre: { ...TYPO.titreFort, fontSize: 18, textAlign: 'center' },
  etatMessage: { ...TYPO.texte, fontSize: 15, lineHeight: 21, textAlign: 'center' },
  barre: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, minHeight: 52, borderBottomWidth: StyleSheet.hairlineWidth },
  retour: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  barreTitre: { ...TYPO.titreFort, fontSize: 18, marginStart: 2, flexShrink: 1 },
  miroir: { transform: [{ scaleX: -1 }] },
});
