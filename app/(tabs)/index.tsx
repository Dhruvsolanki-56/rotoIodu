import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  Briefcase,
  Clock,
  Target,
  ChevronRight,
  Bell,
  ClipboardList,
  IndianRupee,
  Users as UsersIcon,
  MapPin,
  TrendingUp,
  CircleCheck,
} from 'lucide-react-native';
import { useAuth } from '../../src/auth/AuthContext';
import { dealService, taskService, financeService } from '../../src/api/services';
import type { Deal, DealStats, FinanceSummary, Task } from '../../src/types';
import { colors, spacing } from '../../src/theme';
import { Card, Avatar, Loading } from '../../src/components/ui';
import { DonutChart, Legend, BarList } from '../../src/components/charts';
import { formatINR, initials, dealStatusStyle, locationLabel } from '../../src/lib/format';
import { useNotifications } from '../../src/hooks/useNotifications';
import { NotificationSheet } from '../../src/components/NotificationSheet';

function asArray<T>(res: T[] | { items: T[] }): T[] {
  return Array.isArray(res) ? res : (res as any).items || [];
}
function topCounts(deals: Deal[], keyFn: (d: Deal) => string | undefined, n = 5) {
  const m = new Map<string, number>();
  for (const d of deals) {
    const k = keyFn(d);
    if (k) m.set(k, (m.get(k) || 0) + 1);
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([label, value]) => ({ label, value }));
}

