import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { taskService, userService } from '../../src/api/services';
import { colors, radius, spacing, type } from '../../src/theme';
import { DetailHeader } from '../../src/components/DetailHeader';
import { Loading } from '../../src/components/ui';
import { TextField, SelectField, DateField, SaveBar, FormKAV, Option } from '../../src/components/form';

const PRIORITIES = ['low', 'medium', 'high'] as const;
const priorityColor = (p: string) =>
  p === 'high' ? { fg: colors.lose, bg: colors.loseSoft } : p === 'low' ? { fg: colors.muted, bg: colors.surfaceAlt } : { fg: colors.pending, bg: colors.pendingSoft };

export default function TaskFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;
  const router = useRouter();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<string>('medium');
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [assignee, setAssignee] = useState<Option | null>(null);

  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      try {
        const t = await taskService.get(Number(id));
        setTitle(t.title);
        setDescription(t.description || '');
        setPriority(t.priority || 'medium');
        setDueDate(t.due_date || null);
        if (t.assigned_to) setAssignee({ label: t.assigned_to.full_name, value: t.assigned_to.id });
      } catch (e: any) {
        Alert.alert('Error', e?.message || 'Failed to load task');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isEdit]);

  const loadUsers = useCallback(async (q: string): Promise<Option[]> => {
    const users = await userService.list().catch(() => []);
    const lower = q.toLowerCase();
    return users
      .filter((u) => u.is_active && (u.full_name.toLowerCase().includes(lower) || u.username.toLowerCase().includes(lower)))
      .map((u) => ({ label: u.full_name, value: u.id, sub: u.username }));
  }, []);

  const save = async () => {
    if (!title.trim()) {
      Alert.alert('Title required', 'Please enter a task title.');
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        title: title.trim(),
        description: description || null,
        priority,
        due_date: dueDate || null,
        assigned_to_id: assignee?.value ?? null,
      };
      if (isEdit) await taskService.update(Number(id), payload);
      else await taskService.create(payload);
      router.back();
    } catch (e: any) {
      Alert.alert('Save failed', e?.message || 'Could not save the task');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.safe}>
        <DetailHeader title="Edit Task" />
        <Loading label="Loading…" />
      </View>
    );
  }

  return (
    <View style={styles.safe}>
      <DetailHeader title={isEdit ? 'Edit Task' : 'New Task'} />
      <FormKAV>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <TextField label="Title" required value={title} onChangeText={setTitle} placeholder="What needs doing?" />
          <TextField label="Description" value={description} onChangeText={setDescription} placeholder="Details…" multiline />
          <View style={styles.fieldWrap}>
            <Text style={styles.label}>PRIORITY</Text>
            <View style={styles.row}>
              {PRIORITIES.map((p) => {
                const c = priorityColor(p);
                const active = priority === p;
                return (
                  <Pressable
                    key={p}
                    onPress={() => setPriority(p)}
                    style={[styles.chip, { backgroundColor: active ? c.fg : c.bg }]}
                  >
                    <Text style={[styles.chipText, { color: active ? colors.onInk : c.fg }]}>
                      {p[0].toUpperCase() + p.slice(1)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <DateField label="Due Date" value={dueDate} onChange={setDueDate} placeholder="No due date" />
          <SelectField
            label="Assign To"
            display={assignee?.label}
            loadOptions={loadUsers}
            onSelect={setAssignee}
            allowClear
            onClear={() => setAssignee(null)}
            placeholder="Unassigned"
          />
        </ScrollView>
        <SaveBar onSave={save} saving={saving} label={isEdit ? 'Save Changes' : 'Create Task'} />
      </FormKAV>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.lg },
  fieldWrap: { gap: 7 },
  label: { ...type.label, color: colors.muted, paddingLeft: 2 },
  row: { flexDirection: 'row', gap: spacing.sm },
  chip: { flex: 1, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontSize: 13, fontWeight: '700' },
});
