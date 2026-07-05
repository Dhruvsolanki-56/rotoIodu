import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { History } from 'lucide-react-native';
import { colors, radius, spacing, type, shadow } from '../theme';
import { formatDateShort } from '../lib/format';

interface LogRow {
  id: number;
  activity_type?: string | null;
  activity_message: string;
  created_by?: string | null;
  created_at: string;
}

export const ActivityLog: React.FC<{ logs?: LogRow[]; title?: string }> = ({ logs, title = 'Activity' }) => {
  const rows = (logs || []).slice().reverse();
  if (rows.length === 0) return null;
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <History size={16} color={colors.muted} />
        <Text style={styles.title}>{title}</Text>
      </View>
      {rows.slice(0, 30).map((l) => (
        <View key={l.id} style={styles.row}>
          <View style={styles.dot} />
          <View style={{ flex: 1 }}>
            <Text style={styles.msg}>{l.activity_message}</Text>
            <Text style={styles.meta}>
              {formatDateShort(l.created_at)}
              {l.created_by ? ` · ${l.created_by}` : ''}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius['2xl'],
    borderWidth: 1,
    borderColor: colors.borderSoft,
    padding: spacing.lg,
    ...shadow.card,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: spacing.sm },
  title: { ...type.label, color: colors.muted },
  row: { flexDirection: 'row', gap: spacing.md, paddingVertical: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.borderStrong, marginTop: 5 },
  msg: { ...type.body, color: colors.inkSoft },
  meta: { ...type.small, color: colors.faint, marginTop: 1 },
});
