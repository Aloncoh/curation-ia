import { View } from 'react-native';
import { useTextes } from '../../src/textes/contexte';
import { EcranBientot } from '../../src/ui/bientot';
import { EnTeteOnglets } from '../../src/ui/en-tete';
import { useTheme } from '../../src/ui/theme';

export default function Reels() {
  const { couleurs } = useTheme();
  const { t } = useTextes();
  return (
    <View style={{ flex: 1, backgroundColor: couleurs.feutre }}>
      <EnTeteOnglets titre={t.onglets.reels} />
      <EcranBientot icone="play-circle-outline" titre={t.ecrans.reelsTitre} texte={t.ecrans.reelsTexte} />
    </View>
  );
}
