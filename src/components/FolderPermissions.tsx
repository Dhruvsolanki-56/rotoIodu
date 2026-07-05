import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Modal, Alert, ActivityIndicator } from 'react-native';
import { FolderLock, Plus, Trash2, X, Check } from 'lucide-react-native';
import { folderService, FolderDef, FolderPermission } from '../api/services';
import { colors, radius, spacing, type, shadow } from '../theme';

export const FolderPermissions: React.FC<{ userId: number }> = ({ userId }) => {
  const [perms, setPerms] = useState<FolderPermission[]>([]);
  const [defs, setDefs] = useState<FolderDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [showGrant, setShowGrant] = useState(false);
  const [granting, setGranting] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const [p, d] = await Promise.all([
        folderService.userPermissions(userId),
        folderService.folderDefs().catch(() => []),
      ]);
      setPerms(p || []);
      setDefs((d || []).filter((f) => f.is_active));
    } catch {
      setPerms([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const grant = async (folderNumber: number) => {
    setGranting(folderNumber);
    try {
      await folderService.grant(userId, folderNumber);
      setShowGrant(false);
      await load();
    } catch (e: any) {
      Alert.alert('Grant failed', e?.message || 'Could not grant folder access');
    } finally {
      setGranting(null);
    }
  };

  const revoke = (perm: FolderPermission) => {
    Alert.alert('Revoke access', `Remove access to "${perm.folder_name || `Folder ${perm.folder_number}`}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Revoke',
        style: 'destructive',
        onPress: async () => {
          try {
            await folderService.revoke(userId, perm.id);
            setPerms((prev) => prev.filter((p) => p.id !== perm.id));
          } catch (e: any) {
            Alert.alert('Failed', e?.message || 'Could not revoke');
          }
        },
      },
    ]);
  };

  const grantedNumbers = new Set(perms.filter((p) => !p.project_id).map((p) => p.folder_number));

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleWrap}>
          <FolderLock size={16} color={colors.muted} />
          <Text style={styles.title}>Document Folder Access</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{perms.length}</Text>
          </View>
        </View>
        <Pressable onPress={() => setShowGrant(true)} style={styles.addBtn}>
          <Plus size={14} color={colors.onInk} />
          <Text style={styles.addText}>Grant</Text>
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.faint} style={{ marginVertical: spacing.md }} />
      ) : perms.length === 0 ? (
        <Text style={styles.empty}>No folder access granted. This user sees no restricted documents.</Text>
      ) : (
        perms.map((p) => (
          <View key={p.id} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{p.folder_name || `Folder ${p.folder_number}`}</Text>
              <Text style={styles.rowSub}>
                {p.project_label ? `Project: ${p.project_label}` : 'All projects'}
                {p.granted_by_name ? ` · by ${p.granted_by_name}` : ''}
              </Text>
            </View>
            <Pressable onPress={() => revoke(p)} hitSlop={6} style={styles.iconBtn}>
              <Trash2 size={15} color={colors.lose} />
            </Pressable>
          </View>
        ))
      )}

      <Modal visible={showGrant} animationType="slide" transparent onRequestClose={() => setShowGrant(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Grant Folder Access</Text>
              <Pressable onPress={() => setShowGrant(false)} hitSlop={10}>
                <X size={20} color={colors.muted} />
              </Pressable>
            </View>
            {defs.length === 0 ? (
              <Text style={styles.empty}>No folders defined.</Text>
            ) : (
              defs.map((f) => {
                const already = grantedNumbers.has(f.folder_number);
                return (
                  <Pressable
                    key={f.folder_number}
                    disabled={already || granting !== null}
                    onPress={() => grant(f.folder_number)}
                    style={[styles.defRow, already && { opacity: 0.5 }]}
                  >
                    <Text style={styles.defName}>
                      {f.folder_number}. {f.folder_name}
                    </Text>
                    {granting === f.folder_number ? (
                      <ActivityIndicator size="small" color={colors.faint} />
                    ) : already ? (
                      <Check size={16} color={colors.win} />
                    ) : (
                      <Plus size={16} color={colors.muted} />
                    )}
                  </Pressable>
                );
              })
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius['2xl'], borderWidth: 1, borderColor: colors.borderSoft, padding: spacing.lg, ...shadow.card },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  titleWrap: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  title: { ...type.label, color: colors.muted },
  countBadge: { backgroundColor: colors.surfaceAlt, minWidth: 20, height: 18, paddingHorizontal: 6, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  countText: { ...type.small, color: colors.muted, fontWeight: '700', fontSize: 11 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.ink, paddingHorizontal: 12, height: 32, borderRadius: radius.full },
  addText: { color: colors.onInk, fontSize: 12, fontWeight: '700' },
  empty: { ...type.small, color: colors.muted, paddingVertical: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  rowTitle: { ...type.bodyStrong, color: colors.ink, fontSize: 13 },
  rowSub: { ...type.small, color: colors.muted, marginTop: 1 },
  iconBtn: { width: 32, height: 32, borderRadius: radius.md, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(28,25,23,0.4)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: radius['2xl'], borderTopRightRadius: radius['2xl'], padding: spacing.lg, paddingBottom: spacing['3xl'], maxHeight: '80%' },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  sheetTitle: { ...type.h2, color: colors.ink },
  defRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  defName: { ...type.body, color: colors.inkSoft },
});
