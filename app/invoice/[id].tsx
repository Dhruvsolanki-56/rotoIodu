import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Modal, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CheckCircle2, XCircle, Plus, IndianRupee, X, Edit2, Trash2, Download } from 'lucide-react-native';
import { financeService } from '../../src/api/services';
import { openInvoicePdf } from '../../src/lib/files';
import { useAuth } from '../../src/auth/AuthContext';
import type { InvoiceWithDetails } from '../../src/types';
import { colors, radius, spacing, type } from '../../src/theme';
import { DetailHeader } from '../../src/components/DetailHeader';
import { Card, Badge, Loading, Row, Divider } from '../../src/components/ui';
import { TextField, DateField, SaveBar, FormKAV } from '../../src/components/form';
import { formatINRFull, formatINR, formatDate, formatDateShort } from '../../src/lib/format';

const statusStyle = (s: string) =>
  s === 'finalized'
    ? { label: 'Finalized', fg: colors.win, bg: colors.winSoft }
    : s === 'cancelled'
      ? { label: 'Cancelled', fg: colors.lose, bg: colors.loseSoft }
      : { label: 'Draft', fg: colors.muted, bg: colors.surfaceAlt };

export default function InvoiceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { hasPermission } = useAuth();
  const [inv, setInv] = useState<InvoiceWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [showPay, setShowPay] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await financeService.getInvoice(Number(id));
      setInv(data || null);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to load invoice');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const canManage = hasPermission('manage_invoices');
  const canPay = hasPermission('record_payments');

  const finalize = () => {
    Alert.alert('Finalize invoice', 'Finalize this invoice? It can no longer be edited.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Finalize',
        onPress: async () => {
          setBusy(true);
          try {
            setInv(await financeService.finalize(Number(id)));
          } catch (e: any) {
            Alert.alert('Failed', e?.message || 'Could not finalize');
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const cancel = () => {
    Alert.alert('Cancel invoice', 'Cancel this invoice?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes, cancel',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            setInv(await financeService.cancel(Number(id)));
          } catch (e: any) {
            Alert.alert('Failed', e?.message || 'Could not cancel');
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const deleteDraft = () => {
    Alert.alert('Delete draft', 'This will permanently remove this draft invoice.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await financeService.deleteInvoice(Number(id));
            router.back();
          } catch (e: any) {
            Alert.alert('Failed', e?.message || 'Could not delete draft');
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.safe}>
        <DetailHeader title="Invoice" />
        <Loading label="Loading invoice…" />
      </View>
    );
  }
  if (!inv) {
    return (
      <View style={styles.safe}>
        <DetailHeader title="Invoice" />
        <Text style={styles.notFound}>Invoice not found.</Text>
      </View>
    );
  }

  const st = statusStyle(inv.status);
  const customer = inv.project?.customer?.name || inv.project?.deal?.customer?.name || 'Customer';

  return (
    <View style={styles.safe}>
      <DetailHeader
        title={inv.invoice_number || `Draft #${inv.id}`}
        subtitle={customer}
        right={<Badge label={st.label} fg={st.fg} bg={st.bg} />}
      />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Card style={styles.hero}>
          <Text style={styles.heroLabel}>Total Amount</Text>
          <Text style={styles.heroValue}>{formatINRFull(inv.total_amount)}</Text>
          <View style={styles.heroSplit}>
            <View style={styles.heroStat}>
              <Text style={[styles.heroStatVal, { color: colors.win }]}>{formatINR(inv.amount_paid)}</Text>
              <Text style={styles.heroStatLabel}>Paid</Text>
            </View>
            <View style={styles.heroStat}>
              <Text style={[styles.heroStatVal, { color: colors.pending }]}>{formatINR(inv.amount_outstanding)}</Text>
              <Text style={styles.heroStatLabel}>Outstanding</Text>
            </View>
          </View>
        </Card>

        <Card>
          <Text style={styles.cardTitle}>Details</Text>
          <Row label="Invoice Date" value={formatDate(inv.invoice_date)} />
          <Divider />
          <Row label="Due Date" value={formatDate(inv.due_date)} />
          <Divider />
          <Row label="Subtotal" value={formatINRFull(inv.subtotal)} />
          <Divider />
          <Row label={`GST (${inv.gst_rate}%)`} value={formatINRFull(inv.gst_amount)} />
          {inv.billing_stage_label ? (
            <>
              <Divider />
              <Row label="Stage" value={inv.billing_stage_label} />
            </>
          ) : null}
        </Card>

        {inv.line_items && inv.line_items.length > 0 && (
          <Card>
            <Text style={styles.cardTitle}>Line Items</Text>
            {inv.line_items.map((li) => (
              <View key={li.id} style={styles.lineItem}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.liDesc} numberOfLines={2}>{li.description}</Text>
                  <Text style={styles.liMeta}>
                    {li.quantity} {li.unit || ''} × {formatINR(li.unit_price)}
                  </Text>
                </View>
                <Text style={styles.liAmount}>{formatINR(li.amount)}</Text>
              </View>
            ))}
          </Card>
        )}

        <Card>
          <View style={styles.payHeader}>
            <Text style={styles.cardTitle}>Payments</Text>
            {canPay && inv.status !== 'cancelled' && inv.amount_outstanding > 0 ? (
              <Pressable onPress={() => setShowPay(true)} style={styles.payAddBtn}>
                <Plus size={14} color={colors.onInk} />
                <Text style={styles.payAddText}>Record</Text>
              </Pressable>
            ) : null}
          </View>
          {!inv.payments || inv.payments.length === 0 ? (
            <Text style={styles.empty}>No payments recorded.</Text>
          ) : (
            inv.payments.map((p) => (
              <View key={p.id} style={styles.payRow}>
                <View style={styles.payIcon}>
                  <IndianRupee size={15} color={colors.win} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.payAmount}>{formatINRFull(p.amount)}</Text>
                  <Text style={styles.payMeta}>
                    {formatDateShort(p.payment_date || p.created_at)}
                    {p.payment_mode ? ` · ${p.payment_mode}` : ''}
                    {p.utr_number ? ` · ${p.utr_number}` : ''}
                  </Text>
                </View>
              </View>
            ))
          )}
        </Card>

        {/* Status actions */}
        {canManage && inv.status === 'draft' && (
          <View style={{ gap: spacing.sm }}>
            {/* Edit + Delete row */}
            <View style={styles.actionRow}>
              <Pressable
                onPress={() =>
                  router.push(`/invoice/create?invoiceId=${inv.id}&projectId=${inv.project_id}`)
                }
                disabled={busy}
                style={[styles.actionBtn, { backgroundColor: '#eff6ff', borderWidth: 1, borderColor: '#bfdbfe' }]}
              >
                <Edit2 size={16} color="#2563eb" />
                <Text style={[styles.actionText, { color: '#2563eb' }]}>Edit Draft</Text>
              </Pressable>
              <Pressable
                onPress={deleteDraft}
                disabled={busy}
                style={[styles.actionBtn, { backgroundColor: colors.loseSoft }]}
              >
                <Trash2 size={16} color={colors.lose} />
                <Text style={[styles.actionText, { color: colors.lose }]}>Delete</Text>
              </Pressable>
            </View>
            {/* Finalize + Cancel row */}
            <View style={styles.actionRow}>
              <Pressable onPress={finalize} disabled={busy} style={[styles.actionBtn, { backgroundColor: colors.winSoft }]}>
                <CheckCircle2 size={16} color={colors.win} />
                <Text style={[styles.actionText, { color: colors.win }]}>Finalize</Text>
              </Pressable>
              <Pressable onPress={cancel} disabled={busy} style={[styles.actionBtn, { backgroundColor: colors.loseSoft }]}>
                <XCircle size={16} color={colors.lose} />
                <Text style={[styles.actionText, { color: colors.lose }]}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Download PDF */}
        {hasPermission('generate_pdfs') && inv.status !== 'draft' && (
          <Pressable
            onPress={async () => {
              try {
                await openInvoicePdf(inv.id, inv.invoice_number);
              } catch (e: any) {
                Alert.alert('PDF failed', e?.message || 'Could not generate PDF');
              }
            }}
            style={[styles.actionBtn, { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }]}
          >
            <Download size={16} color={colors.ink} />
            <Text style={[styles.actionText, { color: colors.ink }]}>Download PDF</Text>
          </Pressable>
        )}
      </ScrollView>

      <PaymentModal
        visible={showPay}
        outstanding={inv.amount_outstanding}
        onClose={() => setShowPay(false)}
        onSaved={() => {
          setShowPay(false);
          load();
        }}
        invoiceId={inv.id}
      />
    </View>
  );
}

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const PaymentModal: React.FC<{
  visible: boolean;
  invoiceId: number;
  outstanding: number;
  onClose: () => void;
  onSaved: () => void;
}> = ({ visible, invoiceId, outstanding, onClose, onSaved }) => {
  const [amount, setAmount] = useState('');
  const [payDate, setPayDate] = useState(todayIso());
  const [mode, setMode] = useState('');
  const [utr, setUtr] = useState('');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    if (visible) {
      setAmount(String(Math.round(outstanding)));
      setPayDate(todayIso());
      setMode('');
      setUtr('');
      setRemarks('');
    }
  }, [visible, outstanding]);

  const save = async () => {
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      Alert.alert('Invalid amount', 'Enter a payment amount greater than zero.');
      return;
    }
    setSaving(true);
    try {
      await financeService.recordPayment(invoiceId, {
        amount: amt,
        payment_date: payDate,
        payment_mode: mode || undefined,
        utr_number: utr || undefined,
        remarks: remarks || undefined,
      });
      onSaved();
    } catch (e: any) {
      Alert.alert('Failed', e?.message || 'Could not record payment');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.safe}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Record Payment</Text>
          <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
            <X size={20} color={colors.muted} />
          </Pressable>
        </View>
        <FormKAV>
          <ScrollView contentContainerStyle={styles.modalForm} keyboardShouldPersistTaps="handled">
            <TextField label="Amount (₹)" required value={amount} onChangeText={setAmount} keyboardType="numeric" />
            <DateField label="Payment Date" value={payDate} onChange={setPayDate} />
            <TextField label="Payment Mode" value={mode} onChangeText={setMode} placeholder="NEFT / UPI / Cheque…" />
            <TextField label="UTR / Reference" value={utr} onChangeText={setUtr} placeholder="—" />
            <TextField label="Remarks" value={remarks} onChangeText={setRemarks} placeholder="Optional" multiline />
          </ScrollView>
          <SaveBar onSave={save} saving={saving} label="Record Payment" />
        </FormKAV>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing['3xl'], gap: spacing.md },
  notFound: { ...type.body, color: colors.muted, textAlign: 'center', marginTop: spacing['3xl'] },
  hero: { alignItems: 'center', gap: 4, paddingVertical: spacing.xl },
  heroLabel: { ...type.label, color: colors.faint },
  heroValue: { fontSize: 30, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
  heroSplit: { flexDirection: 'row', width: '100%', marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.borderSoft },
  heroStat: { flex: 1, alignItems: 'center', gap: 3 },
  heroStatVal: { ...type.bodyStrong, fontSize: 16 },
  heroStatLabel: { ...type.label, color: colors.faint },
  cardTitle: { ...type.h3, color: colors.ink, marginBottom: spacing.md },
  lineItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  liDesc: { ...type.bodyStrong, color: colors.ink, fontSize: 13 },
  liMeta: { ...type.small, color: colors.muted, marginTop: 2 },
  liAmount: { ...type.bodyStrong, color: colors.ink },
  payHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  payAddBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.ink, paddingHorizontal: 12, height: 32, borderRadius: radius.full },
  payAddText: { color: colors.onInk, fontSize: 12, fontWeight: '700' },
  empty: { ...type.small, color: colors.muted, textAlign: 'center', paddingVertical: spacing.md },
  payRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  payIcon: { width: 34, height: 34, borderRadius: radius.md, backgroundColor: colors.winSoft, alignItems: 'center', justifyContent: 'center' },
  payAmount: { ...type.bodyStrong, color: colors.ink },
  payMeta: { ...type.small, color: colors.muted, marginTop: 1 },
  actionRow: { flexDirection: 'row', gap: spacing.sm },
  actionBtn: { flex: 1, height: 48, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  actionText: { fontSize: 14, fontWeight: '700' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingTop: spacing['3xl'], paddingBottom: spacing.md },
  modalTitle: { ...type.h1, color: colors.ink },
  closeBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  modalForm: { padding: spacing.lg, gap: spacing.lg },
});
