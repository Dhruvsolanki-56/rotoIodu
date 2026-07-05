import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { equipmentService, masterService } from '../../src/api/services';
import { EQUIPMENT_SPECS, detailKeyForCode } from '../../src/lib/equipmentSpec';
import { colors, spacing, type } from '../../src/theme';
import { DetailHeader } from '../../src/components/DetailHeader';
import { Loading } from '../../src/components/ui';
import { TextField, SelectField, DateField, SaveBar, FormKAV, Option } from '../../src/components/form';

function asArray<T>(res: T[] | { items: T[] }): T[] {
  return Array.isArray(res) ? res : res.items || [];
}

export default function EquipmentFormScreen() {
  const { id, projectId } = useLocalSearchParams<{ id?: string; projectId?: string }>();
  const isEdit = !!id;
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [category, setCategory] = useState<Option | null>(null); // value = id, label, with code stashed
  const [categoryCode, setCategoryCode] = useState<string | null>(null);
  const [tag, setTag] = useState<Option | null>(null);
  const [discipline, setDiscipline] = useState<Option | null>(null);
  const [vendor, setVendor] = useState<Option | null>(null);
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');
  const [location, setLocation] = useState('');
  const [poNumber, setPoNumber] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [deliveryStatus, setDeliveryStatus] = useState('');
  const [orderDate, setOrderDate] = useState<string | null>(null);
  const [deliveryDate, setDeliveryDate] = useState<string | null>(null);
  const [remarks, setRemarks] = useState('');

  // detail block field values
  const [detail, setDetail] = useState<Record<string, string>>({});
  const [categories, setCategories] = useState<{ id: number; code: string; name: string }[]>([]);

  // Load categories + (edit) existing equipment
  useEffect(() => {
    (async () => {
      try {
        const cats = await equipmentService.categories().catch(() => []);
        setCategories(cats);
        if (isEdit) {
          const eq = await equipmentService.get(Number(id));
          const cat = cats.find((c) => c.id === eq.equipment_category_id);
          if (cat) {
            setCategory({ label: cat.name, value: cat.id });
            setCategoryCode(cat.code);
          }
          if (eq.tag_registry) setTag({ label: eq.tag_registry.tag_no, value: eq.tag_registry.id });
          if (eq.discipline) setDiscipline({ label: eq.discipline.name, value: eq.discipline.id });
          if (eq.vendor) setVendor({ label: eq.vendor.vendor_name, value: eq.vendor.id });
          setQuantity(eq.quantity != null ? String(eq.quantity) : '1');
          setUnitPrice(eq.unit_price != null ? String(eq.unit_price) : '');
          setLocation(eq.location || '');
          setPoNumber(eq.po_number || '');
          setOrderStatus(eq.order_status || '');
          setDeliveryStatus(eq.delivery_status || '');
          setOrderDate(eq.order_date || null);
          setDeliveryDate(eq.delivery_date || null);
          setRemarks(eq.remarks || '');
          const dk = cat ? detailKeyForCode(cat.code) : undefined;
          if (dk && eq[dk]) {
            const obj = eq[dk];
            const init: Record<string, string> = {};
            Object.entries(obj).forEach(([k, v]) => {
              if (k !== 'equipment_id' && v != null) init[k] = String(v);
            });
            setDetail(init);
          }
        }
      } catch (e: any) {
        Alert.alert('Error', e?.message || 'Failed to load');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isEdit]);

  const loadTags = useCallback(async (q: string): Promise<Option[]> => {
    const res = await masterService.tags(q);
    return asArray(res).map((t) => ({ label: t.tag_no, value: t.id, sub: t.tag_name }));
  }, []);
  const loadDisciplines = useCallback(async (q: string): Promise<Option[]> => {
    const res = await masterService.disciplines();
    const lower = q.toLowerCase();
    return res.filter((d) => d.name.toLowerCase().includes(lower)).map((d) => ({ label: d.name, value: d.id }));
  }, []);
  const loadVendors = useCallback(async (q: string): Promise<Option[]> => {
    const res = await masterService.vendors(q);
    return asArray(res).map((v) => ({ label: v.vendor_name, value: v.id, sub: v.phone || undefined }));
  }, []);

  const spec = categoryCode ? EQUIPMENT_SPECS[categoryCode] : undefined;

  const save = async () => {
    if (!isEdit && !category) {
      Alert.alert('Category required', 'Please select an equipment category.');
      return;
    }
    setSaving(true);
    try {
      // Build detail object from spec fields (numbers parsed, dates/text as-is)
      let detailObj: Record<string, unknown> | undefined;
      if (spec) {
        detailObj = {};
        for (const f of spec.fields) {
          const raw = detail[f.key];
          if (raw === undefined || raw === '') continue;
          detailObj[f.key] = f.type === 'number' ? Number(raw) : raw;
        }
        if (Object.keys(detailObj).length === 0) detailObj = undefined;
      }

      const base: Record<string, unknown> = {
        tag_registry_id: tag?.value ?? null,
        discipline_id: discipline?.value ?? null,
        vendor_id: vendor?.value ?? null,
        quantity: quantity ? Number(quantity) : 1,
        unit_price: unitPrice ? Number(unitPrice) : null,
        location: location || null,
        po_number: poNumber || null,
        order_status: orderStatus || null,
        delivery_status: deliveryStatus || null,
        order_date: orderDate || null,
        delivery_date: deliveryDate || null,
        remarks: remarks || null,
      };
      if (spec && detailObj) base[spec.detailKey] = detailObj;

      if (isEdit) {
        await equipmentService.update(Number(id), base);
      } else {
        await equipmentService.create({
          ...base,
          project_id: Number(projectId),
          equipment_category_id: category!.value,
        });
      }
      router.back();
    } catch (e: any) {
      Alert.alert('Save failed', e?.message || 'Could not save equipment');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.safe}>
        <DetailHeader title="Equipment" />
        <Loading label="Loading…" />
      </View>
    );
  }

  return (
    <View style={styles.safe}>
      <DetailHeader title={isEdit ? 'Edit Equipment' : 'New Equipment'} />
      <FormKAV>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <SelectField
            label="Category"
            required
            display={category?.label}
            options={categories.map((c) => ({ label: c.name, value: c.id }))}
            onSelect={(o) => {
              setCategory(o);
              const c = categories.find((x) => x.id === o.value);
              setCategoryCode(c?.code || null);
              setDetail({});
            }}
            placeholder={isEdit ? category?.label : 'Select category…'}
          />

          <Text style={styles.groupLabel}>GENERAL</Text>
          <SelectField label="Tag" display={tag?.label} loadOptions={loadTags} onSelect={setTag} allowClear onClear={() => setTag(null)} placeholder="Search tag…" />
          <SelectField label="Discipline" display={discipline?.label} loadOptions={loadDisciplines} onSelect={setDiscipline} allowClear onClear={() => setDiscipline(null)} placeholder="Select discipline…" />
          <SelectField label="Vendor" display={vendor?.label} loadOptions={loadVendors} onSelect={setVendor} allowClear onClear={() => setVendor(null)} placeholder="Search vendor…" />
          <View style={styles.grid}>
            <View style={{ flex: 1 }}>
              <TextField label="Quantity" value={quantity} onChangeText={setQuantity} keyboardType="numeric" />
            </View>
            <View style={{ flex: 1 }}>
              <TextField label="Unit Price (₹)" value={unitPrice} onChangeText={setUnitPrice} keyboardType="numeric" placeholder="0" />
            </View>
          </View>
          <TextField label="Location" value={location} onChangeText={setLocation} placeholder="—" />
          <TextField label="PO Number" value={poNumber} onChangeText={setPoNumber} placeholder="—" />
          <View style={styles.grid}>
            <View style={{ flex: 1 }}>
              <TextField label="Order Status" value={orderStatus} onChangeText={setOrderStatus} placeholder="—" />
            </View>
            <View style={{ flex: 1 }}>
              <TextField label="Delivery Status" value={deliveryStatus} onChangeText={setDeliveryStatus} placeholder="—" />
            </View>
          </View>
          <View style={styles.grid}>
            <View style={{ flex: 1 }}>
              <DateField label="Order Date" value={orderDate} onChange={setOrderDate} placeholder="—" />
            </View>
            <View style={{ flex: 1 }}>
              <DateField label="Delivery Date" value={deliveryDate} onChange={setDeliveryDate} placeholder="—" />
            </View>
          </View>

          {/* Category-specific detail block */}
          {spec ? (
            <>
              <Text style={styles.groupLabel}>{category?.label?.toUpperCase()} SPECIFICATIONS</Text>
              {spec.fields.map((f) =>
                f.type === 'date' ? (
                  <DateField
                    key={f.key}
                    label={f.label}
                    value={detail[f.key] || null}
                    onChange={(v) => setDetail((p) => ({ ...p, [f.key]: v }))}
                    placeholder="—"
                  />
                ) : (
                  <TextField
                    key={f.key}
                    label={f.label}
                    value={detail[f.key] || ''}
                    onChangeText={(v) => setDetail((p) => ({ ...p, [f.key]: v }))}
                    keyboardType={f.type === 'number' ? 'numeric' : 'default'}
                    placeholder="—"
                  />
                ),
              )}
            </>
          ) : null}

          <TextField label="Remarks" value={remarks} onChangeText={setRemarks} placeholder="Optional notes…" multiline />
        </ScrollView>
        <SaveBar onSave={save} saving={saving} label={isEdit ? 'Save Changes' : 'Create Equipment'} />
      </FormKAV>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.lg },
  grid: { flexDirection: 'row', gap: spacing.md },
  groupLabel: { ...type.label, color: colors.faint, marginTop: spacing.xs },
});
