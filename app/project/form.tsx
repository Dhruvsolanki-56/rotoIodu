import React, { useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { projectService, customerService } from '../../src/api/services';
import { colors, spacing } from '../../src/theme';
import { DetailHeader } from '../../src/components/DetailHeader';
import { TextField, SelectField, SaveBar, FormKAV, Option } from '../../src/components/form';

export default function ProjectFormScreen() {
  const router = useRouter();
  const [customer, setCustomer] = useState<Option | null>(null);
  const [jobNo, setJobNo] = useState('');
  const [deal, setDeal] = useState<Option | null>(null);
  const [saving, setSaving] = useState(false);

  const loadCustomers = useCallback(async (q: string): Promise<Option[]> => {
    const res = await customerService.list({ search: q || undefined, limit: 25 });
    return (res.items || []).map((c) => ({ label: c.name, value: c.id, sub: c.customer_type || undefined }));
  }, []);

  const loadWinDeals = useCallback(async (q: string): Promise<Option[]> => {
    if (!customer) return [];
    const res = await projectService.winDeals(Number(customer.value));
    const items = res.items || [];
    const lower = q.toLowerCase();
    return items
      .filter((d) => String(d.offer_no).toLowerCase().includes(lower))
      .map((d) => ({ label: `Offer #${d.offer_no}`, value: d.id, sub: d.plant?.name || undefined }));
  }, [customer]);

  const save = async () => {
    if (!customer) { Alert.alert('Customer required', 'Please select a customer.'); return; }
    if (!jobNo.trim() || Number.isNaN(Number(jobNo))) { Alert.alert('Job number required', 'Enter a numeric job number.'); return; }
    setSaving(true);
    try {
      await projectService.create({
        customer_id: Number(customer.value),
        job_no: Number(jobNo),
        deal_id: deal ? Number(deal.value) : null,
      });
      router.back();
    } catch (e: any) {
      Alert.alert('Create failed', e?.message || 'Could not create project');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.safe}>
      <DetailHeader title="New Project" />
      <FormKAV>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <SelectField
            label="Customer"
            required
            display={customer?.label}
            loadOptions={loadCustomers}
            onSelect={(o) => { setCustomer(o); setDeal(null); }}
            placeholder="Search customer…"
          />
          <TextField label="Job Number" required value={jobNo} onChangeText={setJobNo} keyboardType="numeric" placeholder="e.g. 1024" />
          <SelectField
            label="Link WIN Deal (optional)"
            display={deal?.label}
            loadOptions={loadWinDeals}
            onSelect={setDeal}
            allowClear
            onClear={() => setDeal(null)}
            placeholder={customer ? 'Select a won deal…' : 'Pick a customer first'}
          />
        </ScrollView>
        <SaveBar onSave={save} saving={saving} label="Create Project" />
      </FormKAV>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.lg },
});
