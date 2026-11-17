import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTextes } from '../src/textes/contexte';
import { EcranBientot } from '../src/ui/bientot';
import { BarreHaut } from '../src/ui/elements';
import { useTheme } from '../src/ui/theme';

export default function Notifications() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { couleurs } = useTheme();
  const { t } = useTextes();
  return (
    <View style={{ flex: 1, backgroundColor: couleurs.feutre, paddingTop: insets.top }}>
      <BarreHaut titre={t.haut.notifications} onRetour={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <EcranBientot icone="notifications-outline" titre={t.ecrans.notificationsTitre} texte={t.ecrans.notificationsTexte} />
    </View>
  );
}
