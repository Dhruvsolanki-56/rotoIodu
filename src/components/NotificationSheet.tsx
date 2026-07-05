/**
 * NotificationSheet — full-screen modal that lists notifications.
 *
 * Mirrors the web NotificationBell dropdown but adapted for mobile:
 * slide-up modal, swipeable cards, pull-to-refresh.
 */
import React from 'react';
import {
  View,
  Text,
  Pressable,
  FlatList,
  Modal,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Bell,
  CheckCheck,
  Trash2,
  X,
  UserCheck,
  LogOut,
  ClipboardList,
  ClipboardCheck,
  RefreshCw,
} from 'lucide-react-native';
import { colors, radius, spacing, type as typ, shadow } from '../theme';
import type { AppNotification } from '../api/services';

// ── IST helpers ───────────────────────────────────────────────────────────────

const IST_OFFSET_MS = (5 * 60 + 30) * 60_000;

function nowIstMs(): number {
  return Date.now() + IST_OFFSET_MS;
}

function toIstMs(utcIso: string): number {
  return new Date(utcIso).getTime() + IST_OFFSET_MS;
}

function formatRelative(utcIso: string): string {
  const diff = Math.floor((nowIstMs() - toIstMs(utcIso)) / 1000);
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function istMidnight(utcIso: string): number {
  const ist = new Date(toIstMs(utcIso));
  return Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate());
}

function dayLabel(utcIso: string): string {
  const todayDay = istMidnight(new Date(nowIstMs() - IST_OFFSET_MS).toISOString());
  const notifDay = istMidnight(utcIso);
  const diff = todayDay - notifDay;
  if (diff === 0) return 'Today';
  if (diff === 86_400_000) return 'Yesterday';
  return new Date(notifDay).toLocaleDateString('en-IN', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
  });
}

// ── Type config ───────────────────────────────────────────────────────────────

interface TC {
  Icon: React.ComponentType<any>;
  iconColor: string;
  bgColor: string;
  borderColor: string;
}

const TYPE_CFG: Record<string, TC> = {
  task_assigned:  { Icon: ClipboardList,  iconColor: '#2563eb', bgColor: '#eff6ff', borderColor: '#bfdbfe' },
  task_updated:   { Icon: RefreshCw,      iconColor: '#d97706', bgColor: '#fffbeb', borderColor: '#fde68a' },
  task_completed: { Icon: ClipboardCheck, iconColor: '#059669', bgColor: '#ecfdf5', borderColor: '#a7f3d0' },
  task_overdue:   { Icon: ClipboardList,  iconColor: '#e11d48', bgColor: '#fff1f2', borderColor: '#fecdd3' },
  user_login:     { Icon: UserCheck,      iconColor: '#4f46e5', bgColor: '#eef2ff', borderColor: '#c7d2fe' },
  user_logout:    { Icon: LogOut,         iconColor: '#64748b', bgColor: '#f8fafc', borderColor: '#e2e8f0' },
};
const DEFAULT_TC: TC = { Icon: Bell, iconColor: '#64748b', bgColor: '#f8fafc', borderColor: '#e2e8f0' };

// ── Group by day ──────────────────────────────────────────────────────────────

interface Section {
  day: string;
  data: AppNotification[];
}

function groupByDay(notifications: AppNotification[]): Section[] {
  const map = new Map<string, AppNotification[]>();
  for (const n of notifications) {
    const label = dayLabel(n.created_at);
    if (!map.has(label)) map.set(label, []);
    map.get(label)!.push(n);
  }
  return Array.from(map.entries()).map(([day, data]) => ({ day, data }));
}

// ── Props ─────────────────────────────────────────────────────────────────────

interface NotificationSheetProps {
  visible: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  unreadCount: number;
  isLoading: boolean;
  onMarkRead: (id: number) => void;
  onMarkAllRead: () => void;
  onDelete: (id: number) => void;
  onClearRead: () => void;
  onRefresh: () => void;
}

// ── Component ─────────────────────────────────────────────────────────────────

