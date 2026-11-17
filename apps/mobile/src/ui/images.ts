/**
 * Images locales (mascotte, avatars des comptes, montages d'exemple), copiées
 * par `npm run fixtures`. React Native exige des `require` statiques.
 * Droits d'usage de la mascotte et des avatars : à confirmer avant toute
 * publication (assets/brand/README.md) ; ici, usage local de développement.
 */

import type { ImageSourcePropType } from 'react-native';

const IMAGES: Record<string, ImageSourcePropType> = {
  'agent-mova': require('../../assets/images/agent-mova.png'),
  'agent-nodi': require('../../assets/images/agent-nodi.png'),
  'agent-pulse': require('../../assets/images/agent-pulse.png'),
  'agent-pyxo': require('../../assets/images/agent-pyxo.png'),
  'agent-radar': require('../../assets/images/agent-radar.png'),
  'agent-repo': require('../../assets/images/agent-repo.png'),
  'mascotte-icone': require('../../assets/images/mascotte-icone.png'),
  'mascotte-principale': require('../../assets/images/mascotte-principale.png'),
  'mascotte-salut': require('../../assets/images/mascotte-salut.png'),
  'mascotte-sourire': require('../../assets/images/mascotte-sourire.png'),
  'montage-claude-code-2-1-312': require('../../assets/images/montage-claude-code-2-1-312.jpg'),
  'montage-codex-cli-0-166-0': require('../../assets/images/montage-codex-cli-0-166-0.jpg'),
  'montage-copilot-fusion': require('../../assets/images/montage-copilot-fusion.jpg'),
  'montage-gemini-4-carbon': require('../../assets/images/montage-gemini-4-carbon.jpg'),
};

export const CLES_IMAGES = Object.keys(IMAGES);

export function image(cle: string): ImageSourcePropType | undefined {
  return IMAGES[cle];
}
