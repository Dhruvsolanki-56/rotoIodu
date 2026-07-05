import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { dealService, customerService, userService } from '../../src/api/services';
import { useAuth } from '../../src/auth/AuthContext';
import { colors, radius, spacing, type } from '../../src/theme';
import { DetailHeader } from '../../src/components/DetailHeader';
import { Loading } from '../../src/components/ui';
import {
  TextField,
  SelectField,
  DateField,
  SaveBar,
  FormKAV,
  Option,
} from '../../src/components/form';
import { dealStatusStyle } from '../../src/lib/format';

const STATUSES = ['pending', 'win', 'lose'] as const;

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function DealFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;
  const router = useRouter();
  const { user, hasPermission } = useAuth();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [dealDate, setDealDate] = useState(todayIso());
  const [customer, setCustomer] = useState<Option | null>(null);
  const [assignee, setAssignee] = useState<Option | null>(
    user ? { label: user.full_name, value: user.id } : null,
  );
  const [plant, setPlant] = useState<Option | null>(null);
  const [system, setSystem] = useState<Option | null>(null);
  const [location, setLocation] = useState<Option | null>(null);
  const [capacity, setCapacity] = useState('');
  const [tds, setTds] = useState('');
  const [cod, setCod] = useState('');
  const [evaporation, setEvaporation] = useState('');
  const [value, setValue] = useState('');
  const [status, setStatus] = useState<string>('pending');
  const [remarks, setRemarks] = useState('');

  const canAssignOthers = hasPermission('create_users') || user?.role === 'super_admin' || user?.role === 'admin';

  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      try {
        const d = await dealService.get(Number(id));
        setDealDate(d.deal_date || todayIso());
        if (d.customer) setCustomer({ label: d.customer.name, value: d.customer.id });
        if (d.assigned_user) setAssignee({ label: d.assigned_user.full_name, value: d.assigned_user.id });
        if (d.plant) setPlant({ label: d.plant.name, value: d.plant.id });
        if (d.system) setSystem({ label: d.system.name, value: d.system.id });
        if (d.location) {
          const lbl = [d.location.area, d.location.city, d.location.state].filter(Boolean).join(', ');
          setLocation({ label: lbl || `#${d.location.id}`, value: d.location.id });
        }
        setCapacity(d.capacity || '');
        setTds(d.tds || '');
        setCod(d.cod || '');
        setEvaporation(d.evaporation || '');
        setValue(d.value != null ? String(d.value) : '');
        setStatus(d.status || 'pending');
        setRemarks(d.remarks || '');
      } catch (e: any) {
        Alert.alert('Error', e?.message || 'Failed to load deal');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isEdit]);

  const loadCustomers = useCallback(async (q: string): Promise<Option[]> => {
    const res = await customerService.list({ search: q || undefined, limit: 25 });
    return (res.items || []).map((c) => ({
      label: c.name,
      value: c.id,
      sub: c.customer_type || undefined,
    }));
  }, []);

  const loadPlants = useCallback(async (q: string): Promise<Option[]> => {
    const res = await dealService.searchPlants(q);
    return (res.items || []).map((p) => ({ label: p.name, value: p.id, sub: p.system?.name }));
  }, []);

  const loadSystems = useCallback(async (q: string): Promise<Option[]> => {
    const res = await dealService.searchSystems(q);
    return (res.items || []).map((s) => ({ label: s.name, value: s.id }));
  }, []);

  const loadLocations = useCallback(async (q: string): Promise<Option[]> => {
    const res = await dealService.searchLocations(q);
    return (res.items || []).map((l) => ({
      label: l.label || [l.area, l.city, l.state].filter(Boolean).join(', '),
      value: l.id,
    }));
  }, []);

  const loadUsers = useCallback(async (q: string): Promise<Option[]> => {
    const users = await userService.list().catch(() => []);
    const lower = q.toLowerCase();
    return users
      .filter((u) => u.is_active && (u.full_name.toLowerCase().includes(lower) || u.username.toLowerCase().includes(lower)))
      .map((u) => ({ label: u.full_name, value: u.id, sub: u.username }));
  }, []);

  const save = async () => {
    if (!customer) {
      Alert.alert('Customer required', 'Please select a customer.');
      return;
    }
    if (!assignee) {
      Alert.alert('Salesperson required', 'Please select a salesperson.');
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        deal_date: dealDate,
        customer_id: customer.value,
        assigned_user_id: assignee.value,
        plant_id: plant?.value ?? null,
        system_id: system?.value ?? null,
        location_id: location?.value ?? null,
        capacity: capacity || null,
        tds: tds || null,
        cod: cod || null,
        evaporation: evaporation || null,
        value: value ? Number(value) : null,
        status,
        remarks: remarks || null,
      };
      if (isEdit) {
        await dealService.update(Number(id), payload);
      } else {
        await dealService.create(payload);
      }
      router.back();
    } catch (e: any) {
      Alert.alert('Save failed', e?.message || 'Could not save the deal');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.safe}>
        <DetailHeader title="Edit Deal" />
        <Loading label="Loading…" />
      </View>
    );
  }

  return (
    <View style={styles.safe}>
      <DetailHeader title={isEdit ? 'Edit Deal' : 'New Deal'} />
      <FormKAV>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <SelectField
            label="Customer"
            required
            display={customer?.label}
            loadOptions={loadCustomers}
            onSelect={setCustomer}
            placeholder="Search customer…"
          />
          <DateField label="Deal Date" required value={dealDate} onChange={setDealDate} />
          <SelectField
            label="Salesperson"
            required
            display={assignee?.label}
            loadOptions={loadUsers}
            onSelect={setAssignee}
            placeholder={canAssignOthers ? 'Select salesperson…' : assignee?.label}
          />
          <SelectField
            label="Plant"
            display={plant?.label}
            loadOptions={loadPlants}
            onSelect={setPlant}
            allowClear
            onClear={() => setPlant(null)}
            placeholder="Search plant…"
          />
          <SelectField
            label="System"
            display={system?.label}
            loadOptions={loadSystems}
            onSelect={setSystem}
            allowClear
            onClear={() => setSystem(null)}
            placeholder="Search system…"
          />
          <SelectField
            label="Location"
            display={location?.label}
            loadOptions={loadLocations}
            onSelect={setLocation}
            allowClear
            onClear={() => setLocation(null)}
            placeholder="Search location…"
          />

          <View style={styles.grid}>
            <View style={{ flex: 1 }}>
              <TextField label="Capacity" value={capacity} onChangeText={setCapacity} placeholder="e.g. 100 KLD" />
            </View>
            <View style={{ flex: 1 }}>
              <TextField label="Value (₹)" value={value} onChangeText={setValue} placeholder="0" keyboardType="numeric" />
            </View>
          </View>
          <View style={styles.grid}>
            <View style={{ flex: 1 }}>
              <TextField label="TDS" value={tds} onChangeText={setTds} placeholder="—" />
            </View>
            <View style={{ flex: 1 }}>
              <TextField label="COD" value={cod} onChangeText={setCod} placeholder="—" />
            </View>
          </View>
          <TextField label="Evaporation" value={evaporation} onChangeText={setEvaporation} placeholder="—" />

          <View style={styles.fieldWrap}>
            <Text style={styles.label}>STATUS</Text>
            <View style={styles.statusRow}>
              {STATUSES.map((s) => {
                const st = dealStatusStyle(s);
                const active = status === s;
                return (
                  <Pressable
                    key={s}
                    onPress={() => setStatus(s)}
                    style={[styles.statusChip, { backgroundColor: active ? st.fg : st.bg }]}
                  >
                    <Text style={[styles.statusChipText, { color: active ? colors.onInk : st.fg }]}>
                      {st.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <TextField label="Remarks" value={remarks} onChangeText={setRemarks} placeholder="Optional notes…" multiline />
        </ScrollView>
        <SaveBar onSave={save} saving={saving} label={isEdit ? 'Save Changes' : 'Create Deal'} />
      </FormKAV>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.lg },
  grid: { flexDirection: 'row', gap: spacing.md },
  fieldWrap: { gap: 7 },
  label: { ...type.label, color: colors.muted, paddingLeft: 2 },
  statusRow: { flexDirection: 'row', gap: spacing.sm },
  statusChip: { flex: 1, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  statusChipText: { fontSize: 13, fontWeight: '700' },
});
