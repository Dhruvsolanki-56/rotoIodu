import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Package } from 'lucide-react-native';
import { analyticsService } from '../src/api/services';
import { colors, radius, spacing, type, shadow, chartPalette } from '../src/theme';
import { DetailHeader } from '../src/components/DetailHeader';
import { Card, Loading, EmptyState } from '../src/components/ui';
import { DonutChart, Legend, BarList } from '../src/components/charts';
import { formatINR } from '../src/lib/format';

interface ItemAnalytics {
  total_items: number;
  total_quantity: number;
  by_status: { status: string; count: number }[];
  by_category: { category: string; item_type: string; count: number; total_quantity: number; total_value: number }[];
}

export default function ItemAnalyticsScreen() {
  const [data, setData] = useState<ItemAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      setData(await analyticsService.items());
    } catch {
      setData(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const statusSegments =
    data?.by_status.map((s, i) => ({
      label: s.status.replace(/_/g, ' '),
      value: s.count,
      color: chartPalette[i % chartPalette.length],
    })) || [];

  const topCategories =
    data?.by_category.slice(0, 8).map((c) => ({ label: c.category, value: c.total_quantity })) || [];

  const totalValue = data?.by_category.reduce((s, c) => s + (c.total_value || 0), 0) || 0;

  return (
    <View style={styles.safe}>
      <DetailHeader title="Item Analytics" subtitle="Production & equipment" />
      {loading ? (
        <Loading label="Loading analytics…" />
      ) : !data || data.total_items === 0 ? (
        <EmptyState icon={<Package size={26} color={colors.faint} />} title="No items yet" subtitle="Production and equipment items will appear here." />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.ink} />
          }
        >
          <View style={styles.statRow}>
            <StatBox label="Total Items" value={String(data.total_items)} />
            <StatBox label="Total Qty" value={String(data.total_quantity)} />
            <StatBox label="Value" value={formatINR(totalValue)} />
          </View>

          {statusSegments.length > 0 && (
            <Card>
              <Text style={styles.cardTitle}>By Status</Text>
              <View style={styles.donutRow}>
                <DonutChart segments={statusSegments} centerLabel={String(data.total_items)} centerSub="Items" />
                <View style={{ flex: 1, justifyContent: 'center' }}>
                  <Legend segments={statusSegments} />
                </View>
              </View>
            </Card>
          )}

          {topCategories.length > 0 && (
            <Card>
              <Text style={styles.cardTitle}>Top Categories (by quantity)</Text>
              <BarList data={topCategories} />
            </Card>
          )}

          <Card>
            <Text style={styles.cardTitle}>Category Detail</Text>
            {data.by_category.slice(0, 20).map((c, i) => (
              <View key={i} style={styles.catRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.catName} numberOfLines={1}>{c.category}</Text>
                  <Text style={styles.catType}>{c.item_type}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.catQty}>{c.total_quantity} qty</Text>
                  {c.total_value > 0 ? <Text style={styles.catValue}>{formatINR(c.total_value)}</Text> : null}
                </View>
              </View>
            ))}
          </Card>
        </ScrollView>
      )}
    </View>
  );
}

const StatBox: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View style={styles.statBox}>
    <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing['3xl'], gap: spacing.md },
  statRow: { flexDirection: 'row', gap: spacing.sm },
  statBox: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    paddingVertical: spacing.md,
    alignItems: 'center',
    gap: 3,
    ...shadow.card,
  },
  statValue: { ...type.h3, color: colors.ink },
  statLabel: { ...type.label, color: colors.faint, fontSize: 9 },
  cardTitle: { ...type.h3, color: colors.ink, marginBottom: spacing.lg },
  donutRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  catName: { ...type.bodyStrong, color: colors.ink },
  catType: { ...type.small, color: colors.faint, fontSize: 11, textTransform: 'capitalize' },
  catQty: { ...type.bodyStrong, color: colors.ink, fontSize: 13 },
  catValue: { ...type.small, color: colors.muted, fontSize: 11 },
});
