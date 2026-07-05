import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Pressable, Alert, ActivityIndicator } from 'react-native';
import { Download, TrendingUp } from 'lucide-react-native';
import { dealService } from '../src/api/services';
import { useAuth } from '../src/auth/AuthContext';
import type { Deal, DealStats } from '../src/types';
import { colors, spacing, shadow } from '../src/theme';
import { DetailHeader } from '../src/components/DetailHeader';
import { Card, Loading, StatTrend } from '../src/components/ui';
import { DonutChart, Legend, BarList } from '../src/components/charts';
import { formatINR } from '../src/lib/format';
import { toCSV, shareCSV } from '../src/lib/files';

const SAMPLE = 500;

function aggregate(deals: Deal[], keyFn: (d: Deal) => string | undefined) {
  const counts = new Map<string, number>();
  const won = new Map<string, number>();
  for (const d of deals) {
    const k = keyFn(d);
    if (!k) continue;
    counts.set(k, (counts.get(k) || 0) + 1);
    if (d.status === 'win') won.set(k, (won.get(k) || 0) + Number(d.value || 0));
  }
  return { counts, won };
}

export default function ReportsScreen() {
  const { hasPermission } = useAuth();
  const [stats, setStats] = useState<DealStats | null>(null);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);

  const load = async () => {
    try {
      const [s, page] = await Promise.all([
        dealService.stats().catch(() => null),
        dealService.list({ limit: SAMPLE }).catch(() => ({ items: [] as Deal[], total: 0 })),
      ]);
      if (s) setStats(s);
      setDeals(page.items || []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const pipeline = stats
    ? [
        { label: 'Won', value: stats.win_count, color: colors.win },
        { label: 'Pending', value: stats.pending_count, color: colors.pending },
        { label: 'Lost', value: Math.max(0, stats.total - stats.win_count - stats.pending_count), color: colors.lose },
      ]
    : [];

  const bySalesperson = aggregate(deals, (d) => d.assigned_user?.full_name);
  const byType = aggregate(deals, (d) => d.customer?.customer_type || undefined);
  const bySystem = aggregate(deals, (d) => d.system?.name || d.plant?.system?.name);

  const topByCount = (m: Map<string, number>, n = 6) =>
    [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([label, value]) => ({ label, value }));

  const exportReport = async () => {
    setExporting(true);
    try {
      const dims: { dimension: string; map: Map<string, number> }[] = [
        { dimension: 'Salesperson', map: bySalesperson.counts },
        { dimension: 'Customer Type', map: byType.counts },
        { dimension: 'System', map: bySystem.counts },
      ];
      const rows: Record<string, unknown>[] = [];
      for (const { dimension, map } of dims) {
        for (const [key, count] of map.entries()) rows.push({ dimension, value: key, deals: count });
      }
      if (rows.length === 0) {
        Alert.alert('Nothing to export', 'No report data available.');
        return;
      }
      await shareCSV(`report-${new Date().toISOString().slice(0, 10)}.csv`, toCSV(rows));
    } catch (e: any) {
      Alert.alert('Export failed', e?.message || 'Could not export report');
    } finally {
      setExporting(false);
    }
  };

  return (
    <View style={styles.safe}>
      <DetailHeader
        title="Reports"
        subtitle="Sales analytics"
        right={
          hasPermission('export_data') ? (
            <Pressable onPress={exportReport} disabled={exporting || loading} style={styles.exportBtn} hitSlop={6}>
              {exporting ? <ActivityIndicator size="small" color={colors.inkSoft} /> : <Download size={20} color={colors.ink} />}
            </Pressable>
          ) : undefined
        }
      />
      {loading ? (
        <Loading label="Crunching numbers…" />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.ink} />
          }
        >
          {/* Headline */}
          <View style={{ marginBottom: 24, marginTop: 12 }}>
            <Text style={{ fontSize: 15, color: colors.muted, fontWeight: '500', marginBottom: 4 }}>Total Won Value</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text style={{ fontSize: 42, fontWeight: '700', color: colors.ink, letterSpacing: -1 }}>
                {formatINR(stats?.win_value)}
              </Text>
              {typeof stats?.month_trend === 'number' && (
                <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.winSoft, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}>
                  <TrendingUp size={14} color={colors.win} strokeWidth={3} />
                  <Text style={{ color: colors.win, fontSize: 13, fontWeight: '700', marginLeft: 4 }}>
                    {stats.month_trend > 0 ? '+' : ''}{stats.month_trend}%
                  </Text>
                </View>
              )}
            </View>
          </View>

          <View style={styles.secondaryStatsRow}>
            <SecondaryStat label="Total" value={String(stats?.total ?? 0)} />
            <SecondaryStat label="Won" value={String(stats?.win_count ?? 0)} />
            <SecondaryStat label="Pending" value={String(stats?.pending_count ?? 0)} />
            <SecondaryStat label="Win %" value={`${Math.round(stats?.win_ratio ?? 0)}`} />
          </View>

          {/* Pipeline */}
          <Card style={styles.customCard}>
            <Text style={styles.cardTitle}>Pipeline Breakdown</Text>
            <View style={styles.donutRow}>
              <DonutChart segments={pipeline} centerLabel={String(stats?.total ?? 0)} centerSub="Deals" />
              <View style={{ flex: 1, justifyContent: 'center' }}>
                <Legend segments={pipeline} />
              </View>
            </View>
          </Card>

          {/* Weekly momentum */}
          {stats ? (
            <Card style={styles.customCard}>
              <Text style={styles.cardTitle}>Momentum</Text>
              <View style={styles.momentumRow}>
                <Momentum label="This Week" value={stats.this_week_count} />
                <Momentum label="Last Week" value={stats.last_week_count} />
                <View style={{ justifyContent: 'center' }}>
                  <StatTrend value={stats.week_trend} />
                </View>
              </View>
            </Card>
          ) : null}

          <Text style={styles.sectionNote}>Breakdowns across {deals.length} recent deals</Text>

          <Card style={styles.customCard}>
            <Text style={styles.cardTitle}>Top Salespersons</Text>
            <View style={{ marginTop: spacing.md }}>
              <BarList data={topByCount(bySalesperson.counts)} />
            </View>
          </Card>

          <Card style={styles.customCard}>
            <Text style={styles.cardTitle}>By Customer Type</Text>
            <View style={{ marginTop: spacing.md }}>
              <BarList data={topByCount(byType.counts)} />
            </View>
          </Card>

          <Card style={styles.customCard}>
            <Text style={styles.cardTitle}>By System</Text>
            <View style={{ marginTop: spacing.md }}>
              <BarList data={topByCount(bySystem.counts)} />
            </View>
          </Card>
        </ScrollView>
      )}
    </View>
  );
}

