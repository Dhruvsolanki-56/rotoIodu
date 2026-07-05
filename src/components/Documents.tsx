/**
 * Reusable documents section for deals & customers.
 * Lists documents, lets the user pick + upload a file, open existing files
 * (authenticated download), and delete (deals only — matches backend).
 */
import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, ActivityIndicator } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { FileText, Upload, Trash2, ExternalLink } from 'lucide-react-native';
import { dealService, customerService, equipmentService, projectService } from '../api/services';
import { uploadFile, openAuthedFile } from '../lib/files';
import { colors, radius, spacing, type, shadow } from '../theme';
import { formatDateShort } from '../lib/format';

interface DocRow {
  id: number;
  document_type?: string | null;
  file_name?: string | null;
  file_url: string;
  uploaded_at?: string;
  created_at?: string;
}

type DocKind = 'deal' | 'customer' | 'equipment' | 'project';

export const Documents: React.FC<{
  kind: DocKind;
  id: number;
  canManage: boolean;
  /** Required for equipment/project uploads (backend needs the parent project id). */
  projectId?: number;
  /** Pre-loaded documents (e.g. from an equipment GET) — skips the initial fetch. */
  initialDocs?: DocRow[];
}> = ({ kind, id, canManage, projectId, initialDocs }) => {
  const [docs, setDocs] = useState<DocRow[]>(initialDocs || []);
  const [loading, setLoading] = useState(!initialDocs);
  const [uploading, setUploading] = useState(false);
  const [opening, setOpening] = useState<number | null>(null);

  const load = useCallback(async () => {
    if (initialDocs) {
      setDocs(initialDocs);
      setLoading(false);
      return;
    }
    try {
      const list =
        kind === 'deal'
          ? await dealService.documents(id)
          : kind === 'customer'
            ? await customerService.documents(id)
            : kind === 'project'
              ? await projectService.documents(id)
              : ((await equipmentService.get(id)).documents ?? []); // equipment docs come with the equipment
      setDocs(list || []);
    } catch {
      setDocs([]);
    } finally {
      setLoading(false);
    }
  }, [kind, id, initialDocs]);

  useEffect(() => {
    load();
  }, [load]);

  const addDoc = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
      if (picked.canceled || !picked.assets?.[0]) return;
      const asset = picked.assets[0];
      setUploading(true);
      const up = await uploadFile(kind, id, { uri: asset.uri, name: asset.name, mimeType: asset.mimeType }, projectId ?? 0);
      const doc: { file_url: string; file_name: string; document_type?: string } = {
        file_url: up.url,
        file_name: up.file_name,
      };
      if (kind === 'deal') await dealService.addDocument(id, doc);
      else if (kind === 'customer') await customerService.addDocument(id, doc);
      else if (kind === 'project') await projectService.addDocument(id, doc);
      else await equipmentService.addDocument(id, doc);
      await load();
    } catch (e: any) {
      Alert.alert('Upload failed', e?.message || 'Could not upload the file');
    } finally {
      setUploading(false);
    }
  };

  const open = async (doc: DocRow) => {
    setOpening(doc.id);
    try {
      await openAuthedFile(doc.file_url, doc.file_name || undefined);
    } catch (e: any) {
      Alert.alert('Could not open', e?.message || 'Failed to open the document');
    } finally {
      setOpening(null);
    }
  };

  // Backend exposes delete for deal, project, and equipment docs (not customer).
  const canDelete = kind === 'deal' || kind === 'project' || kind === 'equipment';

  const remove = (doc: DocRow) => {
    if (!canDelete) return;
    Alert.alert('Delete document', doc.file_name || 'this document', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            if (kind === 'deal') await dealService.deleteDocument(id, doc.id);
            else if (kind === 'project') await projectService.deleteDocument(doc.id);
            else if (kind === 'equipment') await equipmentService.deleteDocument(doc.id);
            setDocs((prev) => prev.filter((d) => d.id !== doc.id));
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
          <FileText size={16} color={colors.muted} />
          <Text style={styles.title}>Documents</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{docs.length}</Text>
          </View>
        </View>
        {canManage ? (
          <Pressable onPress={addDoc} disabled={uploading} style={styles.addBtn}>
            {uploading ? (
              <ActivityIndicator size="small" color={colors.onInk} />
            ) : (
              <>
                <Upload size={14} color={colors.onInk} />
                <Text style={styles.addText}>Upload</Text>
              </>
            )}
          </Pressable>
        ) : null}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.faint} style={{ marginVertical: spacing.lg }} />
      ) : docs.length === 0 ? (
        <Text style={styles.empty}>No documents yet.</Text>
      ) : (
        <View style={{ gap: spacing.sm }}>
          {docs.map((doc) => (
            <View key={doc.id} style={styles.docRow}>
              <View style={styles.docIcon}>
                <FileText size={16} color={colors.inkSoft} />
              </View>
              <Pressable style={{ flex: 1 }} onPress={() => open(doc)}>
                <Text style={styles.docName} numberOfLines={1}>
                  {doc.file_name || doc.document_type || 'Document'}
                </Text>
                <Text style={styles.docMeta}>{formatDateShort(doc.uploaded_at || doc.created_at)}</Text>
              </Pressable>
              {opening === doc.id ? (
                <ActivityIndicator size="small" color={colors.faint} />
              ) : (
                <Pressable onPress={() => open(doc)} hitSlop={8} style={styles.iconBtn}>
                  <ExternalLink size={15} color={colors.muted} />
                </Pressable>
              )}
              {canManage && canDelete ? (
                <Pressable onPress={() => remove(doc)} hitSlop={8} style={styles.iconBtn}>
                  <Trash2 size={15} color={colors.lose} />
                </Pressable>
              ) : null}
            </View>
          ))}
        </View>
      )}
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
  countBadge: {
    backgroundColor: colors.surfaceAlt,
    minWidth: 20,
    height: 18,
    paddingHorizontal: 6,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: { ...type.small, color: colors.muted, fontWeight: '700', fontSize: 11 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.ink,
    paddingHorizontal: 12,
    height: 32,
    borderRadius: radius.full,
  },
  addText: { color: colors.onInk, fontSize: 12, fontWeight: '700' },
  empty: { ...type.small, color: colors.muted, textAlign: 'center', paddingVertical: spacing.md },
  docRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  docIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docName: { ...type.bodyStrong, color: colors.ink, fontSize: 13 },
  docMeta: { ...type.small, color: colors.faint, fontSize: 11, marginTop: 1 },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
