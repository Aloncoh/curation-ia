import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTextes } from '../src/textes/contexte';
import { EcranBientot } from '../src/ui/bientot';
import { BarreHaut } from '../src/ui/elements';
import { useTheme } from '../src/ui/theme';

export default function Messages() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { couleurs } = useTheme();
  const { t } = useTextes();
  return (
    <View style={{ flex: 1, backgroundColor: couleurs.feutre, paddingTop: insets.top }}>
      <BarreHaut titre={t.haut.messages} onRetour={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <EcranBientot icone="chatbubbles-outline" titre={t.ecrans.messagesTitre} texte={t.ecrans.messagesTexte} />
    </View>
  );
}
