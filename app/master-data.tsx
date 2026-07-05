import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Modal, Alert } from 'react-native';
import { Pencil, Trash2, X } from 'lucide-react-native';
import { masterService } from '../src/api/services';
import { colors, radius, spacing, type, shadow } from '../src/theme';
import { DetailHeader } from '../src/components/DetailHeader';
import { Loading, EmptyState, AddButton, Badge } from '../src/components/ui';
import { FilterChips } from '../src/components/SearchBar';
import { TextField, SaveBar, FormKAV } from '../src/components/form';

type Cat = 'systems' | 'plants' | 'vendors' | 'disciplines' | 'tags';

const CATS = [
  { key: 'systems', label: 'Systems' },
  { key: 'plants', label: 'Plants' },
  { key: 'vendors', label: 'Vendors' },
  { key: 'disciplines', label: 'Disciplines' },
  { key: 'tags', label: 'Tags' },
];

interface Item {
  id: number;
  primary: string;
  secondary?: string;
}

function asArray<T>(res: T[] | { items: T[] }): T[] {
  return Array.isArray(res) ? res : res.items || [];
}

export default function MasterDataScreen() {
  const [cat, setCat] = useState<Cat>('systems');
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<{ id?: number; a: string; b: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      let mapped: Item[] = [];
      if (cat === 'systems') {
        const r = await masterService.systems();
        mapped = (r.items || []).map((s) => ({ id: s.id, primary: s.name }));
      } else if (cat === 'plants') {
        const r = await masterService.plants();
        mapped = (r.items || []).map((p) => ({ id: p.id, primary: p.name, secondary: p.system?.name }));
      } else if (cat === 'vendors') {
        const r = await masterService.vendors();
        mapped = asArray(r).map((v) => ({ id: v.id, primary: v.vendor_name, secondary: v.phone || undefined }));
      } else if (cat === 'disciplines') {
        const r = await masterService.disciplines();
        mapped = r.map((d) => ({ id: d.id, primary: d.name }));
      } else if (cat === 'tags') {
        const r = await masterService.tags();
        mapped = asArray(r).map((t) => ({ id: t.id, primary: t.tag_no, secondary: t.tag_name }));
      }
      setItems(mapped);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to load');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [cat]);

  useEffect(() => {
    load();
  }, [load]);

  const twoField = cat === 'vendors' || cat === 'tags';
  const labels =
    cat === 'vendors'
      ? { a: 'Vendor Name', b: 'Phone' }
      : cat === 'tags'
        ? { a: 'Tag No.', b: 'Tag Name' }
        : cat === 'plants'
          ? { a: 'Plant Name', b: '' }
          : cat === 'systems'
            ? { a: 'System Name', b: '' }
            : { a: 'Discipline Name', b: '' };

  const save = async (form: { id?: number; a: string; b: string }) => {
    const a = form.a.trim();
    if (!a) {
      Alert.alert('Required', `${labels.a} is required.`);
      return;
    }
    try {
      if (cat === 'systems') {
        form.id ? await masterService.updateSystem(form.id, a) : await masterService.createSystem(a);
      } else if (cat === 'plants') {
        form.id ? await masterService.updatePlant(form.id, { name: a }) : await masterService.createPlant({ name: a });
      } else if (cat === 'vendors') {
        const data = { vendor_name: a, phone: form.b || undefined };
        form.id ? await masterService.updateVendor(form.id, data) : await masterService.createVendor(data);
      } else if (cat === 'disciplines') {
        form.id ? await masterService.updateDiscipline(form.id, a) : await masterService.createDiscipline(a);
      } else if (cat === 'tags') {
        const data = { tag_no: a, tag_name: form.b };
        form.id ? await masterService.updateTag(form.id, data) : await masterService.createTag(data);
      }
      setEditing(null);
      load();
    } catch (e: any) {
      Alert.alert('Save failed', e?.message || 'Could not save');
    }
  };

  const remove = (item: Item) => {
    const deletable = cat === 'plants' || cat === 'vendors' || cat === 'disciplines' || cat === 'tags';
    if (!deletable) {
      Alert.alert('Not deletable', 'Systems cannot be deleted from here.');
      return;
    }
    Alert.alert('Delete', `Delete "${item.primary}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            if (cat === 'plants') await masterService.deletePlant(item.id);
            else if (cat === 'vendors') await masterService.deleteVendor(item.id);
            else if (cat === 'disciplines') await masterService.deleteDiscipline(item.id);
            else if (cat === 'tags') await masterService.deleteTag(item.id);
            load();
          } catch (e: any) {
            Alert.alert('Delete failed', e?.message || 'Could not delete');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.safe}>
      <DetailHeader
        title="Master Data"
        right={<AddButton onPress={() => setEditing({ a: '', b: '' })} />}
      />
      <View style={styles.controls}>
        <FilterChips options={CATS} active={cat} onSelect={(k) => setCat(k as Cat)} />
      </View>

      {loading ? (
        <Loading label="Loading…" />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(i) => String(i.id)}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<EmptyState title="No entries" />}
          renderItem={({ item }) => (
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.primary} numberOfLines={1}>
                  {item.primary}
                </Text>
                {item.secondary ? (
                  <Text style={styles.secondary} numberOfLines={1}>
                    {item.secondary}
                  </Text>
                ) : null}
              </View>
              <Pressable
                onPress={() => setEditing({ id: item.id, a: item.primary, b: item.secondary || '' })}
                hitSlop={8}
                style={styles.iconBtn}
              >
                <Pencil size={15} color={colors.muted} />
              </Pressable>
              <Pressable onPress={() => remove(item)} hitSlop={8} style={styles.iconBtn}>
                <Trash2 size={15} color={colors.lose} />
              </Pressable>
            </View>
          )}
        />
      )}

      <Modal visible={!!editing} animationType="slide" transparent onRequestClose={() => setEditing(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editing?.id ? 'Edit' : 'New'} {CATS.find((c) => c.key === cat)?.label.replace(/s$/, '')}
              </Text>
              <Pressable onPress={() => setEditing(null)} hitSlop={10}>
                <X size={20} color={colors.muted} />
              </Pressable>
            </View>
            {editing && (
              <EditForm
                key={`${cat}-${editing.id ?? 'new'}`}
                initial={editing}
                labels={labels}
                twoField={twoField}
                onSave={save}
              />
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const EditForm: React.FC<{
  initial: { id?: number; a: string; b: string };
  labels: { a: string; b: string };
  twoField: boolean;
  onSave: (f: { id?: number; a: string; b: string }) => void;
}> = ({ initial, labels, twoField, onSave }) => {
  const [a, setA] = useState(initial.a);
  const [b, setB] = useState(initial.b);
  const [saving, setSaving] = useState(false);
  return (
    <FormKAV>
      <View style={{ gap: spacing.lg, paddingVertical: spacing.md }}>
        <TextField label={labels.a} required value={a} onChangeText={setA} />
        {twoField ? <TextField label={labels.b} value={b} onChangeText={setB} /> : null}
      </View>
      <SaveBar
        onSave={() => {
          setSaving(true);
          onSave({ id: initial.id, a, b });
          setSaving(false);
        }}
        saving={saving}
        label={initial.id ? 'Save' : 'Create'}
      />
    </FormKAV>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  controls: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  list: { padding: spacing.lg, paddingTop: 0, gap: spacing.sm, paddingBottom: spacing['3xl'] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    padding: spacing.md,
    ...shadow.card,
  },
  primary: { ...type.bodyStrong, color: colors.ink },
  secondary: { ...type.small, color: colors.muted, marginTop: 1 },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(28,25,23,0.4)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius['2xl'],
    borderTopRightRadius: radius['2xl'],
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, alignSelf: 'center', marginBottom: spacing.md },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modalTitle: { ...type.h2, color: colors.ink },
});
