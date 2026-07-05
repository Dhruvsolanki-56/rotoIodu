/**
 * Animated brand splash — a soft radial glow, the Rototech logo springing in,
 * and a thin loading bar, then a gentle fade-out to reveal the app.
 * Self-driven: plays its timeline then calls onFinish.
 */
import React, { useEffect } from 'react';
import { View, StyleSheet, Image, useWindowDimensions } from 'react-native';
import Svg, { Defs, RadialGradient, Stop, Circle } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSpring,
  withRepeat,
  Easing,
  runOnJS,
  interpolate,
} from 'react-native-reanimated';

const HOLD_MS = 1500; // time the logo rests before the exit fade

export const AnimatedSplash: React.FC<{ onFinish: () => void }> = ({ onFinish }) => {
  const { width } = useWindowDimensions();
  const glowSize = Math.min(width * 0.95, 380);

  const logoOpacity = useSharedValue(0);
  const logoScale = useSharedValue(0.82);
  const logoY = useSharedValue(16);
  const glow = useSharedValue(0.45);
  const bar = useSharedValue(0);
  const containerOpacity = useSharedValue(1);
  const containerScale = useSharedValue(1);

  useEffect(() => {
    // ── Entrance ──
    logoOpacity.value = withTiming(1, { duration: 650, easing: Easing.out(Easing.cubic) });
    logoScale.value = withSpring(1, { damping: 12, stiffness: 120, mass: 0.9 });
    logoY.value = withSpring(0, { damping: 14, stiffness: 120 });
    glow.value = withRepeat(
      withTiming(0.9, { duration: 1500, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
    bar.value = withDelay(350, withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.cubic) }));

    // ── Exit ── after the hold, fade + lift the whole overlay, then finish.
    const exitAt = 650 + HOLD_MS;
    containerScale.value = withDelay(exitAt, withTiming(1.06, { duration: 520, easing: Easing.in(Easing.cubic) }));
    containerOpacity.value = withDelay(
      exitAt,
      withTiming(0, { duration: 520, easing: Easing.in(Easing.cubic) }, (finished) => {
        if (finished) runOnJS(onFinish)();
      }),
    );
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const containerStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.value,
    transform: [{ scale: containerScale.value }],
  }));
  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }, { translateY: logoY.value }],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value,
    transform: [{ scale: interpolate(glow.value, [0.45, 0.9], [1, 1.12]) }],
  }));
  const barFillStyle = useAnimatedStyle(() => ({ width: `${bar.value * 100}%` }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.container, containerStyle]}>
      {/* Soft brand glow */}
      <Animated.View style={[styles.glow, glowStyle]} pointerEvents="none">
        <Svg width={glowSize} height={glowSize}>
          <Defs>
            <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#3b82f6" stopOpacity="0.24" />
              <Stop offset="0.55" stopColor="#6366f1" stopOpacity="0.10" />
              <Stop offset="1" stopColor="#6366f1" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx={glowSize / 2} cy={glowSize / 2} r={glowSize / 2} fill="url(#glow)" />
        </Svg>
      </Animated.View>

      {/* Logo */}
      <Animated.View style={logoStyle}>
        <Image
          source={require('../../assets/rototech-full-logo.png')}
          style={{ width: Math.min(width * 0.75, 320), height: 120 }}
          resizeMode="contain"
        />
      </Animated.View>

      {/* Loading bar */}
      <View style={styles.barTrack}>
        <Animated.View style={[styles.barFill, barFillStyle]} />
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  glow: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  barTrack: {
    position: 'absolute',
    bottom: '18%',
    width: 140,
    height: 3,
    borderRadius: 3,
    backgroundColor: '#eef0f2',
    overflow: 'hidden',
  },
  barFill: {
    height: 3,
    borderRadius: 3,
    backgroundColor: '#2563eb',
  },
});
