/**
 * Shared UI primitives — the mono design system for the mobile app.
 * Card, Badge, Button, Pill, ScreenHeader, EmptyState, Loading, Avatar, StatTrend.
 */
import React from 'react';
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
  StyleProp,
} from 'react-native';
import { TrendingUp, TrendingDown, Plus } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { cardEntering } from './motion';
import { colors, radius, spacing, type, shadow } from '../theme';

export const AddButton: React.FC<{ onPress: () => void }> = ({ onPress }) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [addStyles.btn, pressed && { transform: [{ scale: 0.94 }] }]}
    hitSlop={6}
  >
    <Plus size={20} color={colors.onInk} strokeWidth={2.5} />
  </Pressable>
);

const addStyles = StyleSheet.create({
  btn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.raised,
  },
});

export const Card: React.FC<{
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  /** Stagger index for a fade-in-up entrance; omit for a plain soft fade. */
  index?: number;
  /** Set false to disable the entrance animation (e.g. inside virtualized lists). */
  animated?: boolean;
  entering?: any;
}> = ({ children, style, padded = true, index, animated = true, entering }) => {
  if (!animated) {
    return <View style={[styles.card, padded && { padding: spacing.lg }, style]}>{children}</View>;
  }
  return (
    <Animated.View
      entering={entering ?? (index != null ? cardEntering(index) : FadeIn.duration(320))}
      style={[styles.card, padded && { padding: spacing.lg }, style]}
    >
      {children}
    </Animated.View>
  );
};

export const Badge: React.FC<{ label: string; fg?: string; bg?: string; style?: StyleProp<ViewStyle> }> = ({
  label,
  fg = colors.inkSoft,
  bg = colors.surfaceAlt,
  style,
}) => (
  <View style={[styles.badge, { backgroundColor: bg }, style]}>
    <Text style={[styles.badgeText, { color: fg }]} numberOfLines={1}>
      {label}
    </Text>
  </View>
);

export const Label: React.FC<{ children: React.ReactNode; style?: StyleProp<TextStyle> }> = ({
  children,
  style,
}) => <Text style={[styles.label, style]}>{children}</Text>;

export const Button: React.FC<{
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}> = ({ title, onPress, variant = 'primary', loading, disabled, icon, style }) => {
  const isPrimary = variant === 'primary';
  const isGhost = variant === 'ghost';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        isPrimary && { backgroundColor: colors.ink },
        variant === 'secondary' && {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
        },
        isGhost && { backgroundColor: 'transparent' },
        (disabled || loading) && { opacity: 0.5 },
        pressed && { transform: [{ scale: 0.98 }] },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? colors.onInk : colors.ink} size="small" />
      ) : (
        <View style={styles.buttonInner}>
          {icon}
          <Text
            style={[
              styles.buttonText,
              { color: isPrimary ? colors.onInk : isGhost ? colors.muted : colors.ink },
            ]}
          >
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
};

export const Avatar: React.FC<{ text: string; size?: number; style?: StyleProp<ViewStyle> }> = ({
  text,
  size = 40,
  style,
}) => (
  <View
    style={[
      {
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.surfaceAlt,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: colors.border,
      },
      style,
    ]}
  >
    <Text style={{ color: colors.inkSoft, fontWeight: '700', fontSize: size * 0.36 }}>{text}</Text>
  </View>
);

export const ScreenHeader: React.FC<{
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}> = ({ title, subtitle, right }) => (
  <Animated.View entering={FadeInDown.duration(320)} style={styles.screenHeader}>
    <View style={{ flex: 1 }}>
      <Text style={styles.screenTitle}>{title}</Text>
      {subtitle ? <Text style={styles.screenSubtitle}>{subtitle}</Text> : null}
    </View>
    {right}
  </Animated.View>
);

export const StatTrend: React.FC<{ value: number }> = ({ value }) => {
  const up = value >= 0;
  const Icon = up ? TrendingUp : TrendingDown;
  const color = up ? colors.win : colors.lose;
  return (
    <View style={[styles.trend, { backgroundColor: up ? colors.winSoft : colors.loseSoft }]}>
      <Icon size={12} color={color} strokeWidth={2.5} />
      <Text style={[styles.trendText, { color }]}>{Math.abs(value)}%</Text>
    </View>
  );
};

export const Loading: React.FC<{ label?: string }> = ({ label }) => (
  <View style={styles.center}>
    <ActivityIndicator color={colors.ink} />
    {label ? <Text style={styles.centerText}>{label}</Text> : null}
  </View>
);

export const EmptyState: React.FC<{ icon?: React.ReactNode; title: string; subtitle?: string }> = ({
  icon,
  title,
  subtitle,
}) => (
  <Animated.View entering={FadeIn.duration(400)} style={styles.center}>
    {icon ? <View style={styles.emptyIcon}>{icon}</View> : null}
    <Text style={styles.emptyTitle}>{title}</Text>
    {subtitle ? <Text style={styles.centerText}>{subtitle}</Text> : null}
  </Animated.View>
);

export const Divider: React.FC<{ style?: StyleProp<ViewStyle> }> = ({ style }) => (
  <View style={[{ height: 1, backgroundColor: colors.borderSoft }, style]} />
);

export const Row: React.FC<{ label: string; value?: React.ReactNode }> = ({ label, value }) => (
  <View style={styles.kvRow}>
    <Text style={styles.kvLabel}>{label}</Text>
    <View style={styles.kvValueWrap}>
      {typeof value === 'string' || typeof value === 'number' ? (
        <Text style={styles.kvValue}>{value || '—'}</Text>
      ) : (
        value ?? <Text style={styles.kvValue}>—</Text>
      )}
    </View>
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    ...shadow.card,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 11, fontWeight: '600' },
  label: { ...type.label, color: colors.faint },
  button: {
    height: 50,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  buttonInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  buttonText: { fontSize: 14, fontWeight: '600' },
  screenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  screenTitle: { ...type.h1, color: colors.ink },
  screenSubtitle: { ...type.small, color: colors.muted, marginTop: 2 },
  trend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  trendText: { fontSize: 11, fontWeight: '600' },
  center: { alignItems: 'center', justifyContent: 'center', padding: spacing['3xl'], gap: spacing.md },
  centerText: { ...type.small, color: colors.muted, textAlign: 'center' },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { ...type.h3, color: colors.inkSoft },
  kvRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    gap: spacing.lg,
  },
  kvLabel: { ...type.small, color: colors.muted },
  kvValueWrap: { flex: 1, alignItems: 'flex-end' },
  kvValue: { ...type.bodyStrong, color: colors.ink, textAlign: 'right' },
});

export { styles as uiStyles };
