import React, { useCallback, useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Briefcase, ChevronRight, SlidersHorizontal, Download } from 'lucide-react-native';
import { dealService } from '../../src/api/services';
import { useAuth } from '../../src/auth/AuthContext';
import type { Deal } from '../../src/types';
import { colors, radius, spacing, type, shadow } from '../../src/theme';
import { ScreenHeader, EmptyState, Loading, AddButton } from '../../src/components/ui';
import { SearchBar, FilterChips } from '../../src/components/SearchBar';
import { FilterSheet, FilterSection, Selections } from '../../src/components/FilterSheet';
import { PressableScale, listEntering, Animated } from '../../src/components/motion';
import { formatINR, formatDateShort, dealStatusStyle, locationLabel } from '../../src/lib/format';
import { toCSV, shareCSV } from '../../src/lib/files';

const STATUS_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'win', label: 'Won' },
  { key: 'lose', label: 'Lost' },
];

const PAGE = 20;

export default function DealsScreen() {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [deals, setDeals] = useState<Deal[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filterOpts, setFilterOpts] = useState<FilterSection[]>([]);
  const [filters, setFilters] = useState<Selections>({});
  const skipRef = useRef(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Load filter dimension options once
  useEffect(() => {
    dealService
      .filterOptions()
      .then((o) =>
        setFilterOpts([
          { key: 'customerType', label: 'Customer Type', options: o.customer_types || [] },
          { key: 'salespersonName', label: 'Salesperson', options: o.salespersons || [] },
          { key: 'plantName', label: 'Plant', options: o.plants || [] },
          { key: 'locationName', label: 'Location', options: o.locations || [] },
        ]),
      )
      .catch(() => {});
  }, []);

  const [exporting, setExporting] = useState(false);
  const activeFilterCount = Object.values(filters).reduce((s, a) => s + a.length, 0);

  const exportDeals = async () => {
    setExporting(true);
    try {
      const res = await dealService.list({
        skip: 0,
        limit: 2000,
        search: search || undefined,
        status: status === 'all' ? undefined : status,
        customerType: filters.customerType,
        salespersonName: filters.salespersonName,
        plantName: filters.plantName,
        locationName: filters.locationName,
      });
      const rows = (res.items || []).map((d) => ({
        offer_no: d.offer_no,
        date: d.deal_date || '',
        customer: d.customer?.name || '',
        customer_type: d.customer?.customer_type || '',
        salesperson: d.assigned_user?.full_name || '',
        plant: d.plant?.name || '',
        system: d.system?.name || d.plant?.system?.name || '',
        location: locationLabel(d.location) || locationLabel(d.customer?.location) || '',
        capacity: d.capacity || '',
        value: d.value ?? 0,
        status: d.status,
      }));
      if (rows.length === 0) {
        Alert.alert('Nothing to export', 'No deals match the current filters.');
        return;
      }
      await shareCSV(`deals-${new Date().toISOString().slice(0, 10)}.csv`, toCSV(rows));
    } catch (e: any) {
      Alert.alert('Export failed', e?.message || 'Could not export deals');
    } finally {
      setExporting(false);
    }
  };

  const fetchPage = useCallback(
    async (reset: boolean) => {
      const skip = reset ? 0 : skipRef.current;
      const res = await dealService.list({
        skip,
        limit: PAGE,
        search: search || undefined,
        status: status === 'all' ? undefined : status,
        customerType: filters.customerType,
        salespersonName: filters.salespersonName,
        plantName: filters.plantName,
        locationName: filters.locationName,
      });
      const items = res.items || [];
      setTotal(res.total || 0);
      skipRef.current = skip + items.length;
      setDeals((prev) => (reset ? items : [...prev, ...items]));
    },
    [search, status, filters],
  );

  // Initial + filter/search changes (debounced)
  useEffect(() => {
    setLoading(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        await fetchPage(true);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => debounceRef.current && clearTimeout(debounceRef.current);
  }, [fetchPage]);

  const onEndReached = async () => {
    if (loadingMore || loading || deals.length >= total) return;
    setLoadingMore(true);
    try {
      await fetchPage(false);
    } finally {
      setLoadingMore(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchPage(true);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Deals"
        subtitle={`${total} total`}
        right={
          <View style={styles.headerActions}>
            {hasPermission('export_data') ? (
              <Pressable onPress={exportDeals} disabled={exporting} style={styles.filterBtn} hitSlop={6}>
                {exporting ? <ActivityIndicator size="small" color={colors.inkSoft} /> : <Download size={18} color={colors.inkSoft} />}
              </Pressable>
            ) : null}
            <Pressable onPress={() => setShowFilters(true)} style={styles.filterBtn} hitSlop={6}>
              <SlidersHorizontal size={18} color={colors.inkSoft} />
              {activeFilterCount > 0 ? (
                <View style={styles.filterDot}>
                  <Text style={styles.filterDotText}>{activeFilterCount}</Text>
                </View>
              ) : null}
            </Pressable>
            {hasPermission('manage_deals') ? <AddButton onPress={() => router.push('/deal/form')} /> : null}
          </View>
        }
      />
      <View style={styles.controls}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search deals, customers…" />
        <FilterChips options={STATUS_FILTERS} active={status} onSelect={setStatus} />
      </View>

      <FilterSheet
        visible={showFilters}
        sections={filterOpts}
        initial={filters}
        onClose={() => setShowFilters(false)}
        onApply={(sel) => {
          setFilters(sel);
          setShowFilters(false);
        }}
      />

      {loading ? (
        <Loading label="Loading deals…" />
      ) : (
        <FlatList
          data={deals}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={onRefresh}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            <EmptyState
              icon={<Briefcase size={26} color={colors.faint} />}
              title="No deals found"
              subtitle="Try a different search or filter."
            />
          }
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator color={colors.faint} style={{ marginVertical: spacing.lg }} />
            ) : null
          }
          renderItem={({ item, index }) => (
            <DealRow deal={item} index={index} onPress={() => router.push(`/deal/${item.id}`)} />
          )}
        />
      )}
    </SafeAreaView>
  );
}

const DealRow: React.FC<{ deal: Deal; index: number; onPress: () => void }> = ({ deal, index, onPress }) => {
  const st = dealStatusStyle(deal.status);
  return (
    <Animated.View entering={listEntering(index)}>
      <PressableScale onPress={onPress} style={styles.row}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.customer} numberOfLines={1}>
            {deal.customer?.name || 'Unknown customer'}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            #{deal.offer_no} · {deal.plant?.name || deal.system?.name || '—'}
          </Text>
          <Text style={styles.date}>{formatDateShort(deal.deal_date)}</Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 6 }}>
          <View style={[styles.status, { backgroundColor: st.bg }]}>
            <Text style={[styles.statusText, { color: st.fg }]}>{st.label}</Text>
          </View>
          <Text style={styles.value}>{formatINR(deal.value)}</Text>
        </View>
      </PressableScale>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  filterBtn: {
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
  filterDot: {
    position: 'absolute',
    top: 0,
    right: 0,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: 10,
    backgroundColor: '#f43f5e',
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterDotText: { color: '#ffffff', fontSize: 10, fontWeight: '600' },
  controls: { paddingHorizontal: spacing.lg, gap: spacing.md, paddingBottom: spacing.md },
  list: { paddingHorizontal: spacing.lg, paddingBottom: 140, gap: spacing.sm },
  row: {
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
  customer: { fontSize: 16, fontWeight: '600', color: colors.ink, letterSpacing: -0.5 },
  value: { fontSize: 16, fontWeight: '600', color: colors.ink, letterSpacing: -0.5 },
  meta: { fontSize: 14, color: colors.muted, fontWeight: '500' },
  status: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 10, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' },
  date: { fontSize: 12, color: colors.faint, fontWeight: '500', marginTop: 2 },
});
