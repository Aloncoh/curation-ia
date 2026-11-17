/**
 * Texte qui s'écrit lettre par lettre (demande de l'utilisateur du 2026-11-17).
 *
 * - Le texte entier est posé d'emblée, la partie pas encore écrite en transparent : la mise en page
 *   ne saute jamais, et les lecteurs d'écran lisent la phrase complète sans attendre.
 * - La dernière lettre écrite porte la couleur d'accent : c'est la « plume ».
 * - Découpe par caractères complets (accents, hébreu, émojis), jamais par demi-caractère.
 * - Avec la réduction des animations, le texte apparaît d'un coup.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { Text, type StyleProp, type TextStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

export function TexteEcrit({
  texte,
  style,
  accent,
  vitesse = 24,
  actif = true,
  onFin,
}: {
  texte: string;
  style?: StyleProp<TextStyle>;
  /** Couleur de la dernière lettre écrite. */
  accent?: string;
  /** Millisecondes par caractère. */
  vitesse?: number;
  /** Faux : rien n'est encore écrit (le texte attend son tour, sa place est déjà réservée). */
  actif?: boolean;
  onFin?: () => void;
}) {
  const reduit = useReducedMotion();
  const lettres = useMemo(() => Array.from(texte), [texte]);
  const [ecrites, setEcrites] = useState(0);
  const fin = useRef(onFin);
  fin.current = onFin;

  useEffect(() => {
    if (!actif) {
      setEcrites(0);
      return;
    }
    if (reduit || lettres.length === 0) {
      setEcrites(lettres.length);
      fin.current?.();
      return;
    }
    let n = 0;
    setEcrites(0);
    const minuteur = setInterval(() => {
      n += 1;
      setEcrites(n);
      if (n >= lettres.length) {
        clearInterval(minuteur);
        fin.current?.();
      }
    }, vitesse);
    return () => clearInterval(minuteur);
  }, [actif, lettres, reduit, vitesse]);

  const termine = ecrites >= lettres.length;
  const debut = lettres.slice(0, Math.max(ecrites - 1, 0)).join('');
  const plume = ecrites > 0 ? lettres[ecrites - 1] : '';
  const reste = lettres.slice(ecrites).join('');

  return (
    <Text style={style} accessibilityLabel={texte}>
      {debut}
      <Text style={!termine && accent ? { color: accent } : undefined}>{plume}</Text>
      <Text style={{ color: 'transparent' }}>{reste}</Text>
    </Text>
  );
}