export const NotificationSheet: React.FC<NotificationSheetProps> = ({
  visible,
  onClose,
  notifications,
  unreadCount,
  isLoading,
  onMarkRead,
  onMarkAllRead,
  onDelete,
  onClearRead,
  onRefresh,
}) => {
  const sections = groupByDay(notifications);
  const hasRead = notifications.some(n => n.is_read);

  // Build a flat list with day headers interleaved
  type ListItem =
    | { type: 'header'; day: string; key: string }
    | { type: 'notif'; notif: AppNotification; key: string };

  const listData: ListItem[] = [];
  for (const sec of sections) {
    listData.push({ type: 'header', day: sec.day, key: `hdr-${sec.day}` });
    for (const n of sec.data) {
      listData.push({ type: 'notif', notif: n, key: `n-${n.id}` });
    }
  }

  const renderItem = ({ item }: { item: ListItem }) => {
    if (item.type === 'header') {
      return (
        <View style={s.dayHeader}>
          <Text style={s.dayLabel}>{item.day}</Text>
          <View style={s.dayLine} />
        </View>
      );
    }
    const n = item.notif;
    const cfg = TYPE_CFG[n.type] ?? DEFAULT_TC;
    const { Icon, iconColor, bgColor, borderColor } = cfg;

    return (
      <Pressable
        onPress={() => !n.is_read && onMarkRead(n.id)}
        style={[s.card, !n.is_read && s.cardUnread]}
      >
        {/* Icon pill */}
        <View style={[s.iconPill, { backgroundColor: bgColor, borderColor }]}>
          <Icon size={14} color={iconColor} />
        </View>

        {/* Body */}
        <View style={s.cardBody}>
          <View style={s.cardTitleRow}>
            <Text
              style={[s.cardTitle, n.is_read && { color: colors.muted }]}
              numberOfLines={1}
            >
              {n.title}
            </Text>
            {/* Delete button */}
            <Pressable
              onPress={() => onDelete(n.id)}
              hitSlop={8}
              style={s.cardAction}
            >
              <X size={13} color={colors.faint} />
            </Pressable>
          </View>

          {n.message ? (
            <Text style={s.cardMessage} numberOfLines={2}>
              {n.message}
            </Text>
          ) : null}

          <View style={s.cardFooter}>
            {!n.is_read && <View style={s.unreadDot} />}
            <Text style={s.cardTime}>{formatRelative(n.created_at)}</Text>
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
        {/* ── Header ── */}
        <View style={s.header}>
          <View style={s.headerLeft}>
            <Bell size={16} color={colors.muted} />
            <Text style={s.headerTitle}>NOTIFICATIONS</Text>
            {unreadCount > 0 && (
              <View style={s.headerBadge}>
                <Text style={s.headerBadgeText}>{unreadCount} new</Text>
              </View>
            )}
          </View>
          <View style={s.headerRight}>
            {unreadCount > 0 && (
              <Pressable
                onPress={onMarkAllRead}
                hitSlop={6}
                style={s.headerBtn}
              >
                <CheckCheck size={14} color={colors.muted} />
                <Text style={s.headerBtnText}>All read</Text>
              </Pressable>
            )}
            {hasRead && (
              <Pressable
                onPress={onClearRead}
                hitSlop={6}
                style={s.headerIconBtn}
              >
                <Trash2 size={14} color={colors.faint} />
              </Pressable>
            )}
            <Pressable
              onPress={onClose}
              hitSlop={6}
              style={s.headerIconBtn}
            >
              <X size={16} color={colors.inkSoft} />
            </Pressable>
          </View>
        </View>

        {/* ── All-caught-up banner ── */}
        {unreadCount === 0 && notifications.length > 0 && (
          <View style={s.caughtUp}>
            <CheckCheck size={13} color="#059669" />
            <Text style={s.caughtUpText}>You're all caught up</Text>
          </View>
        )}

        {/* ── List ── */}
        {isLoading && notifications.length === 0 ? (
          <View style={s.center}>
            <ActivityIndicator color={colors.ink} />
          </View>
        ) : notifications.length === 0 ? (
          <View style={s.center}>
            <View style={s.emptyIcon}>
              <Bell size={22} color={colors.ghost} />
            </View>
            <Text style={s.emptyTitle}>All caught up</Text>
            <Text style={s.emptySubtitle}>No new notifications</Text>
          </View>
        ) : (
          <FlatList
            data={listData}
            renderItem={renderItem}
            keyExtractor={item => item.key}
            showsVerticalScrollIndicator={false}
            onRefresh={onRefresh}
            refreshing={isLoading}
            contentContainerStyle={s.listContent}
          />
        )}

        {/* ── Footer ── */}
        {notifications.length > 0 && (
          <View style={s.footer}>
            <Text style={s.footerText}>
              {notifications.length} notification{notifications.length !== 1 ? 's' : ''} · Times in IST
            </Text>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
};

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.inkSoft,
    letterSpacing: 1.2,
  },
  headerBadge: {
    backgroundColor: '#dbeafe',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  headerBadgeText: { fontSize: 9, fontWeight: '800', color: '#1d4ed8' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  headerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.md,
  },
  headerBtnText: { fontSize: 10, fontWeight: '600', color: colors.muted },
  headerIconBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Caught-up banner
  caughtUp: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.md,
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
  },
  caughtUpText: { fontSize: 11, fontWeight: '600', color: '#059669' },

  // Day headers
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: 4,
  },
  dayLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: colors.faint,
  },
  dayLine: { flex: 1, height: 1, backgroundColor: colors.borderSoft },

  // Notification cards
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  cardUnread: {
    backgroundColor: '#eff6ff50',
  },
  iconPill: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  cardBody: { flex: 1 },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 4,
  },
  cardTitle: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: colors.ink,
    lineHeight: 16,
  },
  cardAction: {
    width: 24,
    height: 24,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardMessage: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 2,
    lineHeight: 16,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  unreadDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#3b82f6',
  },
  cardTime: {
    fontSize: 10,
    fontWeight: '500',
    color: colors.faint,
  },

  // List
  listContent: { paddingBottom: spacing['3xl'] },

  // Empty state
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing['3xl'],
    gap: spacing.md,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { ...typ.h3, color: colors.inkSoft },
  emptySubtitle: { fontSize: 11, color: colors.faint },

  // Footer
  footer: {
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
    backgroundColor: colors.surfaceAlt,
  },
  footerText: {
    fontSize: 10,
    color: colors.faint,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
});
