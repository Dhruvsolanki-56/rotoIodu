import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Modal, Alert, ActivityIndicator } from 'react-native';
import { ShoppingCart, Plus, Pencil, Trash2, X } from 'lucide-react-native';
import { procurementService, masterService } from '../api/services';
import { colors, radius, spacing, type, shadow } from '../theme';
import { formatINRFull, formatDate } from '../lib/format';
import { TextField, SelectField, DateField, SaveBar, FormKAV, Option } from './form';

function asArray<T>(res: T[] | { items: T[] }): T[] {
  return Array.isArray(res) ? res : (res as any).items || [];
}

interface ProcRow {
  id: number;
  vendor?: { id: number; vendor_name: string } | null;
  vendor_id?: number | null;
  po_no?: string | null;
  order_date?: string | null;
  delivery_status?: string | null;
  status_update?: string | null;
  unit_price?: number | null;
  quantity?: number | null;
  total_price?: number | null;
}

export const ProcurementSection: React.FC<{ equipmentId: number; canManage: boolean }> = ({
  equipmentId,
  canManage,
}) => {
  const [rows, setRows] = useState<ProcRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<ProcRow | null>(null);

  const load = useCallback(async () => {
    try {
      setRows(await procurementService.list(equipmentId));
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [equipmentId]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = (row: ProcRow) => {
    Alert.alert('Delete procurement', row.po_no || 'this entry', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await procurementService.remove(row.id);
            setRows((prev) => prev.filter((r) => r.id !== row.id));
          } catch (e: any) {
            Alert.alert('Delete failed', e?.message || 'Could not delete');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleWrap}>
          <ShoppingCart size={16} color={colors.muted} />
          <Text style={styles.title}>Procurement</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{rows.length}</Text>
          </View>
        </View>
        {canManage ? (
          <Pressable onPress={() => setEditing({ id: 0, quantity: 1 })} style={styles.addBtn}>
            <Plus size={14} color={colors.onInk} />
            <Text style={styles.addText}>Add</Text>
          </Pressable>
        ) : null}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.faint} style={{ marginVertical: spacing.md }} />
      ) : rows.length === 0 ? (
        <Text style={styles.empty}>No procurement entries.</Text>
      ) : (
        rows.map((r) => (
          <View key={r.id} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle} numberOfLines={1}>
                {r.po_no || 'No PO'} · {r.vendor?.vendor_name || 'No vendor'}
              </Text>
              <Text style={styles.rowSub}>
                {r.quantity ?? 1} × {formatINRFull(r.unit_price || 0)}
                {r.total_price ? ` = ${formatINRFull(r.total_price)}` : ''}
                {r.delivery_status ? ` · ${r.delivery_status}` : ''}
              </Text>
            </View>
            {canManage ? (
              <>
                <Pressable onPress={() => setEditing(r)} hitSlop={6} style={styles.iconBtn}>
                  <Pencil size={14} color={colors.muted} />
                </Pressable>
                <Pressable onPress={() => remove(r)} hitSlop={6} style={styles.iconBtn}>
                  <Trash2 size={14} color={colors.lose} />
                </Pressable>
              </>
            ) : null}
          </View>
        ))
      )}

      <Modal visible={!!editing} animationType="slide" transparent onRequestClose={() => setEditing(null)}>
        {editing ? (
          <ProcForm
            equipmentId={equipmentId}
            initial={editing}
            onClose={() => setEditing(null)}
            onSaved={() => {
              setEditing(null);
              load();
            }}
          />
        ) : (
          <View />
        )}
      </Modal>
    </View>
  );
};

