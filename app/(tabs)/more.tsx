import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  IndianRupee,
  ClipboardList,
  Settings,
  LogOut,
  ChevronRight,
  ShieldCheck,
  FileText,
  BarChart2,
  Users,
  Database,
} from 'lucide-react-native';
import { useAuth } from '../../src/auth/AuthContext';
import { ROLE_LABEL } from '../../src/types';
import { colors, radius, spacing, type, shadow } from '../../src/theme';
import { Card, Avatar } from '../../src/components/ui';
import { initials } from '../../src/lib/format';

export default function MoreScreen() {
  const { user, logout, hasPermission } = useAuth();
  const router = useRouter();

  const items = [
    {
      key: 'finance',
      label: 'Finance',
      sub: 'Invoices, payments & summary',
      icon: <IndianRupee size={20} color={colors.accent.emerald} />,
      tint: colors.accent.emeraldSoft,
      perm: 'view_finance',
      route: '/finance',
    },
    {
      key: 'tasks',
      label: 'Tasks',
      sub: 'Your assigned tasks',
      icon: <ClipboardList size={20} color={colors.accent.violet} />,
      tint: colors.accent.violetSoft,
      perm: 'view_tasks',
      route: '/tasks',
    },
    {
      key: 'reports',
      label: 'Reports',
      sub: 'Sales analytics & breakdowns',
      icon: <FileText size={20} color={colors.accent.sky} />,
      tint: colors.accent.skySoft,
      perm: 'view_reports',
      route: '/reports',
    },
    {
      key: 'items-analytics',
      label: 'Item Analytics',
      sub: 'Production & equipment items',
      icon: <BarChart2 size={20} color={colors.accent.amber} />,
      tint: colors.accent.amberSoft,
      perm: 'view_items_analytics',
      route: '/items-analytics',
    },
    {
      key: 'users',
      label: 'User Management',
      sub: 'Users, roles & permissions',
      icon: <Users size={20} color={colors.accent.rose} />,
      tint: colors.accent.roseSoft,
      perm: 'create_users',
      route: '/users',
    },
    {
      key: 'master-data',
      label: 'Master Data',
      sub: 'Systems, plants, vendors, tags',
      icon: <Database size={20} color={colors.accent.violet} />,
      tint: colors.accent.violetSoft,
      perm: 'system_settings',
      route: '/master-data',
    },
    {
      key: 'settings',
      label: 'Settings',
      sub: 'Profile & security',
      icon: <Settings size={20} color={colors.accent.sky} />,
      tint: colors.accent.skySoft,
      perm: null,
      route: '/settings',
    },
  ].filter((i) => !i.perm || hasPermission(i.perm));

  const confirmLogout = () =>
    Alert.alert('Log out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => logout() },
    ]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.heading}>More</Text>

        {/* Profile */}
        <Card style={styles.profile}>
          <Avatar text={initials(user?.full_name || user?.username)} size={56} />
          <View style={{ flex: 1 }}>
            <Text style={styles.profileName} numberOfLines={1}>
              {user?.full_name || user?.username}
            </Text>
            <Text style={styles.profileEmail} numberOfLines={1}>
              {user?.email}
            </Text>
            <View style={styles.roleBadge}>
              <ShieldCheck size={11} color={colors.muted} />
              <Text style={styles.roleText}>{user ? ROLE_LABEL[user.role] : ''}</Text>
            </View>
          </View>
        </Card>

        {/* Links */}
        <View style={{ gap: spacing.md }}>
          {items.map((item) => (
            <Pressable
              key={item.key}
              onPress={() => router.push(item.route as any)}
              style={({ pressed }) => [styles.linkRow, pressed && { opacity: 0.7 }]}
            >
              <View style={[styles.linkIcon, { backgroundColor: item.tint }]}>{item.icon}</View>
              <View style={{ flex: 1 }}>
                <Text style={styles.linkLabel}>{item.label}</Text>
                <Text style={styles.linkSub}>{item.sub}</Text>
              </View>
              <ChevronRight size={18} color={colors.ghost} />
            </Pressable>
          ))}
        </View>

        {/* Logout */}
        <Pressable
          onPress={confirmLogout}
          style={({ pressed }) => [styles.logout, pressed && { opacity: 0.7 }]}
        >
          <LogOut size={18} color={colors.lose} />
          <Text style={styles.logoutText}>Log Out</Text>
        </Pressable>

        <Text style={styles.footer}>Rototech Dashboard · Developed by TechSentinals LLP</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: 120, gap: spacing.lg },
  heading: { ...type.h1, color: colors.ink, paddingTop: spacing.xs },
  profile: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  profileName: { ...type.h3, color: colors.ink },
  profileEmail: { ...type.small, color: colors.muted, marginTop: 2 },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
    marginTop: 8,
  },
  roleText: { ...type.small, color: colors.muted, fontWeight: '600', fontSize: 11 },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  linkIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkLabel: { ...type.bodyStrong, color: colors.ink, fontSize: 16, fontWeight: '600' },
  linkSub: { ...type.small, color: colors.muted, marginTop: 1 },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 50,
    borderRadius: radius.lg,
    backgroundColor: colors.loseSoft,
    borderWidth: 1,
    borderColor: '#fecdd3',
  },
  logoutText: { color: colors.lose, fontSize: 14, fontWeight: '600' },
  footer: { ...type.small, color: colors.faint, textAlign: 'center', marginTop: spacing.sm },
});
