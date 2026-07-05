import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Modal } from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Building2, Briefcase, Calendar, Layers, Wrench, Factory, ChevronRight, Plus, IndianRupee, Link2, X } from 'lucide-react-native';
import { projectService, equipmentService, productionService } from '../../src/api/services';
import { useAuth } from '../../src/auth/AuthContext';
import type { Project } from '../../src/types';
import { colors, radius, spacing, type, shadow } from '../../src/theme';
import { DetailHeader } from '../../src/components/DetailHeader';
import { Card, Badge, Loading, Row, Divider } from '../../src/components/ui';
import { Documents } from '../../src/components/Documents';
import { TextField, SelectField, SaveBar, FormKAV, Option } from '../../src/components/form';
import { formatDate, dealStatusStyle, formatINR } from '../../src/lib/format';

export default function ProjectDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { hasPermission } = useAuth();
  const [project, setProject] = useState<Project | null>(null);
  const [equipment, setEquipment] = useState<any[]>([]);
  const [production, setProduction] = useState<any[]>([]);
  const [systems, setSystems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddSystem, setShowAddSystem] = useState(false);
  const [systemName, setSystemName] = useState('');
  const [savingSystem, setSavingSystem] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const canManage = hasPermission('manage_projects');

  const load = useCallback(async () => {
    const pid = Number(id);
    try {
      const [p, eq, prod, sys] = await Promise.all([
        projectService.get(pid),
        equipmentService.list(pid).catch(() => []),
        productionService.items(pid).catch(() => []),
        productionService.systems(pid).catch(() => []),
      ]);
      setProject(p);
      setEquipment(Array.isArray(eq) ? eq : []);
      setProduction(Array.isArray(prod) ? prod : []);
      setSystems(Array.isArray(sys) ? sys : []);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to load project');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const addSystem = async () => {
    if (!systemName.trim()) return;
    setSavingSystem(true);
    try {
      await productionService.createSystem(Number(id), { system_name: systemName.trim() });
      setSystemName('');
      setShowAddSystem(false);
      load();
    } catch (e: any) {
      Alert.alert('Failed', e?.message || 'Could not add system');
    } finally {
      setSavingSystem(false);
    }
  };

  const linkDeal = async (dealId: number) => {
    try {
      await projectService.linkDeal(Number(id), dealId);
      setShowLink(false);
      load();
    } catch (e: any) {
      Alert.alert('Link failed', e?.message || 'Could not link deal');
    }
  };

  if (loading) {
    return (
      <View style={styles.safe}>
        <DetailHeader title="Project" />
        <Loading label="Loading project…" />
      </View>
    );
  }
  if (!project) {
    return (
      <View style={styles.safe}>
        <DetailHeader title="Project" />
        <Text style={styles.notFound}>Project not found.</Text>
      </View>
    );
  }

  const customer = project.customer || project.deal?.customer;

  return (
    <View style={styles.safe}>
      <DetailHeader
        title={`Job #${project.job_no}`}
        subtitle={customer?.name || undefined}
        right={
          project.project_source ? (
            <Badge
              label={project.project_source === 'offer' ? 'From Offer' : 'Direct'}
              fg={colors.muted}
              bg={colors.surfaceAlt}
            />
          ) : undefined
        }
      />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {customer && (
          <Pressable onPress={() => router.push(`/customer/${customer.id}`)}>
            <Card style={styles.linkCard}>
              <View style={styles.iconCircle}>
                <Building2 size={18} color={colors.inkSoft} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.linkTitle} numberOfLines={1}>
                  {customer.name}
                </Text>
                <Text style={styles.linkSub}>{customer.customer_type || 'Customer'}</Text>
              </View>
            </Card>
          </Pressable>
        )}

        {project.deal ? (
          <Pressable onPress={() => project.deal && router.push(`/deal/${project.deal.id}`)}>
            <Card style={styles.linkCard}>
              <View style={styles.iconCircle}>
                <Briefcase size={18} color={colors.inkSoft} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.linkTitle}>Offer #{project.deal.offer_no}</Text>
                <Text style={styles.linkSub}>{formatINR(project.deal.value)}</Text>
              </View>
              <Badge {...badgeProps(project.deal.status)} />
            </Card>
          </Pressable>
        ) : canManage ? (
          <Pressable onPress={() => setShowLink(true)}>
            <Card style={[styles.linkCard, { borderStyle: 'dashed', borderColor: colors.borderStrong }]}>
              <View style={styles.iconCircle}>
                <Link2 size={18} color={colors.muted} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.linkTitle}>Link a WIN deal</Text>
                <Text style={styles.linkSub}>Attach an offer to this project</Text>
              </View>
              <ChevronRight size={18} color={colors.ghost} />
            </Card>
          </Pressable>
        ) : null}

        <Card>
          <View style={styles.sectionTitle}>
            <Layers size={16} color={colors.muted} />
            <Text style={styles.sectionTitleText}>Details</Text>
          </View>
          <Row label="Job Number" value={`#${project.job_no}`} />
          <Divider />
          <Row label="Created" value={formatDate(project.created_at)} />
          <Divider />
          <Row label="Last Updated" value={formatDate(project.updated_at)} />
        </Card>

        {/* Systems */}
        <Card>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitle}>
              <Layers size={16} color={colors.muted} />
              <Text style={styles.sectionTitleText}>Systems ({systems.length})</Text>
            </View>
            {canManage ? (
              <Pressable onPress={() => setShowAddSystem(true)} style={styles.sectionAddBtn} hitSlop={6}>
                <Plus size={16} color={colors.onInk} strokeWidth={2.5} />
              </Pressable>
            ) : null}
          </View>
          {systems.length === 0 ? (
            <Text style={styles.empty}>No systems.</Text>
          ) : (
            <View style={styles.chipWrap}>
              {systems.map((s, i) => (
                <Badge key={s.id ?? i} label={s.system_name || s.name || `System ${i + 1}`} />
              ))}
            </View>
          )}
        </Card>

        {/* Equipment */}
        <Card>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitle}>
              <Wrench size={16} color={colors.muted} />
              <Text style={styles.sectionTitleText}>Equipment ({equipment.length})</Text>
            </View>
            {hasPermission('manage_equipment') ? (
              <Pressable
                onPress={() => router.push(`/equipment/form?projectId=${id}`)}
                style={styles.sectionAddBtn}
                hitSlop={6}
              >
                <Plus size={16} color={colors.onInk} strokeWidth={2.5} />
              </Pressable>
            ) : null}
          </View>
          {equipment.length === 0 ? (
            <Text style={styles.empty}>No equipment.</Text>
          ) : (
            equipment.map((e) => (
              <Pressable key={e.id} onPress={() => router.push(`/equipment/${e.id}`)} style={styles.itemRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle} numberOfLines={1}>
                    {e.tag_no || e.equipment_name || e.equipment_category?.name || `Equipment #${e.id}`}
                  </Text>
                  <Text style={styles.itemSub} numberOfLines={1}>
                    {e.equipment_category?.name || '—'}
                    {e.vendor?.vendor_name ? ` · ${e.vendor.vendor_name}` : ''}
                  </Text>
                </View>
                {e.order_status || e.delivery_status ? (
                  <Badge label={e.delivery_status || e.order_status} fg={colors.muted} bg={colors.surfaceAlt} />
                ) : null}
                <ChevronRight size={16} color={colors.ghost} />
              </Pressable>
            ))
          )}
        </Card>

        {/* Production */}
        <Card>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionTitle}>
              <Factory size={16} color={colors.muted} />
              <Text style={styles.sectionTitleText}>Production Items ({production.length})</Text>
            </View>
            {hasPermission('manage_production') ? (
              <Pressable onPress={() => router.push(`/production/form?projectId=${id}`)} style={styles.sectionAddBtn} hitSlop={6}>
                <Plus size={16} color={colors.onInk} strokeWidth={2.5} />
              </Pressable>
            ) : null}
          </View>
          {production.length === 0 ? (
            <Text style={styles.empty}>No production items.</Text>
          ) : (
            production.map((p) => (
              <Pressable key={p.id} onPress={() => router.push(`/production/${p.id}`)} style={styles.itemRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle} numberOfLines={1}>
                    {p.tag_registry?.tag_no || p.tag_no || p.name || `Item #${p.id}`}
                  </Text>
                  <Text style={styles.itemSub} numberOfLines={1}>
                    {p.tag_registry?.tag_name || p.description || '—'}
                  </Text>
                </View>
                {p.status ? <Badge label={String(p.status).replace(/_/g, ' ')} fg={colors.muted} bg={colors.surfaceAlt} /> : null}
                <ChevronRight size={16} color={colors.ghost} />
              </Pressable>
            ))
          )}
        </Card>

        {/* Commercials */}
        {hasPermission('view_finance') && (
          <Pressable onPress={() => router.push(`/project/commercial?projectId=${id}`)}>
            <Card style={styles.linkCard}>
              <View style={styles.iconCircle}>
                <IndianRupee size={18} color={colors.inkSoft} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.linkTitle}>Commercials & Milestones</Text>
                <Text style={styles.linkSub}>PO details and billing plan</Text>
              </View>
              <ChevronRight size={18} color={colors.ghost} />
            </Card>
          </Pressable>
        )}

        {/* Project documents */}
        <Documents kind="project" id={Number(id)} projectId={Number(id)} canManage={canManage} />
      </ScrollView>

      {/* Add System modal */}
      <Modal visible={showAddSystem} transparent animationType="fade" onRequestClose={() => setShowAddSystem(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add System</Text>
              <Pressable onPress={() => setShowAddSystem(false)} hitSlop={10}>
                <X size={20} color={colors.muted} />
              </Pressable>
            </View>
            <TextField label="System Name" required value={systemName} onChangeText={setSystemName} placeholder="e.g. MEE" />
            <View style={{ marginTop: spacing.md }}>
              <SaveBar onSave={addSystem} saving={savingSystem} label="Add System" />
            </View>
          </View>
        </View>
      </Modal>

      {/* Link deal modal */}
      <Modal visible={showLink} animationType="slide" onRequestClose={() => setShowLink(false)}>
        <LinkDealPicker
          customerId={project.customer_id}
          onClose={() => setShowLink(false)}
          onPick={linkDeal}
        />
      </Modal>
    </View>
  );
}

