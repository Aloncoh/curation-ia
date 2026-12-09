/**
 * Onglet Explorer, tant qu'on ne cherche rien : le réseau du site, rangé.
 *
 * Demandes de l'utilisateur : « je veux que tu reprennes les actualités du site, tu éclaircis,
 * répertories mieux » (2026-12-03), puis « reprends le front du site » (2026-12-04). L'onglet
 * reprend deux pages du site, avec leurs règles et leurs mots (src/recherche/classement.ts, catalogue
 * partagé) et la même carte de post (src/ui/post.tsx) :
 * - les pilules d'entreprises de l'accueil du réseau (`/fil`) : « Toutes », puis chaque entreprise
 *   présente dans les 50 dernières publications, avec son nombre de posts ; en choisir une n'affiche
 *   que ses posts ;
 * - sans entreprise choisie, le top des dernières 24 heures de la page Explorer (`/recherche`),
 *   chaque carte disant combien de sources rapportent l'annonce.
 * Le fil complet reste sur l'accueil de l'application.
 * Chaque pilule porte le logo de l'entreprise, celui du site (src/sujets/sujet.ts, src/ui/logo.tsx) ;
 * il dit de qui les posts parlent, pas un partenariat.
 *
 * Rien n'est animé : c'est un écran de consultation, ouvert souvent.
 */

import { textesDe } from '@curation/textes';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useChargement, useSource, type PublicationAvecAuteur } from '../donnees/source';
import { useTextes } from '../textes/contexte';
import { Etat } from '../ui/elements';
import { Post } from '../ui/post';
import { MARGE, RELIEF, TYPO, useTheme } from '../ui/theme';
import { sujetDeLAdresse } from '../sujets/sujet';
import { LogoSujet } from '../ui/logo';
import { BoutonSuivre } from '../ui/suivre';
import { ENTREPRISES, deLEntreprise, repertorier } from './classement';

/** Nombre de publications lues : la dernière page du site, comme sur ses pages Réseau et Explorer. */
const PORTEE = 50;

