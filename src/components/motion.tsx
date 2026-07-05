/**
 * Shared motion primitives so every screen feels alive and consistent:
 *  - PressableScale: springy press feedback for tappable rows/cards
 *  - entrance presets: staggered fade-in-up for list rows and detail cards
 */
import React from 'react';
import { Pressable, PressableProps, ViewStyle, StyleProp } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  FadeInDown,
  FadeIn,
} from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const SPRING = { damping: 18, stiffness: 320, mass: 0.6 };

export const PressableScale: React.FC<
  PressableProps & { children: React.ReactNode; style?: StyleProp<ViewStyle>; scaleTo?: number }
> = ({ children, style, scaleTo = 0.97, disabled, ...rest }) => {
  const s = useSharedValue(1);
  const aStyle = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <AnimatedPressable
      disabled={disabled}
      onPressIn={() => {
        if (!disabled) s.value = withSpring(scaleTo, SPRING);
      }}
      onPressOut={() => {
        s.value = withSpring(1, SPRING);
      }}
      style={[style, aStyle]}
      {...rest}
    >
      {children}
    </AnimatedPressable>
  );
};

/** Staggered fade-in-up for list rows (delay capped so long lists don't lag in). */
export function listEntering(index: number) {
  return FadeInDown.springify().damping(18).stiffness(160).delay(Math.min(index, 12) * 45);
}

/** Gentle fade-in-up for stacked detail cards. */
export function cardEntering(index: number) {
  return FadeInDown.duration(380).delay(60 + Math.min(index, 10) * 55);
}

/** Simple fade for hero/summary elements. */
export function softFade(delay = 0) {
  return FadeIn.duration(400).delay(delay);
}

export { Animated };
