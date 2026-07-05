import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Plus, Trash2, Milestone as MilestoneIcon } from 'lucide-react-native';
import { financeService } from '../../src/api/services';
import { colors, radius, spacing, type } from '../../src/theme';
import { DetailHeader } from '../../src/components/DetailHeader';
import { Card, Loading } from '../../src/components/ui';
import { TextField, DateField, SaveBar, FormKAV } from '../../src/components/form';

interface MRow {
  stage_name: string;
  percentage: string;
  amount: string;
  due_days: string;
}

export default function CommercialScreen() {
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [poNumber, setPoNumber] = useState('');
  const [poDate, setPoDate] = useState<string | null>(null);
  const [poAmount, setPoAmount] = useState('');
  const [gstRate, setGstRate] = useState('18');
  const [billingTerms, setBillingTerms] = useState('');
  const [milestones, setMilestones] = useState<MRow[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const c = await financeService.getProjectCommercial(Number(projectId));
        if (c) {
          setPoNumber(c.po_number || '');
          setPoDate(c.po_date || null);
          setPoAmount(c.po_amount != null ? String(c.po_amount) : '');
          setGstRate(c.gst_rate != null ? String(c.gst_rate) : '18');
          setBillingTerms(c.billing_terms || '');
          setMilestones(
            (c.milestones || []).map((m: any) => ({
              stage_name: m.stage_name || '',
              percentage: m.percentage != null ? String(m.percentage) : '',
              amount: m.amount != null ? String(m.amount) : '',
              due_days: m.due_days != null ? String(m.due_days) : '30',
            })),
          );
        }
      } catch {
        /* no commercial yet — start blank */
      } finally {
        setLoading(false);
      }
    })();
  }, [projectId]);

  const addMilestone = () => setMilestones((p) => [...p, { stage_name: '', percentage: '', amount: '', due_days: '30' }]);
  const updateMilestone = (i: number, key: keyof MRow, val: string) =>
    setMilestones((p) => p.map((m, idx) => (idx === i ? { ...m, [key]: val } : m)));
  const removeMilestone = (i: number) => setMilestones((p) => p.filter((_, idx) => idx !== i));

  const save = async () => {
    setSaving(true);
    try {
      await financeService.saveProjectCommercial(Number(projectId), {
        po_number: poNumber || null,
        po_date: poDate || null,
        po_amount: poAmount ? Number(poAmount) : null,
        gst_rate: gstRate ? Number(gstRate) : 18,
        billing_terms: billingTerms || null,
        milestones: milestones
          .filter((m) => m.stage_name.trim())
          .map((m, idx) => ({
            stage_name: m.stage_name.trim(),
            percentage: m.percentage ? Number(m.percentage) : 0,
            amount: m.amount ? Number(m.amount) : 0,
            due_days: m.due_days ? Number(m.due_days) : 30,
            display_order: idx,
          })),
      });
      Alert.alert('Saved', 'Commercial terms updated.');
      router.back();
    } catch (e: any) {
      Alert.alert('Save failed', e?.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.safe}>
        <DetailHeader title="Commercials" />
        <Loading label="Loading…" />
      </View>
    );
  }

  return (
    <View style={styles.safe}>
      <DetailHeader title="Commercials" subtitle="PO & billing milestones" />
      <FormKAV>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Card>
            <Text style={styles.cardTitle}>Purchase Order</Text>
            <View style={{ gap: spacing.lg }}>
              <TextField label="PO Number" value={poNumber} onChangeText={setPoNumber} placeholder="—" />
              <View style={{ flexDirection: 'row', gap: spacing.md }}>
                <View style={{ flex: 1 }}><DateField label="PO Date" value={poDate} onChange={setPoDate} placeholder="—" /></View>
                <View style={{ flex: 1 }}><TextField label="GST %" value={gstRate} onChangeText={setGstRate} keyboardType="numeric" /></View>
              </View>
              <TextField label="PO Amount (₹)" value={poAmount} onChangeText={setPoAmount} keyboardType="numeric" placeholder="0" />
              <TextField label="Billing Terms" value={billingTerms} onChangeText={setBillingTerms} placeholder="Optional" multiline />
            </View>
          </Card>

          <Card>
            <View style={styles.msHeader}>
              <View style={styles.msTitleWrap}>
                <MilestoneIcon size={16} color={colors.muted} />
                <Text style={styles.cardTitle}>Billing Milestones</Text>
              </View>
              <Pressable onPress={addMilestone} style={styles.addBtn}>
                <Plus size={14} color={colors.onInk} />
                <Text style={styles.addText}>Add</Text>
              </Pressable>
            </View>
            {milestones.length === 0 ? (
              <Text style={styles.empty}>No milestones. Add stages like Advance, On Delivery, etc.</Text>
            ) : (
              milestones.map((m, i) => (
                <View key={i} style={styles.msRow}>
                  <View style={{ flex: 1, gap: spacing.sm }}>
                    <TextField label={`Stage ${i + 1}`} value={m.stage_name} onChangeText={(v) => updateMilestone(i, 'stage_name', v)} placeholder="e.g. Advance" />
                    <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                      <View style={{ flex: 1 }}><TextField label="%" value={m.percentage} onChangeText={(v) => updateMilestone(i, 'percentage', v)} keyboardType="numeric" /></View>
                      <View style={{ flex: 1 }}><TextField label="Amount" value={m.amount} onChangeText={(v) => updateMilestone(i, 'amount', v)} keyboardType="numeric" /></View>
                      <View style={{ flex: 1 }}><TextField label="Due days" value={m.due_days} onChangeText={(v) => updateMilestone(i, 'due_days', v)} keyboardType="numeric" /></View>
                    </View>
                  </View>
                  <Pressable onPress={() => removeMilestone(i)} hitSlop={6} style={styles.delBtn}>
                    <Trash2 size={15} color={colors.lose} />
                  </Pressable>
                </View>
              ))
            )}
          </Card>
        </ScrollView>
        <SaveBar onSave={save} saving={saving} label="Save Commercials" />
      </FormKAV>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  cardTitle: { ...type.h3, color: colors.ink, marginBottom: spacing.sm },
  msHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  msTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.ink, paddingHorizontal: 12, height: 32, borderRadius: radius.full },
  addText: { color: colors.onInk, fontSize: 12, fontWeight: '700' },
  empty: { ...type.small, color: colors.muted, paddingVertical: spacing.sm },
  msRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.borderSoft },
  delBtn: { width: 34, height: 34, borderRadius: radius.md, backgroundColor: colors.loseSoft, alignItems: 'center', justifyContent: 'center', marginTop: 22 },
});