export function RepertoireActualites() {
  const source = useSource();
  const router = useRouter();
  const { couleurs } = useTheme();
  const { t, langue } = useTextes();
  const partages = textesDe(langue);
  const [choix, setChoix] = useState<string | null>(null);
  const charge = useChargement(() => source.fil({ limite: PORTEE }).then((page) => repertorier(page.elements, new Date())), [source]);

  if (charge.etat === 'chargement') return <Etat type="chargement" compact titre={t.fil.chargement} />;
  if (charge.etat === 'erreur') {
    return <Etat type="erreur" compact titre={partages.fil.erreur} message={charge.message} action={{ libelle: t.commun.reessayer, onPress: charge.recharger, icone: 'refresh' }} />;
  }

  const repertoire = charge.donnees;
  if (repertoire.elements.length === 0) return <Etat type="vide" compact titre={partages.fil.vide} message={partages.fil.videMessage} />;

  // Une entreprise choisie puis disparue du rechargement : retour à toutes.
  const entreprise = repertoire.entreprises.some((e) => e.cle === choix) ? choix : null;
  const carte = (e: PublicationAvecAuteur, raison?: string) => {
    const id = encodeURIComponent(e.publication.id);
    return (
      <Post
        key={e.publication.id}
        element={e}
        raison={raison}
        onOuvrir={() => router.push(`/publication/${id}`)}
        onSources={() => router.push(`/publication/${id}?sources=1`)}
        onAuteur={() => router.push(`/compte/${encodeURIComponent(e.publication.compteId)}`)}
      />
    );
  };

  // Pilule du site : blanche, cerclée d'un filet ; choisie, elle devient sombre.
  const pilule = (cle: string | null, nom: string, n: number | null) => {
    const actif = entreprise === cle;
    const sujet = cle === null ? null : sujetDeLAdresse(ENTREPRISES.find((e) => e.cle === cle)?.adresse);
    return (
      <Pressable
        key={cle ?? 'toutes'}
        onPress={() => setChoix(cle)}
        accessibilityRole="radio"
        accessibilityState={{ checked: actif }}
        accessibilityLabel={n === null ? nom : `${nom}, ${partages.vitrine.nPosts(n)}`}
        hitSlop={4}
        style={({ pressed }) => [
          styles.pilule,
          RELIEF.bouton,
          cle === null ? styles.piluleToutes : null,
          { backgroundColor: actif ? couleurs.encre : couleurs.feutre, borderColor: actif ? couleurs.encre : couleurs.trait, opacity: pressed ? 0.85 : 1 },
        ]}
      >
        {sujet ? (
          // Pastille toujours claire : les logos sont dessinés pour un fond clair.
          <View style={styles.pastille}>
            <LogoSujet logo={sujet.logo} couleur={sujet.couleur} taille={20} />
          </View>
        ) : null}
        <Text style={[styles.piluleNom, { color: actif ? couleurs.feutre : couleurs.encre }]}>{nom}</Text>
        {n === null ? null : <Text style={[styles.piluleNombre, { color: actif ? couleurs.feutre : couleurs.pied }]}>{n}</Text>}
      </Pressable>
    );
  };

  return (
    <View style={styles.repertoire}>
      {repertoire.entreprises.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pilules} accessibilityRole="radiogroup" accessibilityLabel={partages.vitrine.entreprises}>
          {pilule(null, partages.vitrine.toutesEntreprises, null)}
          {repertoire.entreprises.map((e) => pilule(e.cle, e.nom, e.n))}
        </ScrollView>
      ) : null}

      {entreprise ? (
        <View>
          <View style={styles.enteteEntreprise}>
            <Text style={[styles.note, styles.noteSeule, styles.noteEntreprise, { color: couleurs.pied }]} accessibilityLiveRegion="polite">
              {partages.vitrine.parmiDerniers(deLEntreprise(repertoire, entreprise).length, repertoire.elements.length)}
            </Text>
            <BoutonSuivre type="entreprises" cle={entreprise} nom={ENTREPRISES.find((e) => e.cle === entreprise)?.nom ?? entreprise} />
          </View>
          {deLEntreprise(repertoire, entreprise).map((e) => carte(e))}
        </View>
      ) : (
        <View>
          <Text style={[styles.titreRayon, { color: couleurs.encre }]} accessibilityRole="header">
            {partages.recherche.top24}
          </Text>
          <Text style={[styles.note, { color: couleurs.pied }]}>{repertoire.top.length > 0 ? partages.recherche.top24Regle : partages.recherche.top24Vide}</Text>
          {repertoire.top.map((c) => carte(c.element, partages.recherche.nSources(c.sources)))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  repertoire: { alignSelf: 'stretch', gap: 14 },
  pilules: { gap: 8, paddingHorizontal: MARGE - 4, paddingBottom: 6 },
  pilule: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, paddingStart: 4, paddingEnd: 14, borderRadius: 999, borderWidth: 1 },
  piluleToutes: { paddingStart: 16, paddingEnd: 16 },
  pastille: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f4f3f8' },
  piluleNom: { ...TYPO.texteGras, fontSize: 14 },
  piluleNombre: { ...TYPO.texteMoyen, fontSize: 12.5 },
  titreRayon: { ...TYPO.titre, fontSize: 18, letterSpacing: -0.3, paddingHorizontal: MARGE },
  note: { ...TYPO.texte, fontSize: 13.5, lineHeight: 19, paddingHorizontal: MARGE, paddingTop: 4, paddingBottom: 12 },
  noteSeule: { paddingTop: 0 },
  enteteEntreprise: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingEnd: MARGE, paddingBottom: 12 },
  noteEntreprise: { flex: 1, paddingBottom: 0 },
});
