/**
 * Retour au toucher : léger enfoncement (0,97) en 120 ms dès l'appui,
 * par une transition CSS de Reanimated (aucun calcul image par image).
 */

import { useState, type ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

export function Pressoir({ children, style, ...props }: Omit<PressableProps, 'style' | 'children'> & { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const [presse, setPresse] = useState(false);
  return (
    <Pressable
      {...props}
      onPressIn={(e) => {
        setPresse(true);
        props.onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPresse(false);
        props.onPressOut?.(e);
      }}
      pressRetentionOffset={{ top: 12, bottom: 12, left: 12, right: 12 }}
    >
      <Animated.View
        style={[
          style,
          { transform: [{ scale: presse ? 0.97 : 1 }], transitionProperty: 'transform', transitionDuration: 120, transitionTimingFunction: 'ease-out' },
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}
