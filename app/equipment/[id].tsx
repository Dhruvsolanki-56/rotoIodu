import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Wrench, Tag, FileText, IndianRupee, Pencil } from 'lucide-react-native';
import { equipmentService } from '../../src/api/services';
import { useAuth } from '../../src/auth/AuthContext';
import { colors, radius, spacing, type } from '../../src/theme';
import { DetailHeader } from '../../src/components/DetailHeader';
import { Card, Badge, Loading, Row, Divider } from '../../src/components/ui';
import { Documents } from '../../src/components/Documents';
import { ProcurementSection } from '../../src/components/ProcurementSection';
import { ActivityLog } from '../../src/components/ActivityLog';
import { formatINRFull, formatDate } from '../../src/lib/format';

const DETAIL_KEYS = [
  ['pump_details', 'Pump'],
  ['motor_details', 'Motor'],
  ['mvr_details', 'MVR'],
  ['vfd_details', 'VFD'],
  ['cooling_tower_details', 'Cooling Tower'],
  ['blower_details', 'Blower'],
  ['flow_meter_details', 'Flow Meter'],
  ['control_valve_details', 'Control Valve'],
  ['control_panel_details', 'Control Panel'],
  ['pressure_transmitter_details', 'Pressure Transmitter'],
] as const;

function humanize(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bHp\b/, 'HP')
    .replace(/\bRpm\b/, 'RPM')
    .replace(/\bMoc\b/, 'MOC')
    .replace(/\bNb\b/, 'NB');
}

export default function EquipmentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { hasPermission } = useAuth();
  const [eq, setEq] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setEq(await equipmentService.get(Number(id)));
      } catch (e: any) {
        Alert.alert('Error', e?.message || 'Failed to load equipment');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) {
    return (
      <View style={styles.safe}>
        <DetailHeader title="Equipment" />
        <Loading label="Loading…" />
      </View>
    );
  }
  if (!eq) {
    return (
      <View style={styles.safe}>
        <DetailHeader title="Equipment" />
        <Text style={styles.notFound}>Equipment not found.</Text>
      </View>
    );
  }

  const detailEntry = DETAIL_KEYS.find(([k]) => eq[k]);
  const detailObj = detailEntry ? eq[detailEntry[0]] : null;
  const detailFields = detailObj
    ? Object.entries(detailObj).filter(([k, v]) => k !== 'equipment_id' && v !== null && v !== '' && v !== undefined)
    : [];

  return (
    <View style={styles.safe}>
      <DetailHeader
        title={eq.tag_no || eq.equipment_name || 'Equipment'}
        subtitle={eq.equipment_category?.name || undefined}
        right={
          hasPermission('manage_equipment') ? (
            <Pressable onPress={() => router.push(`/equipment/form?id=${eq.id}`)} style={styles.editBtn} hitSlop={6}>
              <Pencil size={16} color={colors.inkSoft} />
            </Pressable>
          ) : undefined
        }
      />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Card style={styles.hero}>
          <View style={styles.heroIcon}>
            <Wrench size={22} color={colors.inkSoft} />
          </View>
          <Text style={styles.heroTitle}>{eq.tag_no || eq.equipment_name || `#${eq.id}`}</Text>
          {eq.equipment_category?.name ? <Badge label={eq.equipment_category.name} /> : null}
        </Card>

        <Card>
          <SectionTitle icon={<Tag size={16} color={colors.muted} />} title="General" />
          <Row label="Category" value={eq.equipment_category?.name} />
          <Divider />
          <Row label="Tag" value={eq.tag_registry?.tag_no || eq.tag_no} />
          <Divider />
          <Row label="Discipline" value={eq.discipline?.name} />
          <Divider />
          <Row label="Vendor" value={eq.vendor?.vendor_name} />
          <Divider />
          <Row label="Quantity" value={eq.quantity != null ? String(eq.quantity) : '—'} />
          <Divider />
          <Row label="Location" value={eq.location} />
        </Card>

        {/* Commercial */}
        {(eq.unit_price || eq.total_price || eq.po_number) && (
          <Card>
            <SectionTitle icon={<IndianRupee size={16} color={colors.muted} />} title="Commercial" />
            <Row label="Unit Price" value={eq.unit_price != null ? formatINRFull(eq.unit_price) : '—'} />
            <Divider />
            <Row label="Total Price" value={eq.total_price != null ? formatINRFull(eq.total_price) : '—'} />
            <Divider />
            <Row label="PO Number" value={eq.po_number} />
            <Divider />
            <Row label="Order Date" value={eq.order_date ? formatDate(eq.order_date) : '—'} />
            <Divider />
            <Row label="Delivery Date" value={eq.delivery_date ? formatDate(eq.delivery_date) : '—'} />
          </Card>
        )}

        {/* Status */}
        {(eq.order_status || eq.delivery_status || eq.status_update) && (
          <Card>
            <SectionTitle title="Status" />
            <Row label="Order Status" value={eq.order_status} />
            <Divider />
            <Row label="Delivery Status" value={eq.delivery_status} />
            {eq.status_update ? (
              <>
                <Divider />
                <Row label="Update" value={eq.status_update} />
              </>
            ) : null}
          </Card>
        )}

        {/* Category-specific spec */}
        {detailFields.length > 0 && (
          <Card>
            <SectionTitle icon={<Wrench size={16} color={colors.muted} />} title={`${detailEntry![1]} Specifications`} />
            {detailFields.map(([k, v], i) => (
              <View key={k}>
                {i > 0 ? <Divider /> : null}
                <Row label={humanize(k)} value={String(v)} />
              </View>
            ))}
          </Card>
        )}

        {eq.remarks ? (
          <Card>
            <SectionTitle icon={<FileText size={16} color={colors.muted} />} title="Remarks" />
            <Text style={styles.remarks}>{eq.remarks}</Text>
          </Card>
        ) : null}

        <Documents
          kind="equipment"
          id={eq.id}
          projectId={eq.project_id}
          initialDocs={eq.documents || []}
          canManage={hasPermission('manage_equipment')}
        />

        <ProcurementSection equipmentId={eq.id} canManage={hasPermission('manage_equipment')} />

        <ActivityLog logs={eq.activity_logs} title="Asset Lifecycle" />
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
  hero: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl },
  heroIcon: { width: 52, height: 52, borderRadius: radius.lg, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { ...type.h2, color: colors.ink },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: spacing.sm },
  sectionTitleText: { ...type.label, color: colors.muted },
  remarks: { ...type.body, color: colors.inkSoft, lineHeight: 21 },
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
