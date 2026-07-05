import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Pressable, Modal, ActivityIndicator } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import {
  Factory, CheckCircle2, Circle, Clock, Tag, FileText, Truck, Paperclip, Plus, X, ExternalLink,
} from 'lucide-react-native';
import { productionService } from '../../src/api/services';
import { uploadFile, openAuthedFile } from '../../src/lib/files';
import { useAuth } from '../../src/auth/AuthContext';
import { colors, radius, spacing, type, shadow } from '../../src/theme';
import { DetailHeader } from '../../src/components/DetailHeader';
import { Card, Badge, Loading, Row, Divider } from '../../src/components/ui';
import { ActivityLog } from '../../src/components/ActivityLog';
import { TextField, DateField, SaveBar, FormKAV } from '../../src/components/form';
import { formatINRFull, formatDate, formatDateShort } from '../../src/lib/format';

const STATUS_CYCLE = ['Pending', 'In Progress', 'Completed'];
const stageStatusColor = (s?: string) =>
  s === 'Completed' ? colors.win : s === 'In Progress' ? colors.pending : colors.faint;

export default function ProductionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { hasPermission } = useAuth();
  const canManage = hasPermission('manage_production');
  const [item, setItem] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [sheet, setSheet] = useState<null | 'drawing' | 'dispatch'>(null);
  const [uploading, setUploading] = useState(false);
  const [busyStage, setBusyStage] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      setItem(await productionService.item(Number(id)));
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to load item');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const cycleStage = async (stageId: number, current?: string) => {
    if (!canManage) return;
    const next = STATUS_CYCLE[(STATUS_CYCLE.indexOf(current || 'Pending') + 1) % STATUS_CYCLE.length];
    setBusyStage(stageId);
    try {
      const updated = await productionService.updateStage(Number(id), stageId, {
        status: next,
        completed_at: next === 'Completed' ? new Date().toISOString() : undefined,
      });
      // Merge fresh progress into item
      setItem((prev: any) => ({ ...prev, progress: updated.progress ?? prev.progress }));
    } catch (e: any) {
      Alert.alert('Update failed', e?.message || 'Could not update stage');
    } finally {
      setBusyStage(null);
    }
  };

  const addAttachment = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
      if (picked.canceled || !picked.assets?.[0]) return;
      const asset = picked.assets[0];
      setUploading(true);
      const up = await uploadFile('production', Number(id), { uri: asset.uri, name: asset.name, mimeType: asset.mimeType }, item.project_id);
      await productionService.addAttachment(Number(id), { file_url: up.url, file_name: up.file_name });
      await load();
    } catch (e: any) {
      Alert.alert('Upload failed', e?.message || 'Could not upload');
    } finally {
      setUploading(false);
    }
  };

  const openFile = async (url: string, name?: string) => {
    try {
      await openAuthedFile(url, name);
    } catch (e: any) {
      Alert.alert('Could not open', e?.message || 'Failed');
    }
  };

  if (loading) {
    return (
      <View style={styles.safe}>
        <DetailHeader title="Production Item" />
        <Loading label="Loading…" />
      </View>
    );
  }
  if (!item) {
    return (
      <View style={styles.safe}>
        <DetailHeader title="Production Item" />
        <Text style={styles.notFound}>Item not found.</Text>
      </View>
    );
  }

  const progress: any[] = Array.isArray(item.progress) ? item.progress : [];
  const completedCount = progress.filter((p) => p.status === 'Completed').length;
  const pct = progress.length ? Math.round((completedCount / progress.length) * 100) : 0;
  const tagNo = item.tag_registry?.tag_no || item.tag_no;
  const tagName = item.tag_registry?.tag_name || item.description || item.name;
  const drawings: any[] = item.drawings || [];
  const dispatches: any[] = item.dispatches || [];
  const attachments: any[] = item.attachments || [];

  return (
    <View style={styles.safe}>
      <DetailHeader title={tagNo || `Item #${item.id}`} subtitle={tagName || undefined} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Card style={styles.hero}>
          <View style={styles.heroIcon}>
            <Factory size={22} color={colors.inkSoft} />
          </View>
          <Text style={styles.heroTitle}>{tagNo || `#${item.id}`}</Text>
          {progress.length > 0 && (
            <View style={styles.progressWrap}>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${pct}%` }]} />
              </View>
              <Text style={styles.progressText}>{completedCount}/{progress.length} stages · {pct}%</Text>
            </View>
          )}
        </Card>

        <Card>
          <SectionTitle icon={<Tag size={16} color={colors.muted} />} title="General" />
          <Row label="Tag" value={tagNo} />
          <Divider />
          <Row label="Description" value={tagName} />
          <Divider />
          <Row label="System" value={item.project_system?.system_name || item.system_name} />
          <Divider />
          <Row label="Weight (kg)" value={item.weight_kg != null ? String(item.weight_kg) : '—'} />
          {item.value_inr != null ? (
            <>
              <Divider />
              <Row label="Value" value={formatINRFull(item.value_inr)} />
            </>
          ) : null}
        </Card>

        {/* Stage progress — tap to advance */}
        {progress.length > 0 && (
          <Card>
            <SectionTitle icon={<Factory size={16} color={colors.muted} />} title={canManage ? 'Stage Progress (tap to advance)' : 'Stage Progress'} />
            {progress.map((p, i) => {
              const done = p.status === 'Completed';
              const name = p.stage?.stage_name || p.stage?.name || p.stage_name || `Stage ${i + 1}`;
              const stageId = p.stage_id || p.stage?.id;
              const busy = busyStage === stageId;
              return (
                <Pressable
                  key={i}
                  disabled={!canManage || busy}
                  onPress={() => cycleStage(stageId, p.status)}
                  style={styles.stageRow}
                >
                  {busy ? (
                    <ActivityIndicator size="small" color={colors.faint} />
                  ) : done ? (
                    <CheckCircle2 size={20} color={colors.win} />
                  ) : p.status === 'In Progress' ? (
                    <Clock size={20} color={colors.pending} />
                  ) : (
                    <Circle size={20} color={colors.ghost} />
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.stageName, done && { color: colors.muted }]}>{name}</Text>
                    {p.completed_at ? <Text style={styles.stageDate}>{formatDate(p.completed_at)}</Text> : null}
                  </View>
                  <Text style={[styles.stageStatus, { color: stageStatusColor(p.status) }]}>{p.status || 'Pending'}</Text>
                </Pressable>
              );
            })}
          </Card>
        )}

        {/* Drawings */}
        <SectionCard
          icon={<FileText size={16} color={colors.muted} />}
          title="Drawings"
          count={drawings.length}
          onAdd={canManage ? () => setSheet('drawing') : undefined}
        >
          {drawings.length === 0 ? (
            <Text style={styles.empty}>No drawings.</Text>
          ) : (
            drawings.map((d) => (
              <Pressable key={d.id} style={styles.listRow} onPress={() => d.drawing_file_url && openFile(d.drawing_file_url, d.drawing_number)}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listTitle}>{d.drawing_number}{d.revision_no ? ` · Rev ${d.revision_no}` : ''}</Text>
                  <Text style={styles.listSub}>{formatDateShort(d.drawing_issue_date)}{d.issued_by ? ` · ${d.issued_by}` : ''}</Text>
                </View>
                {d.drawing_file_url ? <ExternalLink size={15} color={colors.muted} /> : null}
              </Pressable>
            ))
          )}
        </SectionCard>

        {/* Dispatches */}
        <SectionCard
          icon={<Truck size={16} color={colors.muted} />}
          title="Dispatches"
          count={dispatches.length}
          onAdd={canManage ? () => setSheet('dispatch') : undefined}
        >
          {dispatches.length === 0 ? (
            <Text style={styles.empty}>No dispatches.</Text>
          ) : (
            dispatches.map((d) => (
              <View key={d.id} style={styles.listRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listTitle}>{d.destination || 'Dispatch'}{d.vehicle_no ? ` · ${d.vehicle_no}` : ''}</Text>
                  <Text style={styles.listSub}>{formatDateShort(d.dispatch_date)}{d.transporter_name ? ` · ${d.transporter_name}` : ''}{d.lr_no ? ` · LR ${d.lr_no}` : ''}</Text>
                </View>
              </View>
            ))
          )}
        </SectionCard>

        {/* Attachments */}
        <SectionCard
          icon={<Paperclip size={16} color={colors.muted} />}
          title="Attachments"
          count={attachments.length}
          onAdd={canManage ? addAttachment : undefined}
          adding={uploading}
        >
          {attachments.length === 0 ? (
            <Text style={styles.empty}>No attachments.</Text>
          ) : (
            attachments.map((a) => (
              <Pressable key={a.id} style={styles.listRow} onPress={() => a.file_url && openFile(a.file_url, a.file_name)}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listTitle} numberOfLines={1}>{a.file_name || 'Attachment'}</Text>
                  <Text style={styles.listSub}>{formatDateShort(a.created_at)}</Text>
                </View>
                <ExternalLink size={15} color={colors.muted} />
              </Pressable>
            ))
          )}
        </SectionCard>

        <ActivityLog logs={item.activity_logs} />
      </ScrollView>

      <Modal visible={!!sheet} animationType="slide" onRequestClose={() => setSheet(null)}>
        {sheet === 'drawing' ? (
          <DrawingForm itemId={Number(id)} onClose={() => setSheet(null)} onSaved={() => { setSheet(null); load(); }} />
        ) : sheet === 'dispatch' ? (
          <DispatchForm itemId={Number(id)} onClose={() => setSheet(null)} onSaved={() => { setSheet(null); load(); }} />
        ) : (
          <View />
        )}
      </Modal>
    </View>
  );
}

const DrawingForm: React.FC<{ itemId: number; onClose: () => void; onSaved: () => void }> = ({ itemId, onClose, onSaved }) => {
  const [num, setNum] = useState('');
  const [rev, setRev] = useState('');
  const [issuedBy, setIssuedBy] = useState('');
  const [date, setDate] = useState<string | null>(null);
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (!num.trim()) { Alert.alert('Required', 'Drawing number is required.'); return; }
    setSaving(true);
    try {
      await productionService.addDrawing(itemId, {
        drawing_number: num.trim(), revision_no: rev || null, issued_by: issuedBy || null,
        drawing_issue_date: date || null, remarks: remarks || null,
      });
      onSaved();
    } catch (e: any) { Alert.alert('Save failed', e?.message || 'Could not save'); } finally { setSaving(false); }
  };
  return (
    <SheetShell title="Add Drawing" onClose={onClose}>
      <TextField label="Drawing Number" required value={num} onChangeText={setNum} />
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <View style={{ flex: 1 }}><TextField label="Revision" value={rev} onChangeText={setRev} placeholder="—" /></View>
        <View style={{ flex: 1 }}><DateField label="Issue Date" value={date} onChange={setDate} placeholder="—" /></View>
      </View>
      <TextField label="Issued By" value={issuedBy} onChangeText={setIssuedBy} placeholder="—" />
      <TextField label="Remarks" value={remarks} onChangeText={setRemarks} placeholder="—" multiline />
      <SaveBar onSave={save} saving={saving} label="Add Drawing" />
    </SheetShell>
  );
};

const DispatchForm: React.FC<{ itemId: number; onClose: () => void; onSaved: () => void }> = ({ itemId, onClose, onSaved }) => {
  const [date, setDate] = useState<string | null>(null);
  const [transporter, setTransporter] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [lr, setLr] = useState('');
  const [destination, setDestination] = useState('');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    try {
      await productionService.addDispatch(itemId, {
        dispatch_date: date || null, transporter_name: transporter || null, vehicle_no: vehicle || null,
        lr_no: lr || null, destination: destination || null, remarks: remarks || null,
      });
      onSaved();
    } catch (e: any) { Alert.alert('Save failed', e?.message || 'Could not save'); } finally { setSaving(false); }
  };
  return (
    <SheetShell title="Add Dispatch" onClose={onClose}>
      <DateField label="Dispatch Date" value={date} onChange={setDate} placeholder="—" />
      <TextField label="Transporter" value={transporter} onChangeText={setTransporter} placeholder="—" />
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <View style={{ flex: 1 }}><TextField label="Vehicle No" value={vehicle} onChangeText={setVehicle} placeholder="—" /></View>
        <View style={{ flex: 1 }}><TextField label="LR No" value={lr} onChangeText={setLr} placeholder="—" /></View>
      </View>
      <TextField label="Destination" value={destination} onChangeText={setDestination} placeholder="—" />
      <TextField label="Remarks" value={remarks} onChangeText={setRemarks} placeholder="—" multiline />
      <SaveBar onSave={save} saving={saving} label="Add Dispatch" />
    </SheetShell>
  );
};

const SheetShell: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({ title, onClose, children }) => (
  <View style={styles.safe}>
    <View style={styles.modalHeader}>
      <Text style={styles.modalTitle}>{title}</Text>
      <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
        <X size={20} color={colors.muted} />
      </Pressable>
    </View>
    <FormKAV>
      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">{children}</ScrollView>
    </FormKAV>
  </View>
);

const SectionTitle: React.FC<{ icon?: React.ReactNode; title: string }> = ({ icon, title }) => (
  <View style={styles.sectionTitle}>{icon}<Text style={styles.sectionTitleText}>{title}</Text></View>
);

const SectionCard: React.FC<{
  icon: React.ReactNode; title: string; count: number; onAdd?: () => void; adding?: boolean; children: React.ReactNode;
}> = ({ icon, title, count, onAdd, adding, children }) => (
  <Card>
    <View style={styles.sectionHeader}>
      <View style={styles.sectionTitle}>
        {icon}
        <Text style={styles.sectionTitleText}>{title}</Text>
        <View style={styles.countBadge}><Text style={styles.countText}>{count}</Text></View>
      </View>
      {onAdd ? (
        <Pressable onPress={onAdd} disabled={adding} style={styles.addBtn}>
          {adding ? <ActivityIndicator size="small" color={colors.onInk} /> : <><Plus size={14} color={colors.onInk} /><Text style={styles.addText}>Add</Text></>}
        </Pressable>
      ) : null}
    </View>
    {children}
  </Card>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing['3xl'], gap: spacing.md },
  notFound: { ...type.body, color: colors.muted, textAlign: 'center', marginTop: spacing['3xl'] },
  hero: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl },
  heroIcon: { width: 52, height: 52, borderRadius: radius.lg, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { ...type.h2, color: colors.ink },
  progressWrap: { width: '100%', marginTop: spacing.sm, gap: 6 },
  progressTrack: { height: 8, borderRadius: 4, backgroundColor: colors.surfaceAlt, overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 4, backgroundColor: colors.accent.emerald },
  progressText: { ...type.small, color: colors.muted, textAlign: 'center' },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  sectionTitleText: { ...type.label, color: colors.muted },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  countBadge: { backgroundColor: colors.surfaceAlt, minWidth: 20, height: 18, paddingHorizontal: 6, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  countText: { ...type.small, color: colors.muted, fontWeight: '700', fontSize: 11 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.ink, paddingHorizontal: 12, height: 32, borderRadius: radius.full },
  addText: { color: colors.onInk, fontSize: 12, fontWeight: '700' },
  empty: { ...type.small, color: colors.muted, textAlign: 'center', paddingVertical: spacing.sm },
  stageRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  stageName: { ...type.bodyStrong, color: colors.ink },
  stageDate: { ...type.small, color: colors.faint, marginTop: 1 },
  stageStatus: { ...type.small, fontWeight: '700', fontSize: 11 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  listTitle: { ...type.bodyStrong, color: colors.ink, fontSize: 13 },
  listSub: { ...type.small, color: colors.muted, marginTop: 1 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingTop: spacing['3xl'], paddingBottom: spacing.md },
  modalTitle: { ...type.h1, color: colors.ink },
  closeBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  form: { padding: spacing.lg, gap: spacing.lg },
});
