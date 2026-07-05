import React, { useEffect } from 'react';
import { Tabs } from 'expo-router';
import { View, Pressable, StyleSheet, Platform } from 'react-native';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Layers,
  LayoutGrid,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withSequence,
  withTiming,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import { colors } from '../../src/theme';

const ICONS: Record<string, any> = {
  index: LayoutDashboard,
  deals: Briefcase,
  customers: Users,
  projects: Layers,
  more: LayoutGrid,
};

// Layout math: pill padding 8, item 48 wide, gap 4 → pitch 52.
const ITEM = 48;
const GAP = 4;
const PAD = 8;
const PITCH = ITEM + GAP;

// Bouncy-but-controlled spring — smooth slide with a hint of overshoot.
const SPRING = { damping: 15, stiffness: 140, mass: 0.9 };

function TabButton({
  routeName,
  focused,
  onPress,
  onLongPress,
}: {
  routeName: string;
  focused: boolean;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const Icon = ICONS[routeName] || LayoutGrid;
  const active = useSharedValue(focused ? 1 : 0); // 0 → inactive, 1 → active
  const press = useSharedValue(1);

  useEffect(() => {
    active.value = withSpring(focused ? 1 : 0, SPRING);
  }, [focused]); // eslint-disable-line react-hooks/exhaustive-deps

  const iconWrapStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: press.value },
    ],
  }));
  const activeIconStyle = useAnimatedStyle(() => ({ opacity: active.value }));
  const inactiveIconStyle = useAnimatedStyle(() => ({ opacity: 1 - active.value }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={focused ? { selected: true } : {}}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => {
        press.value = withSpring(0.86, { damping: 15, stiffness: 400 });
      }}
      onPressOut={() => {
        press.value = withSpring(focused ? 1 : 1, { damping: 12, stiffness: 300 });
      }}
      style={styles.tabItem}
      hitSlop={6}
    >
      <Animated.View style={[styles.iconContainer, iconWrapStyle]}>
        {/* Cross-fade white (active) over muted (inactive) for a smooth color change */}
        <Animated.View style={[StyleSheet.absoluteFill, styles.center, inactiveIconStyle]}>
          <Icon size={22} color={colors.faint} strokeWidth={2} />
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, styles.center, activeIconStyle]}>
          <Icon size={22} color="#ffffff" strokeWidth={2.4} />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

function CustomTabBar({ state, descriptors, navigation }: any) {
  const insets = useSafeAreaInsets();

  const indicator = useSharedValue(state.index);
  useEffect(() => {
    indicator.value = withSpring(state.index, SPRING);
  }, [state.index]); // eslint-disable-line react-hooks/exhaustive-deps

  const indicatorStyle = useAnimatedStyle(() => {
    // Gentle "jelly" squish while travelling: widen slightly mid-move.
    const speed = Math.abs(indicator.value - state.index);
    return {
      transform: [
        { translateX: PAD + indicator.value * PITCH },
        { scaleX: 1 + Math.min(speed, 1) * 0.06 },
      ],
    };
  });

  return (
    <View
      style={[styles.tabBarContainer, { paddingBottom: Math.max(insets.bottom, Platform.OS === 'ios' ? 24 : 16) }]}
      pointerEvents="box-none"
    >
      <View style={styles.tabBar}>
        <Animated.View style={[styles.activeIndicator, indicatorStyle]} />

        {state.routes.map((route: any, index: number) => {
          const isFocused = state.index === index;
          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!isFocused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
          };
          const onLongPress = () => navigation.emit({ type: 'tabLongPress', target: route.key });
          return (
            <TabButton
              key={route.key}
              routeName={route.name}
              focused={isFocused}
              onPress={onPress}
              onLongPress={onLongPress}
            />
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <CustomTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Dashboard' }} />
      <Tabs.Screen name="deals" options={{ title: 'Deals' }} />
      <Tabs.Screen name="customers" options={{ title: 'Customers' }} />
      <Tabs.Screen name="projects" options={{ title: 'Projects' }} />
      <Tabs.Screen name="more" options={{ title: 'More' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 100,
    paddingHorizontal: PAD,
    paddingVertical: PAD,
    shadowColor: '#000000',
    shadowOpacity: 0.1,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
    gap: GAP,
  },
  activeIndicator: {
    position: 'absolute',
    top: PAD,
    left: 0,
    width: ITEM,
    height: ITEM,
    borderRadius: ITEM / 2,
    backgroundColor: colors.ink,
    shadowColor: colors.ink,
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    // Remove elevation to prevent it from rendering on top of the tab icons on Android
    elevation: 0,
  },
  tabItem: { alignItems: 'center', justifyContent: 'center', zIndex: 1, elevation: 1 },
  iconContainer: { width: ITEM, height: ITEM, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
});