const ProcForm: React.FC<{
  equipmentId: number;
  initial: ProcRow;
  onClose: () => void;
  onSaved: () => void;
}> = ({ equipmentId, initial, onClose, onSaved }) => {
  const isEdit = initial.id > 0;
  const [vendor, setVendor] = useState<Option | null>(
    initial.vendor ? { label: initial.vendor.vendor_name, value: initial.vendor.id } : null,
  );
  const [poNo, setPoNo] = useState(initial.po_no || '');
  const [orderDate, setOrderDate] = useState<string | null>(initial.order_date || null);
  const [deliveryStatus, setDeliveryStatus] = useState(initial.delivery_status || '');
  const [statusUpdate, setStatusUpdate] = useState(initial.status_update || '');
  const [unitPrice, setUnitPrice] = useState(initial.unit_price != null ? String(initial.unit_price) : '');
  const [quantity, setQuantity] = useState(initial.quantity != null ? String(initial.quantity) : '1');
  const [saving, setSaving] = useState(false);

  const loadVendors = useCallback(async (q: string): Promise<Option[]> => {
    const res = await masterService.vendors(q);
    return asArray(res).map((v: any) => ({ label: v.vendor_name, value: v.id, sub: v.phone || undefined }));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        equipment_id: equipmentId,
        vendor_id: vendor?.value ?? null,
        po_no: poNo || null,
        order_date: orderDate || null,
        delivery_status: deliveryStatus || null,
        status_update: statusUpdate || null,
        unit_price: unitPrice ? Number(unitPrice) : null,
        quantity: quantity ? Number(quantity) : 1,
      };
      if (isEdit) await procurementService.update(initial.id, body);
      else await procurementService.create(body);
      onSaved();
    } catch (e: any) {
      Alert.alert('Save failed', e?.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.modalWrap}>
      <View style={styles.modalHeader}>
        <Text style={styles.modalTitle}>{isEdit ? 'Edit' : 'Add'} Procurement</Text>
        <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
          <X size={20} color={colors.muted} />
        </Pressable>
      </View>
      <FormKAV>
        <View style={styles.form}>
          <SelectField label="Vendor" display={vendor?.label} loadOptions={loadVendors} onSelect={setVendor} allowClear onClear={() => setVendor(null)} placeholder="Search vendor…" />
          <TextField label="PO Number" value={poNo} onChangeText={setPoNo} placeholder="—" />
          <DateField label="Order Date" value={orderDate} onChange={setOrderDate} placeholder="—" />
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <View style={{ flex: 1 }}>
              <TextField label="Quantity" value={quantity} onChangeText={setQuantity} keyboardType="numeric" />
            </View>
            <View style={{ flex: 1 }}>
              <TextField label="Unit Price" value={unitPrice} onChangeText={setUnitPrice} keyboardType="numeric" placeholder="0" />
            </View>
          </View>
          <TextField label="Delivery Status" value={deliveryStatus} onChangeText={setDeliveryStatus} placeholder="—" />
          <TextField label="Status Update" value={statusUpdate} onChangeText={setStatusUpdate} placeholder="—" />
        </View>
        <SaveBar onSave={save} saving={saving} label={isEdit ? 'Save' : 'Add'} />
      </FormKAV>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius['2xl'],
    borderWidth: 1,
    borderColor: colors.borderSoft,
    padding: spacing.lg,
    ...shadow.card,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  titleWrap: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  title: { ...type.label, color: colors.muted },
  countBadge: { backgroundColor: colors.surfaceAlt, minWidth: 20, height: 18, paddingHorizontal: 6, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  countText: { ...type.small, color: colors.muted, fontWeight: '700', fontSize: 11 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.ink, paddingHorizontal: 12, height: 32, borderRadius: radius.full },
  addText: { color: colors.onInk, fontSize: 12, fontWeight: '700' },
  empty: { ...type.small, color: colors.muted, textAlign: 'center', paddingVertical: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  rowTitle: { ...type.bodyStrong, color: colors.ink, fontSize: 13 },
  rowSub: { ...type.small, color: colors.muted, marginTop: 1 },
  iconBtn: { width: 32, height: 32, borderRadius: radius.md, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  modalWrap: { flex: 1, backgroundColor: colors.bg },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingTop: spacing['3xl'], paddingBottom: spacing.md },
  modalTitle: { ...type.h1, color: colors.ink },
  closeBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  form: { padding: spacing.lg, gap: spacing.lg },
});
