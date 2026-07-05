import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Building2, MapPin, User, Calendar, FileText, Pencil } from 'lucide-react-native';
import { dealService } from '../../src/api/services';
import type { Deal } from '../../src/types';
import { colors, radius, spacing, type, shadow } from '../../src/theme';
import { DetailHeader } from '../../src/components/DetailHeader';
import { Card, Badge, Loading, Row, Divider } from '../../src/components/ui';
import { Documents } from '../../src/components/Documents';
import { useAuth } from '../../src/auth/AuthContext';
import { formatINRFull, formatDate, dealStatusStyle, locationLabel } from '../../src/lib/format';

const STATUS_ACTIONS: { key: 'pending' | 'win' | 'lose'; label: string }[] = [
  { key: 'win', label: 'Mark Won' },
  { key: 'pending', label: 'Pending' },
  { key: 'lose', label: 'Mark Lost' },
];

export default function DealDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { hasPermission } = useAuth();
  const [deal, setDeal] = useState<Deal | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const d = await dealService.get(Number(id));
      setDeal(d);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to load deal');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const changeStatus = async (status: 'pending' | 'win' | 'lose') => {
    if (!deal || deal.status === status) return;
    setSaving(true);
    try {
      const updated = await dealService.updateStatus(deal.id, status);
      setDeal(updated);
    } catch (e: any) {
      Alert.alert('Update failed', e?.message || 'Could not update status');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.safe}>
        <DetailHeader title="Deal" />
        <Loading label="Loading deal…" />
      </View>
    );
  }

  if (!deal) {
    return (
      <View style={styles.safe}>
        <DetailHeader title="Deal" />
        <Text style={styles.notFound}>Deal not found.</Text>
      </View>
    );
  }

  const st = dealStatusStyle(deal.status);
  const canManage = hasPermission('manage_deals');

  return (
    <View style={styles.safe}>
      <DetailHeader
        title={`Offer #${deal.offer_no}`}
        subtitle={deal.customer?.name || undefined}
        right={
          canManage ? (
            <Pressable
              onPress={() => router.push(`/deal/form?id=${deal.id}`)}
              style={styles.editBtn}
              hitSlop={6}
            >
              <Pencil size={16} color={colors.inkSoft} />
            </Pressable>
          ) : (
            <Badge label={st.label} fg={st.fg} bg={st.bg} />
          )
        }
      />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Value hero */}
        <Card style={styles.hero}>
          <Text style={styles.heroLabel}>Deal Value</Text>
          <Text style={styles.heroValue}>{formatINRFull(deal.value)}</Text>
          <View style={styles.heroMeta}>
            <Calendar size={14} color={colors.muted} />
            <Text style={styles.heroMetaText}>{formatDate(deal.deal_date)}</Text>
          </View>
        </Card>

        {/* Customer */}
        {deal.customer && (
          <Pressable onPress={() => deal.customer && router.push(`/customer/${deal.customer.id}`)}>
            <Card style={styles.linkCard}>
              <View style={styles.iconCircle}>
                <Building2 size={18} color={colors.inkSoft} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.linkTitle} numberOfLines={1}>
                  {deal.customer.name}
                </Text>
                <Text style={styles.linkSub}>{deal.customer.customer_type || 'Customer'}</Text>
              </View>
            </Card>
          </Pressable>
        )}

        {/* Specs */}
        <Card>
          <SectionTitle icon={<FileText size={16} color={colors.muted} />} title="Specifications" />
          <Row label="Plant" value={deal.plant?.name} />
          <Divider />
          <Row label="System" value={deal.system?.name || deal.plant?.system?.name} />
          <Divider />
          <Row label="Capacity" value={deal.capacity} />
          <Divider />
          <Row label="TDS" value={deal.tds} />
          <Divider />
          <Row label="COD" value={deal.cod} />
          <Divider />
          <Row label="Evaporation" value={deal.evaporation} />
        </Card>

        {/* People & place */}
        <Card>
          <SectionTitle icon={<User size={16} color={colors.muted} />} title="Assignment" />
          <Row label="Salesperson" value={deal.assigned_user?.full_name} />
          <Divider />
          <Row
            label="Location"
            value={
              locationLabel(deal.location) || locationLabel(deal.customer?.location) || '—'
            }
          />
        </Card>

        {deal.remarks ? (
          <Card>
            <SectionTitle icon={<FileText size={16} color={colors.muted} />} title="Remarks" />
            <Text style={styles.remarks}>{deal.remarks}</Text>
          </Card>
        ) : null}

        <Documents kind="deal" id={deal.id} canManage={hasPermission('manage_deal_documents') || canManage} />

        {/* Status actions */}
        {canManage && (
          <Card>
            <SectionTitle title="Update Status" />
            <View style={styles.actionRow}>
              {STATUS_ACTIONS.map((a) => {
                const active = deal.status === a.key;
                const s = dealStatusStyle(a.key);
                return (
                  <Pressable
                    key={a.key}
                    disabled={saving || active}
                    onPress={() => changeStatus(a.key)}
                    style={[
                      styles.actionBtn,
                      { backgroundColor: active ? s.fg : s.bg, opacity: saving ? 0.6 : 1 },
                    ]}
                  >
                    <Text style={[styles.actionText, { color: active ? colors.onInk : s.fg }]}>
                      {a.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Card>
        )}
      </ScrollView>
    </View>
  );
}

const SectionTitle: React.FC<{ icon?: React.ReactNode; title: string }> = ({ icon, title }) => (
  <View style={styles.sectionTitle}>
    {icon}
    <Text style={styles.sectionTitleText}>{title}</Text>
  </View>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing['3xl'], gap: spacing.md },
  notFound: { ...type.body, color: colors.muted, textAlign: 'center', marginTop: spacing['3xl'] },
  hero: { alignItems: 'center', gap: 6, paddingVertical: spacing.xl },
  heroLabel: { ...type.label, color: colors.faint },
  heroValue: { fontSize: 32, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
  heroMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  heroMetaText: { ...type.small, color: colors.muted },
  linkCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkTitle: { ...type.bodyStrong, color: colors.ink },
  linkSub: { ...type.small, color: colors.muted, marginTop: 1 },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: spacing.sm },
  sectionTitleText: { ...type.label, color: colors.muted },
  remarks: { ...type.body, color: colors.inkSoft, lineHeight: 21 },
  actionRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  actionBtn: {
    flex: 1,
    height: 42,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: { fontSize: 13, fontWeight: '700' },
  editBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
