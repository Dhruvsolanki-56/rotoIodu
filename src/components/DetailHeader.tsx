import React from 'react';
import { Text, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { colors, spacing, type, shadow } from '../theme';

export const DetailHeader: React.FC<{ title: string; subtitle?: string; right?: React.ReactNode }> = ({
  title,
  subtitle,
  right,
}) => {
  const router = useRouter();
  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <Animated.View entering={FadeInDown.duration(320)} style={styles.row}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
          style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.55, transform: [{ scale: 0.94 }] }]}
          hitSlop={8}
        >
          <ChevronLeft size={20} color={colors.inkSoft} strokeWidth={2.2} />
        </Pressable>
        <Animated.View entering={FadeIn.duration(360).delay(80)} style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </Animated.View>
        {right}
      </Animated.View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { backgroundColor: colors.bg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  title: { ...type.h2, color: colors.ink },
  subtitle: { ...type.small, color: colors.muted, marginTop: 1 },
});
