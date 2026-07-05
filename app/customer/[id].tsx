import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Linking, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Phone, Mail, MapPin, Briefcase, Layers, ChevronRight, Hash, Pencil } from 'lucide-react-native';
import { customerService } from '../../src/api/services';
import { useAuth } from '../../src/auth/AuthContext';
import type { Customer, Deal, Project } from '../../src/types';
import { colors, radius, spacing, type, shadow } from '../../src/theme';
import { DetailHeader } from '../../src/components/DetailHeader';
import { Card, Avatar, Badge, Loading, Row, Divider } from '../../src/components/ui';
import { Documents } from '../../src/components/Documents';
import { formatINR, initials, dealStatusStyle, locationLabel } from '../../src/lib/format';

export default function CustomerDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { hasPermission } = useAuth();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const cid = Number(id);
      const [c, d, p] = await Promise.all([
        customerService.get(cid),
        customerService.deals(cid, 0, 50).catch(() => ({ items: [] as Deal[], total: 0 })),
        customerService.projects(cid).catch(() => [] as Project[]),
      ]);
      setCustomer(c);
      setDeals(d.items || []);
      setProjects(p || []);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to load customer');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <View style={styles.safe}>
        <DetailHeader title="Customer" />
        <Loading label="Loading customer…" />
      </View>
    );
  }
  if (!customer) {
    return (
      <View style={styles.safe}>
        <DetailHeader title="Customer" />
        <Text style={styles.notFound}>Customer not found.</Text>
      </View>
    );
  }

  const wonValue = deals
    .filter((d) => d.status === 'win')
    .reduce((s, d) => s + Number(d.value || 0), 0);

  return (
    <View style={styles.safe}>
      <DetailHeader
        title="Customer"
        right={
          hasPermission('manage_customers') ? (
            <Pressable onPress={() => router.push(`/customer/form?id=${customer.id}`)} style={styles.editBtn} hitSlop={6}>
              <Pencil size={16} color={colors.inkSoft} />
            </Pressable>
          ) : undefined
        }
      />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Identity */}
        <Card style={{ alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl }}>
          <Avatar text={initials(customer.name)} size={64} />
          <Text style={styles.name}>{customer.name}</Text>
          {customer.customer_type ? (
            <Badge label={customer.customer_type} />
          ) : null}
          <View style={styles.statRow}>
            <View style={styles.miniStat}>
              <Text style={styles.miniStatValue}>{deals.length}</Text>
              <Text style={styles.miniStatLabel}>Deals</Text>
            </View>
            <View style={styles.miniDivider} />
            <View style={styles.miniStat}>
              <Text style={styles.miniStatValue}>{projects.length}</Text>
              <Text style={styles.miniStatLabel}>Projects</Text>
            </View>
            <View style={styles.miniDivider} />
            <View style={styles.miniStat}>
              <Text style={[styles.miniStatValue, { color: colors.win }]}>{formatINR(wonValue)}</Text>
              <Text style={styles.miniStatLabel}>Won</Text>
            </View>
          </View>
        </Card>

        {/* Contact */}
        {(customer.phone || customer.email || customer.gst_no || customer.location) && (
          <Card>
            {customer.phone ? (
              <ContactRow
                icon={<Phone size={16} color={colors.muted} />}
                value={customer.phone}
                onPress={() => Linking.openURL(`tel:${customer.phone}`)}
              />
            ) : null}
            {customer.email ? (
              <ContactRow
                icon={<Mail size={16} color={colors.muted} />}
                value={customer.email}
                onPress={() => Linking.openURL(`mailto:${customer.email}`)}
              />
            ) : null}
            {customer.location ? (
              <ContactRow
                icon={<MapPin size={16} color={colors.muted} />}
                value={locationLabel(customer.location)}
              />
            ) : null}
            {customer.gst_no ? (
              <ContactRow icon={<Hash size={16} color={colors.muted} />} value={customer.gst_no} />
            ) : null}
          </Card>
        )}

        {/* Deals */}
        <SectionHeader title="Deals" count={deals.length} />
        {deals.length === 0 ? (
          <Card>
            <Text style={styles.emptyText}>No deals for this customer.</Text>
          </Card>
        ) : (
          <View style={{ gap: spacing.sm }}>
            {deals.slice(0, 20).map((d) => {
              const st = dealStatusStyle(d.status);
              return (
                <Pressable key={d.id} onPress={() => router.push(`/deal/${d.id}`)}>
                  <Card style={styles.itemRow}>
                    <Briefcase size={16} color={colors.faint} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle} numberOfLines={1}>
                        #{d.offer_no} · {d.plant?.name || d.system?.name || '—'}
                      </Text>
                      <Text style={styles.itemSub}>{formatINR(d.value)}</Text>
                    </View>
                    <Badge label={st.label} fg={st.fg} bg={st.bg} />
                    <ChevronRight size={16} color={colors.ghost} />
                  </Card>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Projects */}
        {projects.length > 0 && (
          <>
            <SectionHeader title="Projects" count={projects.length} />
            <View style={{ gap: spacing.sm }}>
              {projects.map((p) => (
                <Pressable key={p.id} onPress={() => router.push(`/project/${p.id}`)}>
                  <Card style={styles.itemRow}>
                    <Layers size={16} color={colors.faint} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>Job #{p.job_no}</Text>
                      {p.deal ? <Text style={styles.itemSub}>Offer #{p.deal.offer_no}</Text> : null}
                    </View>
                    <ChevronRight size={16} color={colors.ghost} />
                  </Card>
                </Pressable>
              ))}
            </View>
          </>
        )}

        <Documents kind="customer" id={customer.id} canManage={hasPermission('manage_customers')} />
      </ScrollView>
    </View>
  );
}

const ContactRow: React.FC<{ icon: React.ReactNode; value: string; onPress?: () => void }> = ({
  icon,
  value,
  onPress,
}) => (
  <Pressable
    onPress={onPress}
    disabled={!onPress}
    style={({ pressed }) => [styles.contactRow, pressed && onPress && { opacity: 0.6 }]}
  >
    {icon}
    <Text style={[styles.contactValue, onPress && { color: colors.accent.sky }]} numberOfLines={1}>
      {value}
    </Text>
  </Pressable>
);

const SectionHeader: React.FC<{ title: string; count: number }> = ({ title, count }) => (
  <View style={styles.sectionHeader}>
    <Text style={styles.sectionTitle}>{title}</Text>
    <View style={styles.countBadge}>
      <Text style={styles.countText}>{count}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing['3xl'], gap: spacing.md },
  notFound: { ...type.body, color: colors.muted, textAlign: 'center', marginTop: spacing['3xl'] },
  name: { ...type.h2, color: colors.ink, textAlign: 'center' },
  statRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm },
  miniStat: { alignItems: 'center', paddingHorizontal: spacing.lg, gap: 2 },
  miniStatValue: { ...type.h3, color: colors.ink },
  miniStatLabel: { ...type.label, color: colors.faint },
  miniDivider: { width: 1, height: 28, backgroundColor: colors.borderSoft },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 10 },
  contactValue: { ...type.body, color: colors.inkSoft, flex: 1 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  sectionTitle: { ...type.h2, color: colors.ink },
  countBadge: {
    backgroundColor: colors.surfaceAlt,
    minWidth: 24,
    height: 22,
    paddingHorizontal: 7,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: { ...type.small, color: colors.muted, fontWeight: '700' },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  itemTitle: { ...type.bodyStrong, color: colors.ink },
  itemSub: { ...type.small, color: colors.muted, marginTop: 1 },
  emptyText: { ...type.small, color: colors.muted, textAlign: 'center' },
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
