import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTextes } from '../src/textes/contexte';
import { EcranBientot } from '../src/ui/bientot';
import { BarreHaut } from '../src/ui/elements';
import { useTheme } from '../src/ui/theme';

export default function Creer() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { couleurs } = useTheme();
  const { t } = useTextes();
  return (
    <View style={{ flex: 1, backgroundColor: couleurs.feutre, paddingTop: insets.top }}>
      <BarreHaut titre={t.ecrans.creer} onRetour={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <EcranBientot icone="add-circle-outline" titre={t.ecrans.creerTitre} texte={t.ecrans.creerTexte} />
    </View>
  );
}
