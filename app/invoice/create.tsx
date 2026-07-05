/**
 * Invoice Create / Edit screen.
 *
 * Route params:
 *   ?projectId=N      — pre-select a project
 *   ?invoiceId=N      — load an existing draft for editing
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
  FlatList,
  Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Plus,
  Trash2,
  ChevronDown,
  Search,
  X,
  FileText,
  Save,
  Layers,
  Package,
} from 'lucide-react-native';
import { financeService, projectService } from '../../src/api/services';
import type { Project, ProjectCommercial, BillingMilestone, InvoiceWithDetails } from '../../src/types';
import { colors, radius, spacing, type, shadow } from '../../src/theme';
import { DetailHeader } from '../../src/components/DetailHeader';
import { Card, Loading } from '../../src/components/ui';
import { TextField, DateField, SaveBar, FormKAV } from '../../src/components/form';
import { formatINR } from '../../src/lib/format';

// ── Line item type ───────────────────────────────────────────────────────────

interface LineItem {
  description: string;
  quantity: string;
  unit: string;
  unit_price: string;
  hsn_sac: string;
}

const emptyItem = (): LineItem => ({
  description: '',
  quantity: '1',
  unit: 'Nos',
  unit_price: '',
  hsn_sac: '',
});

// ── Helpers ──────────────────────────────────────────────────────────────────

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function calcTotals(items: LineItem[], gstRate: number) {
  const subtotal = items.reduce(
    (s, li) => s + (Number(li.quantity) || 1) * (Number(li.unit_price) || 0),
    0,
  );
  const gst = parseFloat(((subtotal * gstRate) / 100).toFixed(2));
  return {
    subtotal: parseFloat(subtotal.toFixed(2)),
    gst_amount: gst,
    total_amount: parseFloat((subtotal + gst).toFixed(2)),
  };
}

// ── Project Picker Modal ─────────────────────────────────────────────────────

const ProjectPickerModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  onSelect: (p: Project) => void;
}> = ({ visible, onClose, onSelect }) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!visible) return;
    setLoading(true);
    projectService
      .list(0, 200)
      .then((list) => setProjects(Array.isArray(list) ? list : []))
      .catch(() => setProjects([]))
      .finally(() => setLoading(false));
  }, [visible]);

  const filtered = search.trim()
    ? projects.filter(
        (p) =>
          String(p.job_no).includes(search) ||
          p.customer?.name?.toLowerCase().includes(search.toLowerCase()),
      )
    : projects;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={st.safe}>
        <View style={st.modalHeader}>
          <Text style={st.modalTitle}>Select Project</Text>
          <Pressable onPress={onClose} hitSlop={10} style={st.closeBtn}>
            <X size={20} color={colors.muted} />
          </Pressable>
        </View>
        {/* Search */}
        <View style={st.searchWrap}>
          <Search size={15} color={colors.faint} />
          <View style={{ flex: 1 }}>
            <TextField
              value={search}
              onChangeText={setSearch}
              placeholder="Search by job no or customer…"
            />
          </View>
        </View>
        {loading ? (
          <Loading label="Loading projects…" />
        ) : filtered.length === 0 ? (
          <Text style={st.empty}>No projects found.</Text>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(p) => String(p.id)}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing['3xl'] }}
            renderItem={({ item: p }) => (
              <Pressable
                onPress={() => onSelect(p)}
                style={({ pressed }) => [st.projRow, pressed && { opacity: 0.7 }]}
              >
                <View style={st.projIcon}>
                  <Package size={14} color={colors.muted} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={st.projJobNo}>Job #{p.job_no}</Text>
                  <Text style={st.projCust} numberOfLines={1}>
                    {p.customer?.name || 'No customer'}
                  </Text>
                </View>
                <ChevronDown
                  size={14}
                  color={colors.faint}
                  style={{ transform: [{ rotate: '-90deg' }] }}
                />
              </Pressable>
            )}
          />
        )}
      </View>
    </Modal>
  );
};

// ── Main Screen ──────────────────────────────────────────────────────────────

