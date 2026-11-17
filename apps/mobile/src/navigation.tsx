/**
 * Navigation racine : accès protégés et ouverture.
 *
 * Produit cible : connexion obligatoire. En M2, la seule session possible est
 * l'accès de démonstration temporaire (src/config.ts).
 * - Sans session : « Bienvenue » seulement.
 * - Avec session : onglets, préférences (au premier passage), recherche, détails…
 */

import { Stack, usePathname } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEtatAppareil } from './appareil/etat';
import { MASCOTTE_BIENVENUE, Ouverture } from './ouverture/Ouverture';
import { SourceProvider, useSource } from './donnees/source';
import { LangueProvider, useTextes } from './textes/contexte';
import { useTheme } from './ui/theme';

/** Les publications sont demandées dans la langue de l'interface (API v1 : `?langue=`). */
function SourceSelonLangue({ children }: { children: ReactNode }) {
  const source = useSource();
  const { langue } = useTextes();
  const adaptee = useMemo(() => source.pourLangue?.(langue) ?? source, [source, langue]);
  return <SourceProvider source={adaptee}>{children}</SourceProvider>;
}

export function Navigation({ avecOuverture = true }: { avecOuverture?: boolean }) {
  const etat = useEtatAppareil();
  const { couleurs } = useTheme();
  const insets = useSafeAreaInsets();
  const [ouverture, setOuverture] = useState<{ abregee: boolean } | null>(null);
  const decide = useRef(false);
  const chemin = usePathname();

  // Au lancement, une seule fois, dès que l'état de l'appareil est lu (quelques millisecondes).
  // L'outil d'aperçu (développement seulement) affiche lui-même l'ouverture, image par image.
  useEffect(() => {
    if (!etat.pret || decide.current) return;
    decide.current = true;
    if (avecOuverture && !chemin.startsWith('/apercu-ouverture')) setOuverture({ abregee: etat.ouvertureVue });
  }, [etat.pret, etat.ouvertureVue, avecOuverture, chemin]);

  // « Revoir l'ouverture » depuis l'espace personnel.
  useEffect(() => {
    if (etat.demandeOuverture > 0) setOuverture({ abregee: false });
  }, [etat.demandeOuverture]);

  if (!etat.pret) return <View style={{ flex: 1, backgroundColor: couleurs.feutre }} />;

  const connecte = etat.session !== null;
  return (
    <LangueProvider choix={etat.langue}>
    <SourceSelonLangue>
    <View style={{ flex: 1, backgroundColor: couleurs.feutre }}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: couleurs.feutre } }}>
        <Stack.Protected guard={!connecte}>
          <Stack.Screen name="bienvenue" options={{ animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Protected guard={connecte}>
          <Stack.Screen name="(onglets)" options={{ animation: 'fade' }} />
          <Stack.Screen name="preferences" options={{ animation: 'fade' }} />
          <Stack.Screen name="recherche" options={{ animation: 'fade' }} />
          <Stack.Screen name="publication/[id]" />
          <Stack.Screen name="compte/[id]" />
          <Stack.Screen name="relations" />
          <Stack.Screen name="reglages" />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="creer" options={{ presentation: 'modal' }} />
        </Stack.Protected>
      </Stack>
      {ouverture ? (
        <Ouverture
          key={etat.demandeOuverture}
          abregee={ouverture.abregee}
          cible={connecte ? null : { centreY: insets.top + MASCOTTE_BIENVENUE.haut + MASCOTTE_BIENVENUE.taille / 2, taille: MASCOTTE_BIENVENUE.taille }}
          onFin={() => {
            setOuverture(null);
            etat.marquerOuvertureVue();
          }}
        />
      ) : null}
    </View>
    </SourceSelonLangue>
    </LangueProvider>
  );
}
