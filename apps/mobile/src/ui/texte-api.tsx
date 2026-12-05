/**
 * Publication réelle (API v1) : son texte, son bouton et ses sources.
 *
 * - Dans le fil, la carte suit celle du site (apps/web/components/CartePost.tsx, demande de
 *   l'utilisateur du 2026-12-04 : « reprends le front du site ») : l'accroche, la couverture, puis
 *   le début de la description sur trois lignes ; le texte entier est sur la page du post
 *   (apps/web/components/TexteDuPost.tsx : l'accroche, puis les blocs dans l'ordre). Une traduction
 *   porte la mention « traduit automatiquement » et « Voir l'original » ; l'original garde sa langue
 *   et son sens de lecture.
 * - Les libellés viennent du catalogue partagé `@curation/textes` (mêmes mots que le site, en
 *   anglais, français et hébreu) : aucun texte n'est réécrit ici.
 */

import { Ionicons } from '@expo/vector-icons';
import type { Publication as PublicationV1 } from '@curation/contrat';
import { textesDe } from '@curation/textes';
import { Fragment, useState, type ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { adresseCourte } from '../donnees/source-api';
import type { Publication } from '../donnees/types';
import { useTextes } from '../textes/contexte';
import { Passages, Rubrique } from './detail';
import { BlocContenu, LienExterne } from './elements';
import { dateCourte } from './format';
import { TYPO, useTheme } from './theme';

/** `apresTitre` : ce qui vient juste sous l'accroche (la couverture), comme sur la carte du site. */
export function TexteApi({ publication: p, complet, apresTitre }: { publication: PublicationV1; complet: boolean; apresTitre?: ReactNode }) {
  const { couleurs } = useTheme();
  const { langue } = useTextes();
  const partages = textesDe(langue);
  const t = partages.post;
  const [montrerOriginal, setMontrerOriginal] = useState(false);

  const blocs = montrerOriginal && p.original ? p.original : p.contenu;
  const langueAffichee = montrerOriginal || p.original === null ? p.langue_originale : p.langue;
  const aAccroche = blocs[0]?.type !== 'element' && blocs[0]?.cle === 'accroche';
  // Fil : l'accroche et le début de la description (trois lignes), comme sur le site ; page du post : tout.
  const description = blocs.find((b) => b.type === 'paragraphe' && b.cle === 'description');
  const vus = complet ? blocs : [...(aAccroche ? [blocs[0]!] : []), ...(description ? [description] : [])];
  const etapes = t.etapes as Record<string, string>;

  return (
    <View style={styles.texteBloc}>
      <BlocContenu langue={langueAffichee} style={styles.texteBloc}>
        {aAccroche ? null : apresTitre}
        {vus.map((b, i) => {
          if (b.type === 'element') {
            const lien = b.url && b.url.startsWith('https://') ? b.url : null;
            const precedent = vus[i - 1];
            const etape = b.etape && !(precedent?.type === 'element' && precedent.etape === b.etape) ? etapes[b.etape] : null;
            return (
              <View key={`${b.cle}-${i}`} style={styles.element}>
                {etape ? <Text style={[styles.etape, { color: couleurs.pied }]}>{etape}</Text> : null}
                <Text style={[styles.texte, { color: couleurs.encre }]}>
                  <Text
                    style={[TYPO.texteGras, lien ? { color: couleurs.lavandeEncre } : null]}
                    onPress={lien ? () => void Linking.openURL(lien) : undefined}
                    accessibilityRole={lien ? 'link' : undefined}
                    suppressHighlighting
                  >
                    {b.nom}
                  </Text>
                  {`\n${b.texte}`}
                </Text>
              </View>
            );
          }
          if (i === 0 && b.cle === 'accroche') {
            return (
              <Fragment key={b.cle}>
                <Text style={[styles.titre, { color: couleurs.encre }, complet && styles.titreComplet]} accessibilityRole={complet ? 'header' : undefined}>
                  {b.texte}
                </Text>
                {apresTitre}
              </Fragment>
            );
          }
          const intitule = b.cle === 'exemple_usage' ? t.rubriqueUsage : b.cle === 'limites.0' || b.cle === 'limites.aucune' ? t.rubriqueLimites : null;
          return (
            <Text key={`${b.cle}-${i}`} style={[styles.texte, { color: couleurs.encre }]} numberOfLines={complet ? undefined : 3}>
              {intitule ? <Text style={TYPO.texteGras}>{`${intitule} `}</Text> : null}
              {b.type === 'point' ? `• ${b.texte}` : b.texte}
            </Text>
          );
        })}
      </BlocContenu>
      {p.traduction && p.original ? (
        <Text style={[styles.note, { color: couleurs.pied }]}>
          {montrerOriginal ? null : `${t.traductionAuto(partages.langues.nomsDans[p.langue_originale])} · `}
          <Text
            onPress={() => setMontrerOriginal((m) => !m)}
            accessibilityRole="button"
            suppressHighlighting
            style={[TYPO.texteMoyen, { color: couleurs.lavandeEncre }]}
          >
            {montrerOriginal ? t.voirTraduction : t.voirOriginal}
          </Text>
        </Text>
      ) : null}
    </View>
  );
}

const ICONES: Record<NonNullable<PublicationV1['bouton']>['type'], keyof typeof Ionicons.glyphMap> = {
  depot: 'logo-github',
  installation: 'download-outline',
  telechargement: 'download-outline',
  source: 'open-outline',
};

/** Pilule vers la ressource ou la source, comme sur le site : type fourni par le serveur, https seulement. */
export function BoutonApi({ bouton }: { bouton: PublicationV1['bouton'] }) {
  const { couleurs } = useTheme();
  const { langue } = useTextes();
  if (!bouton || !bouton.url.startsWith('https://')) return null;
  const libelle = textesDe(langue).post.boutons[bouton.type];
  return (
    <Pressable
      onPress={() => void Linking.openURL(bouton.url)}
      accessibilityRole="link"
      accessibilityLabel={`${libelle} · ${bouton.cible}`}
      style={({ pressed }) => [styles.pilule, { borderColor: couleurs.trait, backgroundColor: pressed ? couleurs.appui : couleurs.feutre }]}
    >
      <Text style={[styles.piluleTexte, { color: couleurs.lavandeEncre }]} numberOfLines={1}>
        {libelle}
      </Text>
      <Ionicons name={ICONES[bouton.type] === 'logo-github' ? 'logo-github' : 'arrow-up-outline'} size={15} color={couleurs.lavandeEncre} style={ICONES[bouton.type] === 'logo-github' ? undefined : styles.fleche} />
    </Pressable>
  );
}

/** Panneau « Sources » d'une publication réelle : qui a rédigé, traduction, validité, passages cités, documents. */
export function SourcesApi({ publication }: { publication: Publication }) {
  const { couleurs } = useTheme();
  const { langue } = useTextes();
  const api = publication.api;
  if (!api) return null;
  const t = textesDe(langue).post;
  const s = api.sources;
  const documents = s.documents.filter((d): d is typeof d & { url: string } => typeof d.url === 'string' && d.url.startsWith('https://'));
  const miseAJour = api.validite.source_mise_a_jour;
  const note = [styles.note, { color: couleurs.pied }];
  return (
    <>
      <Text style={note}>{s.origine === 'claude_code_developpement' ? t.origineDeveloppement : t.origineAgent(s.modele ?? '—')}</Text>
      {api.traduction?.origine === 'machine' && api.original ? <Text style={note}>{t.traductionMachine(api.traduction.modele ?? '—')}</Text> : null}
      {api.validite.remplacee_par ? <Text style={note}>{t.remplaceePar(api.validite.remplacee_par.version)}</Text> : null}
      {miseAJour ? <Text style={note}>{t.sourceMiseAJour(dateCourte(miseAJour, langue) ?? miseAJour)}</Text> : null}
      {publication.titrePassages.length > 0 ? (
        <Rubrique titre={t.passagesCites(publication.titrePassages.length)}>
          <BlocContenu langue={api.langue_originale}>
            <Passages passages={publication.titrePassages} />
          </BlocContenu>
        </Rubrique>
      ) : null}
      {documents.length > 0 ? (
        <Rubrique titre={t.sources}>
          {documents.map((d) => {
            const capture = dateCourte(d.capture_le, langue);
            return (
              <View key={d.url} style={styles.document}>
                <LienExterne libelle={adresseCourte(d.url)} url={d.url} />
                {capture ? <Text style={note}>{t.captureLe(capture)}</Text> : null}
              </View>
            );
          })}
        </Rubrique>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  texteBloc: { gap: 9 },
  element: { gap: 2 },
  etape: { ...TYPO.texteMoyen, fontSize: 12, textTransform: 'uppercase' },
  // Tailles de la carte du site : titre 600 de 1,2 rem, texte de 0,95 rem.
  titre: { ...TYPO.titreFort, fontSize: 19, lineHeight: 25, letterSpacing: -0.3 },
  titreComplet: { fontSize: 23, lineHeight: 29 },
  texte: { ...TYPO.texte, fontSize: 15, lineHeight: 22 },
  pilule: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1 },
  piluleTexte: { ...TYPO.texteGras, fontSize: 14.5 },
  // « ↗ » : la flèche du site, dessinée en tournant celle du jeu d'icônes.
  fleche: { transform: [{ rotate: '45deg' }] },
  note: { ...TYPO.texte, fontSize: 13, lineHeight: 18 },
  document: { gap: 2 },
});