const LinkDealPicker: React.FC<{ customerId: number; onClose: () => void; onPick: (dealId: number) => void }> = ({
  customerId,
  onClose,
  onPick,
}) => {
  const [deals, setDeals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  useFocusEffect(
    useCallback(() => {
      projectService
        .winDeals(customerId)
        .then((r) => setDeals(r.items || []))
        .catch(() => setDeals([]))
        .finally(() => setLoading(false));
    }, [customerId]),
  );
  return (
    <View style={styles.safe}>
      <View style={styles.modalHeader2}>
        <Text style={styles.modalTitle}>Link WIN Deal</Text>
        <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
          <X size={20} color={colors.muted} />
        </Pressable>
      </View>
      {loading ? (
        <Loading label="Loading deals…" />
      ) : deals.length === 0 ? (
        <Text style={styles.empty}>No WIN deals available for this customer.</Text>
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}>
          {deals.map((d) => (
            <Pressable key={d.id} onPress={() => onPick(d.id)} style={styles.dealPick}>
              <View style={{ flex: 1 }}>
                <Text style={styles.linkTitle}>Offer #{d.offer_no}</Text>
                <Text style={styles.linkSub}>{d.plant?.name || '—'} · {formatINR(d.value)}</Text>
              </View>
              <ChevronRight size={18} color={colors.ghost} />
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
};

function badgeProps(status: string) {
  const st = dealStatusStyle(status);
  return { label: st.label, fg: st.fg, bg: st.bg };
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing['3xl'], gap: spacing.md },
  notFound: { ...type.body, color: colors.muted, textAlign: 'center', marginTop: spacing['3xl'] },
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
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionAddBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  empty: { ...type.small, color: colors.muted, textAlign: 'center', paddingVertical: spacing.sm },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  itemTitle: { ...type.bodyStrong, color: colors.ink, fontSize: 13 },
  itemSub: { ...type.small, color: colors.muted, marginTop: 1 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(28,25,23,0.4)', justifyContent: 'center', padding: spacing.xl },
  modalCard: { backgroundColor: colors.bg, borderRadius: radius.xl, padding: spacing.lg },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  modalHeader2: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingTop: spacing['3xl'], paddingBottom: spacing.md },
  modalTitle: { ...type.h2, color: colors.ink },
  closeBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  dealPick: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderSoft, padding: spacing.md, ...shadow.card },
});
