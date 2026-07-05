import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Alert } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { CheckCircle2, Circle, Clock, Flag, ClipboardList, Pencil } from 'lucide-react-native';
import { taskService } from '../src/api/services';
import type { Task } from '../src/types';
import { colors, radius, spacing, type, shadow } from '../src/theme';
import { DetailHeader } from '../src/components/DetailHeader';
import { Loading, EmptyState, AddButton } from '../src/components/ui';
import { FilterChips } from '../src/components/SearchBar';
import { listEntering, Animated } from '../src/components/motion';
import { formatDateShort } from '../src/lib/format';
import { useAuth } from '../src/auth/AuthContext';

const STATUS_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
];

function asArray<T>(res: T[] | { items: T[] }): T[] {
  return Array.isArray(res) ? res : res.items || [];
}

const priorityStyle = (p?: string | null) => {
  switch ((p || '').toLowerCase()) {
    case 'high':
      return { fg: colors.lose, bg: colors.loseSoft, label: 'High' };
    case 'low':
      return { fg: colors.muted, bg: colors.surfaceAlt, label: 'Low' };
    default:
      return { fg: colors.pending, bg: colors.pendingSoft, label: 'Medium' };
  }
};

export default function TasksScreen() {
  const { hasPermission } = useAuth();
  const router = useRouter();
  const [status, setStatus] = useState('all');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await taskService.list({ status: status === 'all' ? undefined : status });
      setTasks(asArray(res));
    } catch {
      setTasks([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [status]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load]),
  );

  const complete = async (task: Task) => {
    try {
      await taskService.complete(task.id);
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, status: 'completed' } : t)),
      );
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Could not complete task');
    }
  };

  const canManage = hasPermission('manage_tasks');

  return (
    <View style={styles.safe}>
      <DetailHeader
        title="Tasks"
        subtitle={`${tasks.length} shown`}
        right={canManage ? <AddButton onPress={() => router.push('/task/form')} /> : undefined}
      />
      <View style={styles.controls}>
        <FilterChips options={STATUS_FILTERS} active={status} onSelect={setStatus} />
      </View>
      {loading ? (
        <Loading label="Loading tasks…" />
      ) : (
        <FlatList
          data={tasks}
          keyExtractor={(t) => String(t.id)}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            load();
          }}
          ListEmptyComponent={
            <EmptyState
              icon={<ClipboardList size={26} color={colors.faint} />}
              title="No tasks"
              subtitle="Tasks assigned to you appear here."
            />
          }
          renderItem={({ item, index }) => {
            const done = item.status === 'completed';
            const pr = priorityStyle(item.priority);
            return (
              <Animated.View entering={listEntering(index)} style={styles.row}>
                <Pressable
                  onPress={() => !done && complete(item)}
                  disabled={done}
                  hitSlop={8}
                  style={{ paddingTop: 1 }}
                >
                  {done ? (
                    <CheckCircle2 size={22} color={colors.win} />
                  ) : (
                    <Circle size={22} color={colors.ghost} />
                  )}
                </Pressable>
                <Pressable
                  style={{ flex: 1, gap: 5 }}
                  disabled={!canManage}
                  onPress={() => canManage && router.push(`/task/form?id=${item.id}`)}
                >
                  <View style={styles.titleRow}>
                    <Text style={[styles.title, done && styles.titleDone]} numberOfLines={2}>
                      {item.title}
                    </Text>
                    {canManage ? <Pencil size={13} color={colors.ghost} /> : null}
                  </View>
                  {item.description ? (
                    <Text style={styles.desc} numberOfLines={2}>
                      {item.description}
                    </Text>
                  ) : null}
                  <View style={styles.metaRow}>
                    <View style={[styles.priority, { backgroundColor: pr.bg }]}>
                      <Flag size={10} color={pr.fg} />
                      <Text style={[styles.priorityText, { color: pr.fg }]}>{pr.label}</Text>
                    </View>
                    {item.due_date ? (
                      <View style={styles.due}>
                        <Clock size={11} color={colors.faint} />
                        <Text style={styles.dueText}>{formatDateShort(item.due_date)}</Text>
                      </View>
                    ) : null}
                    {item.assigned_to?.full_name ? (
                      <Text style={styles.assignee} numberOfLines={1}>
                        {item.assigned_to.full_name}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              </Animated.View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  controls: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing['3xl'], gap: spacing.md },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    padding: spacing.lg,
    ...shadow.card,
  },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm },
  title: { ...type.bodyStrong, color: colors.ink, flex: 1 },
  titleDone: { color: colors.faint, textDecorationLine: 'line-through' },
  desc: { ...type.small, color: colors.muted, lineHeight: 18 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 2, flexWrap: 'wrap' },
  priority: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  priorityText: { fontSize: 10, fontWeight: '700' },
  due: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  dueText: { ...type.small, color: colors.faint, fontSize: 11 },
  assignee: { ...type.small, color: colors.faint, fontSize: 11 },
});
