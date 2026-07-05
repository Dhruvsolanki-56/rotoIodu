import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Pressable, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { financeService } from '../src/api/services';
import { useAuth } from '../src/auth/AuthContext';
import type { FinanceSummary, InvoiceWithDetails } from '../src/types';
import { colors, radius, spacing, type, shadow } from '../src/theme';
import { DetailHeader } from '../src/components/DetailHeader';
import { Card, Loading, Badge, EmptyState } from '../src/components/ui';
import { DonutChart, Legend } from '../src/components/charts';
import { formatINR, formatINRFull, formatDateShort } from '../src/lib/format';
import { toCSV, shareCSV } from '../src/lib/files';
import { FileText, Plus, Download } from 'lucide-react-native';

function asArray<T>(res: T[] | { items: T[] }): T[] {
  return Array.isArray(res) ? res : res.items || [];
}

const invoiceStatusStyle = (status: string) => {
  switch (status) {
    case 'finalized':
      return { label: 'Finalized', fg: colors.win, bg: colors.winSoft };
    case 'cancelled':
      return { label: 'Cancelled', fg: colors.lose, bg: colors.loseSoft };
    default:
      return { label: 'Draft', fg: colors.muted, bg: colors.surfaceAlt };
  }
};

export default function FinanceScreen() {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [invoices, setInvoices] = useState<InvoiceWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);

  const exportInvoices = async () => {
    setExporting(true);
    try {
      const res = await financeService.invoices({ limit: 2000 });
      const list = asArray(res as any) as InvoiceWithDetails[];
      if (list.length === 0) {
        Alert.alert('Nothing to export', 'No invoices to export.');
        return;
      }
      const rows = list.map((inv: InvoiceWithDetails) => ({
        invoice_number: inv.invoice_number || `DRAFT-${inv.id}`,
        date: inv.invoice_date || '',
        customer: inv.project?.customer?.name || inv.project?.deal?.customer?.name || '',
        job_no: inv.project?.job_no ?? '',
        status: inv.status,
        subtotal: inv.subtotal,
        gst: inv.gst_amount,
        total: inv.total_amount,
        paid: inv.amount_paid,
        outstanding: inv.amount_outstanding,
      }));
      await shareCSV(`invoices-${new Date().toISOString().slice(0, 10)}.csv`, toCSV(rows));
    } catch (e: any) {
      Alert.alert('Export failed', e?.message || 'Could not export invoices');
    } finally {
      setExporting(false);
    }
  };

  const load = useCallback(async () => {
    try {
      const [s, inv] = await Promise.all([
        financeService.summary().catch(() => null),
        financeService.invoices({ limit: 30 }).catch(() => []),
      ]);
      if (s) setSummary(s);
      setInvoices(asArray(inv as any));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const segments = summary
    ? [
        { label: 'Paid', value: summary.total_paid, color: colors.accent.emerald },
        { label: 'Outstanding', value: summary.total_outstanding - summary.overdue_amount, color: colors.accent.amber },
        { label: 'Overdue', value: summary.overdue_amount, color: colors.accent.rose },
      ]
    : [];

  return (
    <View style={styles.safe}>
      <DetailHeader
        title="Finance"
        subtitle="Invoices & payments"
        right={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            {hasPermission('export_data') ? (
              <Pressable onPress={exportInvoices} disabled={exporting} style={styles.exportBtn} hitSlop={6}>
                {exporting ? <ActivityIndicator size="small" color={colors.inkSoft} /> : <Download size={17} color={colors.inkSoft} />}
              </Pressable>
            ) : null}
            {hasPermission('manage_invoices') ? (
              <Pressable
                onPress={() => router.push('/invoice/create')}
                style={({ pressed }) => [styles.createBtn, pressed && { opacity: 0.7 }]}
              >
                <Plus size={14} color={colors.onInk} />
                <Text style={styles.createBtnText}>New</Text>
              </Pressable>
            ) : null}
          </View>
        }
      />
      {loading ? (
        <Loading label="Loading finance…" />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                load();
              }}
              tintColor={colors.ink}
            />
          }
        >
          {/* Headline */}
          <Card style={styles.hero}>
            <Text style={styles.heroLabel}>Total Invoiced</Text>
            <Text style={styles.heroValue}>{formatINRFull(summary?.total_invoiced)}</Text>
            <View style={styles.heroSplit}>
              <View style={styles.heroStat}>
                <Text style={[styles.heroStatVal, { color: colors.win }]}>
                  {formatINR(summary?.total_paid)}
                </Text>
                <Text style={styles.heroStatLabel}>Paid</Text>
              </View>
              <View style={styles.heroStat}>
                <Text style={[styles.heroStatVal, { color: colors.pending }]}>
                  {formatINR(summary?.total_outstanding)}
                </Text>
                <Text style={styles.heroStatLabel}>Outstanding</Text>
              </View>
              <View style={styles.heroStat}>
                <Text style={[styles.heroStatVal, { color: colors.lose }]}>
                  {formatINR(summary?.overdue_amount)}
                </Text>
                <Text style={styles.heroStatLabel}>Overdue</Text>
              </View>
            </View>
          </Card>

          {/* Breakdown donut */}
          {summary && summary.total_invoiced > 0 && (
            <Card>
              <Text style={styles.cardTitle}>Collection Breakdown</Text>
              <View style={styles.donutRow}>
                <DonutChart
                  segments={segments}
                  centerLabel={`${Math.round((summary.total_paid / (summary.total_invoiced || 1)) * 100)}%`}
                  centerSub="Collected"
                />
                <View style={{ flex: 1, justifyContent: 'center' }}>
                  <Legend
                    segments={segments.map((s) => ({ ...s, value: Number((s.value / 1e5).toFixed(1)) }))}
                  />
                  <Text style={styles.legendUnit}>values in ₹ Lakhs</Text>
                </View>
              </View>
            </Card>
          )}

          {/* Count chips */}
          {summary && (
            <View style={styles.countRow}>
              <CountChip label="Invoices" value={summary.total_invoices} />
              <CountChip label="Finalized" value={summary.finalized_count} />
              <CountChip label="Drafts" value={summary.draft_count} />
              <CountChip label="Overdue" value={summary.overdue_count} accent={colors.lose} />
            </View>
          )}

          {/* Invoice list */}
          <Text style={styles.sectionTitle}>Recent Invoices</Text>
          {invoices.length === 0 ? (
            <EmptyState
              icon={<FileText size={24} color={colors.faint} />}
              title="No invoices"
            />
          ) : (
            <View style={{ gap: spacing.md }}>
              {invoices.map((inv) => {
                const st = invoiceStatusStyle(inv.status);
                const cust =
                  inv.project?.customer?.name || inv.project?.deal?.customer?.name || 'Customer';
                return (
                  <Pressable key={inv.id} onPress={() => router.push(`/invoice/${inv.id}`)}>
                  <Card style={styles.invoiceRow}>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={styles.invoiceNo} numberOfLines={1}>
                        {inv.invoice_number || `Draft #${inv.id}`}
                      </Text>
                      <Text style={styles.invoiceCust} numberOfLines={1}>
                        {cust}
                        {inv.project ? ` · Job #${inv.project.job_no}` : ''}
                      </Text>
                      <Text style={styles.invoiceDate}>{formatDateShort(inv.invoice_date)}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 5 }}>
                      <Text style={styles.invoiceAmount}>{formatINR(inv.total_amount)}</Text>
                      <Badge label={st.label} fg={st.fg} bg={st.bg} />
                      {inv.amount_outstanding > 0 ? (
                        <Text style={styles.outstanding}>
                          {formatINR(inv.amount_outstanding)} due
                        </Text>
                      ) : null}
                    </View>
                  </Card>
                  </Pressable>
                );
              })}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const CountChip: React.FC<{ label: string; value: number; accent?: string }> = ({
  label,
  value,
  accent,
}) => (
  <View style={styles.countChip}>
    <Text style={[styles.countVal, accent && { color: accent }]}>{value}</Text>
    <Text style={styles.countLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing['3xl'], gap: spacing.md },
  hero: { alignItems: 'center', gap: 6, paddingVertical: spacing.xl },
  heroLabel: { ...type.label, color: colors.faint },
  heroValue: { fontSize: 30, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
  heroSplit: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
  },
  heroStat: { alignItems: 'center', flex: 1, gap: 3 },
  heroStatVal: { ...type.bodyStrong, fontSize: 15 },
  heroStatLabel: { ...type.label, color: colors.faint },
  cardTitle: { ...type.h3, color: colors.ink, marginBottom: spacing.lg },
  donutRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  legendUnit: { ...type.small, color: colors.faint, fontSize: 10, marginTop: 8 },
  countRow: { flexDirection: 'row', gap: spacing.sm },
  countChip: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    paddingVertical: spacing.md,
    alignItems: 'center',
    gap: 2,
    ...shadow.card,
  },
  countVal: { ...type.h3, color: colors.ink },
  countLabel: { ...type.label, color: colors.faint, fontSize: 9 },
  sectionTitle: { ...type.h2, color: colors.ink, marginTop: spacing.sm },
  invoiceRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  invoiceNo: { ...type.bodyStrong, color: colors.ink },
  invoiceCust: { ...type.small, color: colors.muted },
  invoiceDate: { ...type.small, color: colors.faint, fontSize: 11 },
  invoiceAmount: { ...type.bodyStrong, color: colors.ink },
  outstanding: { ...type.small, color: colors.pending, fontSize: 11 },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.ink,
    paddingHorizontal: 14,
    height: 32,
    borderRadius: radius.full,
    ...shadow.card,
  },
  createBtnText: { color: colors.onInk, fontSize: 12, fontWeight: '700' },
  exportBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
});