export default function InvoiceCreateScreen() {
  const params = useLocalSearchParams<{ projectId?: string; invoiceId?: string }>();
  const router = useRouter();

  const isEditing = Boolean(params.invoiceId);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Project
  const [project, setProject] = useState<Project | null>(null);
  const [showProjPicker, setShowProjPicker] = useState(false);

  // Commercial / milestones
  const [commercial, setCommercial] = useState<ProjectCommercial | null>(null);
  const [selectedMilestone, setSelectedMilestone] = useState<BillingMilestone | null>(null);

  // Form state
  const [invoiceDate, setInvoiceDate] = useState(todayIso());
  const [dueDate, setDueDate] = useState('');
  const [gstRate, setGstRate] = useState('18');
  const [remarks, setRemarks] = useState('');
  const [lineItems, setLineItems] = useState<LineItem[]>([emptyItem()]);

  // Load existing invoice for editing
  useEffect(() => {
    (async () => {
      try {
        if (params.invoiceId) {
          const inv = await financeService.getInvoice(Number(params.invoiceId));
          if (inv) {
            setInvoiceDate(inv.invoice_date || todayIso());
            setDueDate(inv.due_date || '');
            setGstRate(
              inv.gst_amount && inv.subtotal
                ? String(Math.round((inv.gst_amount / inv.subtotal) * 100))
                : '18',
            );
            setRemarks(inv.remarks || '');
            if (inv.line_items && inv.line_items.length > 0) {
              setLineItems(
                inv.line_items.map((li) => ({
                  description: li.description || '',
                  quantity: String(li.quantity ?? 1),
                  unit: li.unit || 'Nos',
                  unit_price: String(li.unit_price ?? 0),
                  hsn_sac: li.hsn_sac || '',
                })),
              );
            }
          }
        }

        if (params.projectId) {
          const p = await projectService.get(Number(params.projectId));
          setProject(p);
          // load milestones
          try {
            const c = await financeService.getProjectCommercial(Number(params.projectId));
            setCommercial(c);
          } catch {}
        }
      } catch (e: any) {
        Alert.alert('Error', e?.message || 'Failed to load data');
      } finally {
        setLoading(false);
      }
    })();
  }, [params.invoiceId, params.projectId]);

  // When a project is selected from picker
  const handleProjectSelect = useCallback(async (p: Project) => {
    setProject(p);
    setShowProjPicker(false);
    try {
      const c = await financeService.getProjectCommercial(p.id);
      setCommercial(c);
    } catch {
      setCommercial(null);
    }
  }, []);

  // When a milestone is selected
  const handleMilestoneSelect = (ms: BillingMilestone) => {
    if (selectedMilestone?.id === ms.id) {
      setSelectedMilestone(null);
      return;
    }
    setSelectedMilestone(ms);
    // Pre-fill a line item from the milestone
    setLineItems([
      {
        description: ms.stage_name,
        quantity: '1',
        unit: 'Nos',
        unit_price: String(ms.amount),
        hsn_sac: '',
      },
    ]);
    if (commercial?.gst_rate) {
      setGstRate(String(commercial.gst_rate));
    }
  };

  // Line item operations
  const addItem = () => setLineItems((prev) => [...prev, emptyItem()]);
  const removeItem = (idx: number) =>
    setLineItems((prev) => (prev.length === 1 ? prev : prev.filter((_, i) => i !== idx)));
  const updateItem = (idx: number, key: keyof LineItem, value: string) =>
    setLineItems((prev) => prev.map((li, i) => (i === idx ? { ...li, [key]: value } : li)));

  // Totals
  const totals = calcTotals(lineItems, Number(gstRate) || 0);

  // Save
  const handleSave = async () => {
    if (!project) {
      Alert.alert('Select a project', 'Please pick a project before saving.');
      return;
    }
    if (!lineItems.some((li) => li.description.trim())) {
      Alert.alert('Missing line item', 'Add at least one line item with a description.');
      return;
    }
    setSaving(true);
    try {
      const items = lineItems.map((li) => ({
        description: li.description,
        quantity: Number(li.quantity) || 1,
        unit: li.unit || 'Nos',
        unit_price: Number(li.unit_price) || 0,
        hsn_sac: li.hsn_sac || null,
        amount: parseFloat(((Number(li.quantity) || 1) * (Number(li.unit_price) || 0)).toFixed(2)),
      }));

      const payload: Record<string, unknown> = {
        invoice_date: invoiceDate,
        due_date: dueDate || null,
        gst_rate: Number(gstRate) || 18,
        remarks: remarks || null,
        line_items: items,
        ...totals,
        billing_milestone_id: selectedMilestone?.id || null,
        billing_stage_label: selectedMilestone?.stage_name || null,
      };

      if (isEditing && params.invoiceId) {
        await financeService.updateInvoice(Number(params.invoiceId), payload);
        Alert.alert('Updated', 'Draft invoice updated.', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      } else {
        const created = await financeService.createInvoice(project.id, payload);
        Alert.alert('Created', 'Invoice created as draft.', [
          { text: 'OK', onPress: () => router.replace(`/invoice/${created.id}`) },
        ]);
      }
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to save invoice');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={st.safe}>
        <DetailHeader title={isEditing ? 'Edit Invoice' : 'New Invoice'} />
        <Loading label="Loading…" />
      </View>
    );
  }

  return (
    <View style={st.safe}>
      <DetailHeader title={isEditing ? 'Edit Draft' : 'New Invoice'} />
      <FormKAV>
        <ScrollView
          contentContainerStyle={st.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── Project selector ── */}
          <Card>
            <Text style={st.sectionLabel}>PROJECT</Text>
            {project ? (
              <Pressable
                onPress={() => !isEditing && setShowProjPicker(true)}
                style={st.projSelected}
              >
                <View style={st.projIcon}>
                  <Package size={14} color={colors.muted} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={st.projJobNo}>Job #{project.job_no}</Text>
                  <Text style={st.projCust} numberOfLines={1}>
                    {project.customer?.name || 'Customer'}
                  </Text>
                </View>
                {!isEditing && <ChevronDown size={14} color={colors.faint} />}
              </Pressable>
            ) : (
              <Pressable
                onPress={() => setShowProjPicker(true)}
                style={({ pressed }) => [st.selectProjectBtn, pressed && { opacity: 0.7 }]}
              >
                <Search size={14} color={colors.muted} />
                <Text style={st.selectProjectText}>Select project…</Text>
              </Pressable>
            )}
          </Card>

          {/* ── Milestones ── */}
          {commercial && commercial.milestones.length > 0 && (
            <Card>
              <Text style={st.sectionLabel}>BILLING MILESTONES</Text>
              <Text style={st.milestoneHint}>Tap a milestone to pre-fill line items</Text>
              {commercial.milestones
                .sort((a, b) => a.display_order - b.display_order)
                .map((ms) => {
                  const active = selectedMilestone?.id === ms.id;
                  return (
                    <Pressable
                      key={ms.id}
                      onPress={() => handleMilestoneSelect(ms)}
                      style={[st.msRow, active && st.msRowActive]}
                    >
                      <View style={[st.msRadio, active && st.msRadioActive]}>
                        {active && <View style={st.msRadioDot} />}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[st.msName, active && { color: colors.ink }]}>
                          {ms.stage_name}
                        </Text>
                        <Text style={st.msMeta}>
                          {ms.percentage}% · {formatINR(ms.amount)}
                        </Text>
                      </View>
                      <View style={st.msBadge}>
                        <Layers size={10} color={colors.muted} />
                        <Text style={st.msBadgeText}>{ms.percentage}%</Text>
                      </View>
                    </Pressable>
                  );
                })}
            </Card>
          )}

          {/* ── Invoice header fields ── */}
          <Card>
            <Text style={st.sectionLabel}>INVOICE DETAILS</Text>
            <DateField label="Invoice Date" value={invoiceDate} onChange={setInvoiceDate} />
            <DateField label="Due Date" value={dueDate} onChange={setDueDate} />
            <TextField
              label="GST Rate (%)"
              value={gstRate}
              onChangeText={setGstRate}
              keyboardType="decimal-pad"
              placeholder="18"
            />
            <TextField
              label="Remarks"
              value={remarks}
              onChangeText={setRemarks}
              placeholder="Optional notes…"
              multiline
            />
          </Card>

          {/* ── Line items ── */}
          <Card>
            <View style={st.lineItemHeader}>
              <Text style={st.sectionLabel}>LINE ITEMS</Text>
              <Pressable onPress={addItem} style={st.addItemBtn}>
                <Plus size={13} color={colors.onInk} />
                <Text style={st.addItemText}>Add</Text>
              </Pressable>
            </View>

            {lineItems.map((li, idx) => (
              <View key={idx} style={st.lineItemCard}>
                <View style={st.lineItemTop}>
                  <Text style={st.lineItemIdx}>#{idx + 1}</Text>
                  {lineItems.length > 1 && (
                    <Pressable onPress={() => removeItem(idx)} hitSlop={8}>
                      <Trash2 size={14} color={colors.lose} />
                    </Pressable>
                  )}
                </View>
                <TextField
                  label="Description"
                  required
                  value={li.description}
                  onChangeText={(v) => updateItem(idx, 'description', v)}
                  placeholder="Service / item name"
                />
                <View style={st.lineItemRow}>
                  <View style={{ flex: 1 }}>
                    <TextField
                      label="Qty"
                      value={li.quantity}
                      onChangeText={(v) => updateItem(idx, 'quantity', v)}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <TextField
                      label="Unit"
                      value={li.unit}
                      onChangeText={(v) => updateItem(idx, 'unit', v)}
                      placeholder="Nos"
                    />
                  </View>
                  <View style={{ flex: 1.5 }}>
                    <TextField
                      label="Unit Price"
                      value={li.unit_price}
                      onChangeText={(v) => updateItem(idx, 'unit_price', v)}
                      keyboardType="decimal-pad"
                      placeholder="0"
                    />
                  </View>
                </View>
                <TextField
                  label="HSN/SAC"
                  value={li.hsn_sac}
                  onChangeText={(v) => updateItem(idx, 'hsn_sac', v)}
                  placeholder="Optional code"
                />
                <View style={st.lineItemTotal}>
                  <Text style={st.lineItemTotalLabel}>Line total</Text>
                  <Text style={st.lineItemTotalValue}>
                    {formatINR(
                      (Number(li.quantity) || 1) * (Number(li.unit_price) || 0),
                    )}
                  </Text>
                </View>
              </View>
            ))}
          </Card>

          {/* ── Totals summary ── */}
          <Card style={st.totalsCard}>
            <View style={st.totalsRow}>
              <Text style={st.totalsLabel}>Subtotal</Text>
              <Text style={st.totalsValue}>{formatINR(totals.subtotal)}</Text>
            </View>
            <View style={st.totalsRow}>
              <Text style={st.totalsLabel}>GST ({gstRate || 0}%)</Text>
              <Text style={st.totalsValue}>{formatINR(totals.gst_amount)}</Text>
            </View>
            <View style={[st.totalsRow, st.totalsFinal]}>
              <Text style={st.totalsGrandLabel}>Total</Text>
              <Text style={st.totalsGrandValue}>{formatINR(totals.total_amount)}</Text>
            </View>
          </Card>
        </ScrollView>

        <SaveBar
          onSave={handleSave}
          saving={saving}
          label={isEditing ? 'Update Draft' : 'Save as Draft'}
        />
      </FormKAV>

      <ProjectPickerModal
        visible={showProjPicker}
        onClose={() => setShowProjPicker(false)}
        onSelect={handleProjectSelect}
      />
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing['3xl'], gap: spacing.md },

  // Modal
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing['3xl'],
    paddingBottom: spacing.md,
  },
  modalTitle: { ...type.h1, color: colors.ink },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  empty: { ...type.body, color: colors.muted, textAlign: 'center', marginTop: spacing['3xl'] },

  // Project row
  projRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  projSelected: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 4,
  },
  projIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  projJobNo: { fontSize: 13, fontWeight: '800', color: colors.ink },
  projCust: { fontSize: 11, color: colors.muted, marginTop: 1 },
  selectProjectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
    paddingHorizontal: spacing.md,
  },
  selectProjectText: { fontSize: 13, fontWeight: '600', color: colors.muted },

  // Sections
  sectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.faint,
    letterSpacing: 1.2,
    marginBottom: spacing.sm,
  },

  // Milestones
  milestoneHint: { fontSize: 11, color: colors.muted, marginBottom: spacing.md },
  msRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 10,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    marginBottom: 4,
  },
  msRowActive: {
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  msRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  msRadioActive: { borderColor: '#2563eb' },
  msRadioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#2563eb' },
  msName: { fontSize: 12, fontWeight: '700', color: colors.muted },
  msMeta: { fontSize: 10, color: colors.faint, marginTop: 2 },
  msBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  msBadgeText: { fontSize: 9, fontWeight: '800', color: colors.muted },

  // Line items
  lineItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  addItemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.ink,
    paddingHorizontal: 12,
    height: 30,
    borderRadius: radius.full,
  },
  addItemText: { color: colors.onInk, fontSize: 11, fontWeight: '700' },
  lineItemCard: {
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: colors.surfaceSunken,
  },
  lineItemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  lineItemIdx: { fontSize: 10, fontWeight: '800', color: colors.faint, letterSpacing: 1 },
  lineItemRow: { flexDirection: 'row', gap: spacing.sm },
  lineItemTotal: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
  },
  lineItemTotalLabel: { fontSize: 11, fontWeight: '600', color: colors.muted },
  lineItemTotalValue: { fontSize: 13, fontWeight: '800', color: colors.ink },

  // Totals
  totalsCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  totalsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  totalsLabel: { fontSize: 12, fontWeight: '600', color: colors.muted },
  totalsValue: { fontSize: 13, fontWeight: '700', color: colors.ink },
  totalsFinal: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: 4,
    paddingTop: 12,
  },
  totalsGrandLabel: { fontSize: 14, fontWeight: '800', color: colors.ink },
  totalsGrandValue: { fontSize: 18, fontWeight: '800', color: colors.ink },
});