export default function DashboardScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const { hasPermission } = useAuth();
  const [stats, setStats] = useState<DealStats | null>(null);
  const [recent, setRecent] = useState<Deal[]>([]);
  const [sample, setSample] = useState<Deal[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [finance, setFinance] = useState<FinanceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notif = useNotifications();

  const canFinance = hasPermission('view_finance');
  const canTasks = hasPermission('view_tasks');

  const load = useCallback(async () => {
    try {
      const [s, deals, big, tk, fin] = await Promise.all([
        dealService.stats().catch(() => null),
        dealService.list({ limit: 6 }).catch(() => ({ items: [] as Deal[], total: 0 })),
        dealService.list({ limit: 400 }).catch(() => ({ items: [] as Deal[], total: 0 })),
        canTasks ? taskService.list({ status: 'pending' }).catch(() => []) : Promise.resolve([]),
        canFinance ? financeService.summary().catch(() => null) : Promise.resolve(null),
      ]);
      if (s) setStats(s);
      setRecent(deals.items || []);
      setSample(big.items || []);
      setTasks(asArray(tk as any));
      setFinance(fin as FinanceSummary | null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [canFinance, canTasks]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  const pipelineSegments = stats
    ? [
        { label: 'Won', value: stats.win_count, color: colors.win },
        { label: 'Pending', value: stats.pending_count, color: colors.pending },
        {
          label: 'Lost',
          value: Math.max(0, stats.total - stats.win_count - stats.pending_count),
          color: colors.lose,
        },
      ]
    : [];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={colors.ink}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>{greeting},</Text>
            <Text style={styles.name}>{user?.full_name || user?.username || 'User'}</Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => setNotifOpen(true)}
              style={({ pressed }) => [styles.bell, pressed && { opacity: 0.6 }]}
              hitSlop={8}
            >
              <Bell size={21} color={colors.inkSoft} strokeWidth={1.9} />
              {notif.unreadCount > 0 && (
                <View style={styles.bellBadge}>
                  <Text style={styles.bellBadgeText}>
                    {notif.unreadCount > 99 ? '99+' : notif.unreadCount}
                  </Text>
                </View>
              )}
            </Pressable>
            <Pressable onPress={() => router.push('/settings')} hitSlop={8}>
              <Avatar text={initials(user?.full_name || user?.username)} size={42} />
            </Pressable>
          </View>
        </View>

        {loading && !stats ? (
          <View style={{ marginTop: 40 }}>
            <Loading label="Loading your dashboard…" />
          </View>
        ) : (
          <>
            {/* Hero — the one focal metric */}
            <View style={styles.hero}>
              <Text style={styles.heroLabel}>Total won value</Text>
              <View style={styles.heroRow}>
                <Text style={styles.heroValue}>{formatINR(stats?.win_value || 0)}</Text>
                {typeof stats?.month_trend === 'number' && (
                  <View style={styles.trendChip}>
                    <TrendingUp size={13} color={colors.win} strokeWidth={2} />
                    <Text style={styles.trendChipText}>
                      {stats.month_trend > 0 ? '+' : ''}{stats.month_trend}%
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {/* Secondary Stats Row */}
            <View style={styles.secondaryStatsRow}>
              <SecondaryStat label="Deals" value={stats?.total ?? 0} icon={<Briefcase size={15} color={colors.muted} strokeWidth={2} />} />
              <SecondaryStat label="Pending" value={stats?.pending_count ?? 0} icon={<Clock size={15} color={colors.muted} strokeWidth={2} />} />
              <SecondaryStat label="Win ratio" value={`${Math.round(stats?.win_ratio ?? 0)}%`} icon={<Target size={15} color={colors.muted} strokeWidth={2} />} />
            </View>

            {/* Pipeline donut */}
            <View style={styles.customCard}>
              <Text style={styles.cardTitle}>Pipeline breakdown</Text>
              <View style={styles.donutRow}>
                <DonutChart
                  segments={pipelineSegments}
                  centerLabel={String(stats?.total ?? 0)}
                  centerSub="Deals"
                />
                <View style={{ flex: 1, justifyContent: 'center' }}>
                  <Legend segments={pipelineSegments} />
                </View>
              </View>
            </View>

            {/* Finance Overview */}
            {canFinance && finance && (
              <Pressable onPress={() => router.push('/finance')} style={({ pressed }) => pressed && { opacity: 0.8 }}>
                <View style={styles.customCard}>
                  <View style={styles.widgetHead}>
                    <View style={styles.widgetTitleWrap}>
                      <IndianRupee size={17} color={colors.muted} strokeWidth={2} />
                      <Text style={styles.cardTitle}>Finance overview</Text>
                    </View>
                    <ChevronRight size={18} color={colors.faint} />
                  </View>
                  <View style={styles.financeRow}>
                    <FinanceStat label="Invoiced" value={formatINR(finance.total_invoiced)} tone={colors.ink} />
                    <FinanceStat label="Paid" value={formatINR(finance.total_paid)} tone={colors.win} />
                    <FinanceStat label="Outstanding" value={formatINR(finance.total_outstanding)} tone={colors.pending} />
                    <FinanceStat label="Overdue" value={formatINR(finance.overdue_amount)} tone={colors.lose} />
                  </View>
                </View>
              </Pressable>
            )}

            {/* My Tasks */}
            {canTasks && (
              <Pressable onPress={() => router.push('/tasks')} style={({ pressed }) => pressed && { opacity: 0.8 }}>
                <View style={styles.customCard}>
                  <View style={styles.widgetHead}>
                    <View style={styles.widgetTitleWrap}>
                      <ClipboardList size={17} color={colors.muted} strokeWidth={2} />
                      <Text style={styles.cardTitle}>My tasks</Text>
                      {tasks.length > 0 && (
                        <View style={styles.taskBadge}>
                          <Text style={styles.taskBadgeText}>{tasks.length}</Text>
                        </View>
                      )}
                    </View>
                    <ChevronRight size={18} color={colors.faint} />
                  </View>
                  {tasks.length === 0 ? (
                    <View style={styles.emptyWrap}>
                      <Text style={styles.emptyText}>No pending tasks. You're all caught up.</Text>
                    </View>
                  ) : (
                    <View style={{ marginTop: spacing.md, gap: 2 }}>
                      {tasks.slice(0, 4).map((t) => (
                        <View key={t.id} style={styles.taskRow}>
                          <CircleCheck size={15} color={colors.pending} strokeWidth={2} />
                          <Text style={styles.taskTitle} numberOfLines={1}>{t.title}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              </Pressable>
            )}

            {/* Team Performance */}
            {topCounts(sample, (d) => d.assigned_user?.full_name).length > 0 && (
              <View style={styles.customCard}>
                <View style={styles.widgetTitleWrap}>
                  <UsersIcon size={17} color={colors.muted} strokeWidth={2} />
                  <Text style={styles.cardTitle}>Team performance</Text>
                </View>
                <View style={{ marginTop: spacing.lg }}>
                  <BarList data={topCounts(sample, (d) => d.assigned_user?.full_name)} />
                </View>
              </View>
            )}

            {/* Top Locations */}
            {topCounts(sample, (d) => locationLabel(d.location) || locationLabel(d.customer?.location) || undefined).length > 0 && (
              <View style={styles.customCard}>
                <View style={styles.widgetTitleWrap}>
                  <MapPin size={17} color={colors.muted} strokeWidth={2} />
                  <Text style={styles.cardTitle}>Top locations</Text>
                </View>
                <View style={{ marginTop: spacing.lg }}>
                  <BarList
                    data={topCounts(sample, (d) => locationLabel(d.location) || locationLabel(d.customer?.location) || undefined)}
                  />
                </View>
              </View>
            )}

            {/* Recent deals */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent deals</Text>
              <Pressable onPress={() => router.push('/(tabs)/deals')} hitSlop={8}>
                <Text style={styles.seeAll}>See all</Text>
              </Pressable>
            </View>

            <View style={{ gap: spacing.sm }}>
              {recent.length === 0 ? (
                <View style={styles.customCard}>
                  <View style={styles.emptyWrap}>
                    <Text style={styles.emptyText}>No deals yet.</Text>
                  </View>
                </View>
              ) : (
                recent.map((d) => {
                  const st = dealStatusStyle(d.status);
                  return (
                    <Pressable key={d.id} onPress={() => router.push(`/deal/${d.id}`)} style={({ pressed }) => [styles.dealCard, pressed && { transform: [{ scale: 0.98 }] }]}>
                      <View style={{ flex: 1, gap: 4 }}>
                        <Text style={styles.dealCustomer} numberOfLines={1}>
                          {d.customer?.name || 'Unknown customer'}
                        </Text>
                        <Text style={styles.dealMeta} numberOfLines={1}>
                          #{d.offer_no} · {d.plant?.name || d.system?.name || '—'}
                        </Text>
                        <View style={{ alignSelf: 'flex-start', marginTop: 4 }}>
                          <View style={[styles.statusBadge, { backgroundColor: st.bg }]}>
                            <Text style={[styles.statusBadgeText, { color: st.fg }]}>{st.label}</Text>
                          </View>
                        </View>
                      </View>
                      <View style={{ alignItems: 'flex-end', justifyContent: 'center' }}>
                        <Text style={styles.dealValue}>{formatINR(d.value)}</Text>
                        <ChevronRight size={16} color={colors.muted} style={{ marginTop: 8, opacity: 0.5 }} />
                      </View>
                    </Pressable>
                  );
                })
              )}
            </View>
          </>
        )}
      </ScrollView>

      <NotificationSheet
        visible={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={notif.notifications}
        unreadCount={notif.unreadCount}
        isLoading={notif.isLoading}
        onMarkRead={notif.markRead}
        onMarkAllRead={notif.markAllRead}
        onDelete={notif.deleteNotification}
        onClearRead={notif.clearRead}
        onRefresh={notif.refresh}
      />
    </SafeAreaView>
  );
}

const FinanceStat: React.FC<{ label: string; value: string; tone: string }> = ({ label, value, tone }) => (
  <View style={styles.financeStat}>
    <Text style={[styles.financeValue, { color: tone }]} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
    <Text style={styles.financeLabel}>{label}</Text>
  </View>
);

const SecondaryStat: React.FC<{ label: string; value: string | number; icon: React.ReactNode }> = ({ label, value, icon }) => (
  <View style={styles.secondaryStat}>
    <Text style={styles.secondaryStatValue} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
    <View style={styles.secondaryStatLabelRow}>
      {icon}
      <Text style={styles.secondaryStatLabel} numberOfLines={1}>
        {label}
      </Text>
    </View>
  </View>
);

// ── One consistent design system for the whole screen ────────────────────────
const CARD = {
  backgroundColor: colors.surface,
  borderRadius: 18,
  padding: 18,
  borderWidth: 1,
  borderColor: colors.borderSoft,
  shadowColor: '#1c1917',
  shadowOpacity: 0.04,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 3 },
  elevation: 2,
} as const;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: 120, gap: spacing.md },

  // Header
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xs },
  greeting: { fontSize: 13, fontWeight: '400', color: colors.muted, marginBottom: 2 },
  name: { fontSize: 22, fontWeight: '600', color: colors.ink, letterSpacing: -0.3 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  bell: { position: 'relative' },
  bellBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.lose,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: colors.bg,
  },
  bellBadgeText: { fontSize: 9, fontWeight: '600', color: '#ffffff' },

  // Hero — the single bold focal point
  hero: { paddingHorizontal: 4, paddingTop: 4, paddingBottom: 2 },
  heroLabel: { fontSize: 13, fontWeight: '400', color: colors.muted, marginBottom: 6 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroValue: { fontSize: 38, fontWeight: '700', color: colors.ink, letterSpacing: -0.8 },
  trendChip: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.winSoft, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  trendChipText: { color: colors.win, fontSize: 12, fontWeight: '600' },

  // Secondary stats
  secondaryStatsRow: { flexDirection: 'row', gap: spacing.sm },
  secondaryStat: { ...CARD, flex: 1, padding: 14 },
  secondaryStatValue: { fontSize: 20, fontWeight: '600', color: colors.ink, letterSpacing: -0.4, marginBottom: 5 },
  secondaryStatLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  secondaryStatLabel: { fontSize: 12, fontWeight: '400', color: colors.muted },

  // Cards + widget titles
  customCard: CARD,
  cardTitle: { fontSize: 15, fontWeight: '600', color: colors.ink },
  widgetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  widgetTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },

  // Finance stats
  financeRow: { flexDirection: 'row', gap: spacing.sm, marginTop: 16 },
  financeStat: { flex: 1, gap: 4 },
  financeValue: { fontSize: 14, fontWeight: '600', letterSpacing: -0.3 },
  financeLabel: { fontSize: 11, fontWeight: '400', color: colors.muted },

  // Tasks
  taskBadge: { backgroundColor: colors.surfaceAlt, minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  taskBadgeText: { color: colors.muted, fontWeight: '600', fontSize: 11 },
  taskRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7 },
  taskTitle: { fontSize: 14, fontWeight: '400', color: colors.inkSoft, flex: 1 },

  donutRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, marginTop: 16 },

  // Section header
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.xs, marginBottom: 2, paddingHorizontal: 2 },
  sectionTitle: { fontSize: 15, fontWeight: '600', color: colors.ink },
  seeAll: { fontSize: 13, color: colors.muted, fontWeight: '500' },

  // Deal cards
  dealCard: { ...CARD, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  dealCustomer: { fontSize: 15, fontWeight: '600', color: colors.ink },
  dealMeta: { fontSize: 13, color: colors.muted, fontWeight: '400' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 100 },
  statusBadgeText: { fontSize: 10, fontWeight: '600', letterSpacing: 0.3 },
  dealValue: { fontSize: 15, fontWeight: '600', color: colors.ink, letterSpacing: -0.3 },

  emptyWrap: { paddingVertical: 20, alignItems: 'center' },
  emptyText: { fontSize: 13, color: colors.muted, textAlign: 'center', fontWeight: '400' },
});
