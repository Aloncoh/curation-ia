import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { EtatAppareilProvider } from '../src/appareil/etat';
import { SOURCE, URL_API, URL_SITE } from '../src/config';
import { SourceProvider } from '../src/donnees/source';
import { creerSourceApi } from '../src/donnees/source-api';
import { creerSourceExemples } from '../src/donnees/source-exemples';
import { Navigation } from '../src/navigation';
import { FICHIERS_POLICES, useTheme } from '../src/ui/theme';

/** Heure et batterie lisibles sur le thème réellement affiché (Réglages > Affichage), pas seulement celui de l'appareil. */
function BarreEtat() {
  const { estSombre } = useTheme();
  return <StatusBar style={estSombre ? 'light' : 'dark'} />;
}

export default function Racine() {
  const [policesChargees, erreurPolices] = useFonts(FICHIERS_POLICES);
  // API v1 du site par défaut ; les exemples de la maquette restent disponibles sans réseau (src/config.ts).
  // La langue de l'interface est appliquée ensuite par la navigation (`pourLangue`).
  const source = useMemo(
    () => (SOURCE === 'exemples' ? creerSourceExemples() : creerSourceApi({ api: URL_API, site: URL_SITE, langue: 'en' })),
    [],
  );

  // En cas d'échec du chargement des polices, l'application s'affiche avec celles du système.
  if (!policesChargees && !erreurPolices) return null;

  return (
    <SafeAreaProvider>
      <SourceProvider source={source}>
        <EtatAppareilProvider>
          <BarreEtat />
          <Navigation />
        </EtatAppareilProvider>
      </SourceProvider>
    </SafeAreaProvider>
  );
}