const SecondaryStat: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View style={styles.secondaryStat}>
    <Text style={styles.secondaryStatValue} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
    <Text style={styles.secondaryStatLabel} numberOfLines={1}>
      {label}
    </Text>
  </View>
);

const Momentum: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <View style={styles.momentum}>
    <Text style={styles.momentumValue}>{value}</Text>
    <Text style={styles.momentumLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: 140, gap: spacing.lg },
  
  heroCard: {
    backgroundColor: '#18181b', // Crisp dark color
    borderRadius: 24,
    padding: 24,
    shadowColor: '#18181b',
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
    marginTop: spacing.sm,
  },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heroTrend: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 100, gap: 4 },
  heroTrendText: { color: '#ffffff', fontSize: 13, fontWeight: '600' },
  heroLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 14, fontWeight: '500', marginBottom: 4 },
  heroValue: { color: '#ffffff', fontSize: 36, fontWeight: '700', letterSpacing: -1 },

  secondaryStatsRow: { flexDirection: 'row', gap: spacing.sm },
  secondaryStat: { flex: 1, backgroundColor: '#ffffff', borderRadius: 20, padding: 16, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  secondaryStatValue: { fontSize: 20, fontWeight: '700', color: colors.ink, marginBottom: 2, letterSpacing: -0.5 },
  secondaryStatLabel: { fontSize: 11, fontWeight: '500', color: colors.muted },

  customCard: { backgroundColor: '#ffffff', borderRadius: 24, padding: 20, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 15, shadowOffset: { width: 0, height: 5 }, elevation: 2 },
  cardTitle: { fontSize: 17, fontWeight: '600', color: colors.ink },
  
  donutRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, marginTop: 16 },
  momentumRow: { flexDirection: 'row', gap: spacing.xl, marginTop: 16 },
  momentum: { alignItems: 'center', gap: 4 },
  momentumValue: { fontSize: 32, fontWeight: '700', color: colors.ink, letterSpacing: -1 },
  momentumLabel: { fontSize: 12, fontWeight: '500', color: colors.muted },
  sectionNote: { fontSize: 14, fontWeight: '500', color: colors.faint, textAlign: 'center', marginTop: spacing.md, marginBottom: spacing.xs },
  
  exportBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
});
