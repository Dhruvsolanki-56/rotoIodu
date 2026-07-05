import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { customerService } from '../../src/api/services';
import { colors, spacing } from '../../src/theme';
import { DetailHeader } from '../../src/components/DetailHeader';
import { Loading } from '../../src/components/ui';
import { TextField, SelectField, SwitchRow, SaveBar, FormKAV, Option } from '../../src/components/form';

export default function CustomerFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;
  const router = useRouter();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [type, setType] = useState<Option | null>(null);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [gst, setGst] = useState('');
  const [area, setArea] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [active, setActive] = useState(true);

  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      try {
        const c = await customerService.get(Number(id));
        setName(c.name);
        if (c.customer_type) setType({ label: c.customer_type, value: c.customer_type });
        setPhone(c.phone || '');
        setEmail(c.email || '');
        setGst(c.gst_no || '');
        setArea(c.location?.area || '');
        setCity(c.location?.city || '');
        setState(c.location?.state || '');
        setActive(c.is_active);
      } catch (e: any) {
        Alert.alert('Error', e?.message || 'Failed to load customer');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isEdit]);

  const loadTypes = useCallback(async (q: string): Promise<Option[]> => {
    const types = await customerService.types().catch(() => []);
    const lower = q.toLowerCase();
    const filtered = types.filter((t) => t.toLowerCase().includes(lower));
    // allow free text entry as the first option when typing something new
    const opts: Option[] = filtered.map((t) => ({ label: t, value: t }));
    if (q && !types.some((t) => t.toLowerCase() === lower)) {
      opts.unshift({ label: `Use "${q}"`, value: q });
    }
    return opts;
  }, []);

  const save = async () => {
    if (!name.trim()) {
      Alert.alert('Name required', 'Please enter a customer name.');
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        name: name.trim(),
        customer_type: type?.value || null,
        phone: phone || null,
        email: email || null,
        gst_no: gst || null,
        area: area || null,
        city: city || null,
        state: state || null,
        is_active: active,
      };
      if (isEdit) await customerService.update(Number(id), payload);
      else await customerService.create(payload);
      router.back();
    } catch (e: any) {
      Alert.alert('Save failed', e?.message || 'Could not save the customer');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.safe}>
        <DetailHeader title="Edit Customer" />
        <Loading label="Loading…" />
      </View>
    );
  }

  return (
    <View style={styles.safe}>
      <DetailHeader title={isEdit ? 'Edit Customer' : 'New Customer'} />
      <FormKAV>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <TextField label="Name" required value={name} onChangeText={setName} placeholder="Customer name" />
          <SelectField
            label="Customer Type"
            display={type?.label?.replace(/^Use "|"$/g, '')}
            loadOptions={loadTypes}
            onSelect={(o) => setType({ label: String(o.value), value: o.value })}
            allowClear
            onClear={() => setType(null)}
            placeholder="Select or type…"
          />
          <View style={styles.grid}>
            <View style={{ flex: 1 }}>
              <TextField label="Phone" value={phone} onChangeText={setPhone} placeholder="—" keyboardType="phone-pad" />
            </View>
            <View style={{ flex: 1 }}>
              <TextField label="GST No." value={gst} onChangeText={setGst} placeholder="—" autoCapitalize="characters" />
            </View>
          </View>
          <TextField label="Email" value={email} onChangeText={setEmail} placeholder="—" keyboardType="email-address" autoCapitalize="none" />
          <TextField label="Area" value={area} onChangeText={setArea} placeholder="—" />
          <View style={styles.grid}>
            <View style={{ flex: 1 }}>
              <TextField label="City" value={city} onChangeText={setCity} placeholder="—" />
            </View>
            <View style={{ flex: 1 }}>
              <TextField label="State" value={state} onChangeText={setState} placeholder="—" />
            </View>
          </View>
          <SwitchRow label="Active" value={active} onValueChange={setActive} hint="Inactive customers are hidden from active lists." />
        </ScrollView>
        <SaveBar onSave={save} saving={saving} label={isEdit ? 'Save Changes' : 'Create Customer'} />
      </FormKAV>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.lg },
  grid: { flexDirection: 'row', gap: spacing.md },
});
