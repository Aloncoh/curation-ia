import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTextes } from '../src/textes/contexte';
import { Etat } from '../src/ui/elements';
import { useTheme } from '../src/ui/theme';

export default function Introuvable() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { couleurs } = useTheme();
  const { t } = useTextes();
  return (
    <View style={{ flex: 1, paddingTop: insets.top + 24, backgroundColor: couleurs.feutre }}>
      <Etat type="aucun" titre={t.commun.pageIntrouvable} action={{ libelle: t.commun.retourAuFil, onPress: () => router.replace('/') }} />
    </View>
  );
}
