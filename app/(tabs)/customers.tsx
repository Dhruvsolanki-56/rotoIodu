import React, { useCallback, useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Users, ChevronRight, MapPin } from 'lucide-react-native';
import { customerService } from '../../src/api/services';
import { useAuth } from '../../src/auth/AuthContext';
import type { Customer } from '../../src/types';
import { colors, radius, spacing, type, shadow } from '../../src/theme';
import { ScreenHeader, EmptyState, Loading, Avatar, AddButton } from '../../src/components/ui';
import { SearchBar } from '../../src/components/SearchBar';
import { PressableScale, listEntering, Animated } from '../../src/components/motion';
import { formatINR, initials } from '../../src/lib/format';

const PAGE = 20;

export default function CustomersScreen() {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<Customer[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const skipRef = useRef(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const fetchPage = useCallback(
    async (reset: boolean) => {
      const skip = reset ? 0 : skipRef.current;
      const res = await customerService.list({ skip, limit: PAGE, search: search || undefined });
      const list = res.items || [];
      setTotal(res.total || 0);
      skipRef.current = skip + list.length;
      setItems((prev) => (reset ? list : [...prev, ...list]));
    },
    [search],
  );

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
    if (loadingMore || loading || items.length >= total) return;
    setLoadingMore(true);
    try {
      await fetchPage(false);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Customers"
        subtitle={`${total} total`}
        right={hasPermission('manage_customers') ? <AddButton onPress={() => router.push('/customer/form')} /> : undefined}
      />
      <View style={styles.controls}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search customers…" />
      </View>

      {loading ? (
        <Loading label="Loading customers…" />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            try {
              await fetchPage(true);
            } finally {
              setRefreshing(false);
            }
          }}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            <EmptyState
              icon={<Users size={26} color={colors.faint} />}
              title="No customers found"
              subtitle="Try a different search."
            />
          }
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator color={colors.faint} style={{ marginVertical: spacing.lg }} />
            ) : null
          }
          renderItem={({ item, index }) => (
            <Animated.View entering={listEntering(index)}>
            <PressableScale
              onPress={() => router.push(`/customer/${item.id}`)}
              style={styles.row}
            >
              <Avatar text={initials(item.name)} />
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.name} numberOfLines={1}>
                  {item.name}
                </Text>
                <View style={styles.metaRow}>
                  {item.customer_type ? (
                    <View style={styles.typeBadge}>
                      <Text style={styles.typeText} numberOfLines={1}>
                        {item.customer_type}
                      </Text>
                    </View>
                  ) : null}
                  {item.locations && item.locations.length > 0 ? (
                    <View style={styles.locRow}>
                      <MapPin size={11} color={colors.faint} />
                      <Text style={styles.locText} numberOfLines={1}>
                        {item.locations[0]}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 2 }}>
                {typeof item.total_won_value === 'number' && item.total_won_value > 0 ? (
                  <Text style={styles.wonValue}>{formatINR(item.total_won_value)}</Text>
                ) : null}
                {typeof item.deals_count === 'number' ? (
                  <Text style={styles.dealsCount}>{item.deals_count} deals</Text>
                ) : null}
              </View>
              <ChevronRight size={18} color={colors.ghost} />
            </PressableScale>
            </Animated.View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  controls: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing['3xl'], gap: spacing.sm },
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
  name: { ...type.bodyStrong, color: colors.ink, fontSize: 16, fontWeight: '600' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  typeBadge: {
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  typeText: { fontSize: 10, fontWeight: '600', color: colors.muted, maxWidth: 120 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 3, flexShrink: 1 },
  locText: { ...type.small, color: colors.faint, fontSize: 11 },
  wonValue: { ...type.bodyStrong, color: colors.win, fontSize: 13, fontWeight: '600' },
  dealsCount: { ...type.small, color: colors.faint, fontSize: 11 },
});
