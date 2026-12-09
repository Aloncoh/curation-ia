/**
 * Logo d'un sujet (src/sujets/sujet.ts), comme sur le site : le fichier officiel servi par le site
 * (`/logos/…`, en SVG), un tracé vectoriel à la couleur de la marque, ou un monogramme.
 * Le logo identifie le sujet ; il n'affirme aucun partenariat.
 */

import { Image } from 'expo-image';
import { Text } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { URL_SITE } from '../config';
import { urlAbsolue } from '../donnees/source-api';
import type { Logo } from '../sujets/sujet';
import donnees from '../sujets/donnees.json';
import { TYPO } from './theme';

const TRACES = donnees.traces as Record<string, string[] | undefined>;
const REMPLACEMENTS = donnees.remplacements as Record<string, { chemin: string; couleur: string } | undefined>;

export function LogoSujet({ logo, couleur, taille }: { logo: Logo; couleur: string; taille: number }) {
  if (logo.type === 'image') {
    // Fichier du site dont la taille est écrite en « em » : le décodeur natif le réduit à un point.
    // Son tracé, relevé du même fichier, est dessiné ici (noir, grille de 24).
    const traces = TRACES[logo.src];
    if (traces) {
      return (
        <Svg width={taille} height={taille} viewBox="0 0 24 24" accessible={false}>
          {traces.map((d, i) => (
            <Path key={i} d={d} fill="#000000" fillRule="evenodd" />
          ))}
        </Svg>
      );
    }
    // Fichier que le décodeur natif dessine mal (découpes, filtres) : le tracé de la même marque à la place.
    const remplacement = REMPLACEMENTS[logo.src];
    if (remplacement) {
      return (
        <Svg width={taille} height={taille} viewBox="0 0 24 24" accessible={false}>
          <Path d={remplacement.chemin} fill={remplacement.couleur} />
        </Svg>
      );
    }
    const uri = urlAbsolue(URL_SITE, logo.src);
    // Décoratif : le nom du sujet est écrit à côté.
    return uri ? <Image source={{ uri }} style={{ width: taille, height: taille }} contentFit="contain" accessible={false} /> : null;
  }
  if (logo.type === 'svg') {
    return (
      <Svg width={taille} height={taille} viewBox="0 0 24 24" accessible={false}>
        <Path d={logo.chemin} fill={couleur} />
      </Svg>
    );
  }
  return (
    <Text style={{ ...TYPO.titre, fontSize: Math.round(taille * 0.62), lineHeight: taille, color: couleur }} accessible={false}>
      {logo.lettres}
    </Text>
  );
}
