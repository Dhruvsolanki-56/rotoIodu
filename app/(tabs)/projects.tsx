import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Layers, ChevronRight, Building2 } from 'lucide-react-native';
import { projectService } from '../../src/api/services';
import { useAuth } from '../../src/auth/AuthContext';
import type { Project } from '../../src/types';
import { colors, radius, spacing, type, shadow } from '../../src/theme';
import { ScreenHeader, EmptyState, Loading, Badge, AddButton } from '../../src/components/ui';
import { PressableScale, listEntering, Animated } from '../../src/components/motion';
import { formatDateShort } from '../../src/lib/format';

export default function ProjectsScreen() {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const [items, setItems] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await projectService.list(0, 200);
      setItems(Array.isArray(res) ? res : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Projects"
        subtitle={`${items.length} total`}
        right={hasPermission('manage_projects') ? <AddButton onPress={() => router.push('/project/form')} /> : undefined}
      />
      {loading ? (
        <Loading label="Loading projects…" />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            load();
          }}
          ListEmptyComponent={
            <EmptyState
              icon={<Layers size={26} color={colors.faint} />}
              title="No projects yet"
              subtitle="Projects appear once deals are won."
            />
          }
          renderItem={({ item, index }) => (
            <Animated.View entering={listEntering(index)}>
            <PressableScale
              onPress={() => router.push(`/project/${item.id}`)}
              style={styles.row}
            >
              <View style={styles.jobBadge}>
                <Text style={styles.jobNo}>#{item.job_no}</Text>
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.customer} numberOfLines={1}>
                  {item.customer?.name || item.deal?.customer?.name || 'Project'}
                </Text>
                <View style={styles.metaRow}>
                  {item.deal ? (
                    <Text style={styles.meta} numberOfLines={1}>
                      Offer #{item.deal.offer_no}
                    </Text>
                  ) : (
                    <Text style={styles.meta}>Direct project</Text>
                  )}
                  {item.created_at ? (
                    <Text style={styles.date}>· {formatDateShort(item.created_at)}</Text>
                  ) : null}
                </View>
              </View>
              {item.project_source ? (
                <Badge
                  label={item.project_source === 'offer' ? 'Offer' : 'Direct'}
                  fg={colors.muted}
                  bg={colors.surfaceAlt}
                />
              ) : null}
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
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing['3xl'], gap: spacing.sm, paddingTop: spacing.xs },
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
  jobBadge: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  jobNo: { ...type.bodyStrong, color: colors.inkSoft, fontSize: 13, fontWeight: '600' },
  customer: { ...type.bodyStrong, color: colors.ink, fontSize: 16, fontWeight: '600' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  meta: { ...type.small, color: colors.muted },
  date: { ...type.small, color: colors.faint, fontSize: 11 },
});
