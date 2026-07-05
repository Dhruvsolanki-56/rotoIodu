import React, { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { productionService, masterService } from '../../src/api/services';
import { colors, spacing } from '../../src/theme';
import { DetailHeader } from '../../src/components/DetailHeader';
import { TextField, SelectField, SaveBar, FormKAV, Option } from '../../src/components/form';

function asArray<T>(res: T[] | { items: T[] }): T[] {
  return Array.isArray(res) ? res : (res as any).items || [];
}

export default function ProductionFormScreen() {
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const router = useRouter();

  const [tag, setTag] = useState<Option | null>(null);
  const [system, setSystem] = useState<Option | null>(null);
  const [discipline, setDiscipline] = useState<Option | null>(null);
  const [weight, setWeight] = useState('');
  const [value, setValue] = useState('');
  const [location, setLocation] = useState('');
  const [remarks, setRemarks] = useState('');
  const [systems, setSystems] = useState<Option[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    productionService
      .systems(Number(projectId))
      .then((rows) => setSystems((rows || []).map((s: any) => ({ label: s.system_name, value: s.id }))))
      .catch(() => {});
  }, [projectId]);

  const loadTags = useCallback(async (q: string): Promise<Option[]> => {
    const res = await masterService.tags(q);
    return asArray(res).map((t: any) => ({ label: t.tag_no, value: t.id, sub: t.tag_name }));
  }, []);
  const loadDisciplines = useCallback(async (q: string): Promise<Option[]> => {
    const res = await masterService.disciplines();
    const lower = q.toLowerCase();
    return res.filter((d) => d.name.toLowerCase().includes(lower)).map((d) => ({ label: d.name, value: d.id }));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await productionService.createItem(Number(projectId), {
        tag_registry_id: tag?.value ?? null,
        project_system_id: system?.value ?? null,
        discipline_id: discipline?.value ?? null,
        weight_kg: weight ? Number(weight) : null,
        value_inr: value ? Number(value) : null,
        location: location || null,
        remarks: remarks || null,
      });
      router.back();
    } catch (e: any) {
      Alert.alert('Create failed', e?.message || 'Could not create production item');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.safe}>
      <DetailHeader title="New Production Item" />
      <FormKAV>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <SelectField label="Tag" display={tag?.label} loadOptions={loadTags} onSelect={setTag} allowClear onClear={() => setTag(null)} placeholder="Search tag…" />
          <SelectField label="System" display={system?.label} options={systems} onSelect={setSystem} allowClear onClear={() => setSystem(null)} placeholder="Select system…" />
          <SelectField label="Discipline" display={discipline?.label} loadOptions={loadDisciplines} onSelect={setDiscipline} allowClear onClear={() => setDiscipline(null)} placeholder="Select discipline…" />
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <View style={{ flex: 1 }}><TextField label="Weight (kg)" value={weight} onChangeText={setWeight} keyboardType="numeric" placeholder="—" /></View>
            <View style={{ flex: 1 }}><TextField label="Value (₹)" value={value} onChangeText={setValue} keyboardType="numeric" placeholder="—" /></View>
          </View>
          <TextField label="Location" value={location} onChangeText={setLocation} placeholder="—" />
          <TextField label="Remarks" value={remarks} onChangeText={setRemarks} placeholder="Optional notes…" multiline />
        </ScrollView>
        <SaveBar onSave={save} saving={saving} label="Create Item" />
      </FormKAV>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.lg },
});
