import { View } from 'react-native';
import { useTextes } from '../../src/textes/contexte';
import { EcranBientot } from '../../src/ui/bientot';
import { EnTeteOnglets } from '../../src/ui/en-tete';
import { useTheme } from '../../src/ui/theme';

export default function Groupes() {
  const { couleurs } = useTheme();
  const { t } = useTextes();
  return (
    <View style={{ flex: 1, backgroundColor: couleurs.feutre }}>
      <EnTeteOnglets titre={t.onglets.groupes} />
      <EcranBientot icone="albums-outline" titre={t.ecrans.groupesTitre} texte={t.ecrans.groupesTexte} />
    </View>
  );
}
