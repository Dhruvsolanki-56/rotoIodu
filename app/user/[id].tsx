import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Switch } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Power, Trash2, ShieldCheck } from 'lucide-react-native';
import { userService, AppUser } from '../../src/api/services';
import { useAuth } from '../../src/auth/AuthContext';
import { ROLE_LABEL, BackendUserRole } from '../../src/types';
import { colors, radius, spacing, type, shadow } from '../../src/theme';
import { DetailHeader } from '../../src/components/DetailHeader';
import { Card, Avatar, Badge, Loading } from '../../src/components/ui';
import { TextField, SelectField, SaveBar, FormKAV, Option } from '../../src/components/form';
import { FolderPermissions } from '../../src/components/FolderPermissions';
import { initials } from '../../src/lib/format';

const ROLE_OPTIONS: Option[] = [
  { label: 'Admin', value: 'admin' },
  { label: 'Staff', value: 'staff' },
  { label: 'Sales Person', value: 'sales_person' },
];

const PERM_GROUPS: { title: string; keys: [string, string][] }[] = [
  {
    title: 'User Management',
    keys: [
      ['create_users', 'Create users'],
      ['edit_users', 'Edit users'],
      ['deactivate_users', 'Deactivate users'],
      ['reset_passwords', 'Reset passwords'],
      ['assign_admin_role', 'Assign admin role'],
    ],
  },
  {
    title: 'Deals & Customers',
    keys: [
      ['view_deals', 'View deals'],
      ['manage_deals', 'Manage deals'],
      ['delete_deals', 'Delete deals'],
      ['manage_deal_documents', 'Manage deal documents'],
      ['view_customers', 'View customers'],
      ['manage_customers', 'Manage customers'],
      ['delete_customers', 'Delete customers'],
    ],
  },
  {
    title: 'Projects & Production',
    keys: [
      ['view_projects', 'View projects'],
      ['manage_projects', 'Manage projects'],
      ['delete_projects', 'Delete projects'],
      ['view_production', 'View production'],
      ['manage_production', 'Manage production'],
      ['delete_production', 'Delete production'],
      ['view_equipment', 'View equipment'],
      ['manage_equipment', 'Manage equipment'],
      ['delete_equipment', 'Delete equipment'],
      ['view_items_analytics', 'View item analytics'],
    ],
  },
  {
    title: 'Finance',
    keys: [
      ['view_finance', 'View finance'],
      ['manage_invoices', 'Manage invoices'],
      ['record_payments', 'Record payments'],
      ['generate_pdfs', 'Generate PDFs'],
    ],
  },
  {
    title: 'Reports & Settings',
    keys: [
      ['view_reports', 'View reports'],
      ['export_data', 'Export data'],
      ['system_settings', 'System settings'],
    ],
  },
  {
    title: 'Tasks',
    keys: [
      ['view_tasks', 'View tasks'],
      ['manage_tasks', 'Manage tasks'],
    ],
  },
  {
    title: 'Data Scope',
    keys: [['own_data_only', 'Restrict to own data only']],
  },
];

export default function UserDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user: me } = useAuth();
  const isSuperAdmin = me?.role === 'super_admin';

  const [u, setU] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Option | null>(null);

  const [perms, setPerms] = useState<Record<string, boolean>>({});
  const [permsLoaded, setPermsLoaded] = useState(false);
  const [savingPerms, setSavingPerms] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await userService.get(Number(id));
      setU(data);
      setFullName(data.full_name);
      setEmail(data.email);
      setRole({ label: ROLE_LABEL[data.role as BackendUserRole] || data.role, value: data.role });
      if (isSuperAdmin && data.role !== 'super_admin') {
        const p = await userService.getPermissions(Number(id)).catch(() => null);
        if (p) {
          setPerms(p.effective || {});
          setPermsLoaded(true);
        }
      }
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to load user');
    } finally {
      setLoading(false);
    }
  }, [id, isSuperAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  const saveProfile = async () => {
    if (!u) return;
    setSaving(true);
    try {
      const updated = await userService.update(u.id, {
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        role: role?.value,
      });
      setU(updated);
      Alert.alert('Saved', 'User updated.');
    } catch (e: any) {
      Alert.alert('Save failed', e?.message || 'Could not update user');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async () => {
    if (!u) return;
    try {
      const updated = u.is_active ? await userService.deactivate(u.id) : await userService.activate(u.id);
      setU(updated);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Could not change status');
    }
  };

  const remove = () => {
    if (!u) return;
    Alert.alert('Delete user', `Delete ${u.full_name}? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await userService.remove(u.id);
            router.back();
          } catch (e: any) {
            Alert.alert('Delete failed', e?.message || 'Could not delete user');
          }
        },
      },
    ]);
  };

  const savePerms = async () => {
    if (!u) return;
    setSavingPerms(true);
    try {
      await userService.setPermissions(u.id, perms);
      Alert.alert('Saved', 'Permissions updated.');
    } catch (e: any) {
      Alert.alert('Save failed', e?.message || 'Could not update permissions');
    } finally {
      setSavingPerms(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.safe}>
        <DetailHeader title="User" />
        <Loading label="Loading…" />
      </View>
    );
  }
  if (!u) {
    return (
      <View style={styles.safe}>
        <DetailHeader title="User" />
        <Text style={styles.notFound}>User not found.</Text>
      </View>
    );
  }

  const isSelf = me?.id === u.id;
  const isTargetSuper = u.role === 'super_admin';

  return (
    <View style={styles.safe}>
      <DetailHeader title="User" subtitle={u.username} />
      <FormKAV>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Card style={{ alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl }}>
            <Avatar text={initials(u.full_name)} size={64} />
            <Text style={styles.name}>{u.full_name}</Text>
            <Badge label={ROLE_LABEL[u.role as BackendUserRole] || u.role} />
          </Card>

          {!isTargetSuper && (
            <Card>
              <Text style={styles.cardTitle}>Profile</Text>
              <View style={{ gap: spacing.lg }}>
                <TextField label="Full Name" value={fullName} onChangeText={setFullName} />
                <TextField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
                <SelectField label="Role" display={role?.label} options={ROLE_OPTIONS} onSelect={setRole} />
                <Pressable
                  onPress={saveProfile}
                  disabled={saving}
                  style={({ pressed }) => [styles.inlineSave, saving && { opacity: 0.5 }, pressed && { opacity: 0.8 }]}
                >
                  <Text style={styles.inlineSaveText}>{saving ? 'Saving…' : 'Save Profile'}</Text>
                </Pressable>
              </View>
            </Card>
          )}

          {/* Status */}
          {!isTargetSuper && !isSelf && (
            <Card>
              <View style={styles.statusRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>Account Status</Text>
                  <Text style={styles.statusHint}>
                    {u.is_active ? 'Active — can log in.' : 'Inactive — login blocked.'}
                  </Text>
                </View>
                <Pressable
                  onPress={toggleActive}
                  style={[styles.statusBtn, { backgroundColor: u.is_active ? colors.loseSoft : colors.winSoft }]}
                >
                  <Power size={15} color={u.is_active ? colors.lose : colors.win} />
                  <Text style={[styles.statusBtnText, { color: u.is_active ? colors.lose : colors.win }]}>
                    {u.is_active ? 'Deactivate' : 'Activate'}
                  </Text>
                </Pressable>
              </View>
            </Card>
          )}

          {/* Permissions (super admin only, non-super target) */}
          {isSuperAdmin && !isTargetSuper && permsLoaded && (
            <Card>
              <View style={styles.permHeader}>
                <ShieldCheck size={16} color={colors.muted} />
                <Text style={styles.cardTitle}>Permissions</Text>
              </View>
              {PERM_GROUPS.map((group) => (
                <View key={group.title} style={styles.permGroup}>
                  <Text style={styles.permGroupTitle}>{group.title}</Text>
                  {group.keys.map(([key, label]) => (
                    <View key={key} style={styles.permRow}>
                      <Text style={styles.permLabel}>{label}</Text>
                      <Switch
                        value={!!perms[key]}
                        onValueChange={(v) => setPerms((prev) => ({ ...prev, [key]: v }))}
                        trackColor={{ false: colors.borderStrong, true: colors.ink }}
                        thumbColor={colors.surface}
                      />
                    </View>
                  ))}
                </View>
              ))}
              <Pressable
                onPress={savePerms}
                disabled={savingPerms}
                style={({ pressed }) => [styles.inlineSave, savingPerms && { opacity: 0.5 }, pressed && { opacity: 0.8 }]}
              >
                <Text style={styles.inlineSaveText}>{savingPerms ? 'Saving…' : 'Save Permissions'}</Text>
              </Pressable>
            </Card>
          )}

          {/* Customer document folder access */}
          {!isTargetSuper && <FolderPermissions userId={u.id} />}

          {/* Delete */}
          {!isTargetSuper && !isSelf && (
            <Pressable onPress={remove} style={({ pressed }) => [styles.deleteBtn, pressed && { opacity: 0.7 }]}>
              <Trash2 size={16} color={colors.lose} />
              <Text style={styles.deleteText}>Delete User</Text>
            </Pressable>
          )}
        </ScrollView>
      </FormKAV>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing['3xl'], gap: spacing.md },
  notFound: { ...type.body, color: colors.muted, textAlign: 'center', marginTop: spacing['3xl'] },
  name: { ...type.h2, color: colors.ink },
  cardTitle: { ...type.h3, color: colors.ink },
  inlineSave: {
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineSaveText: { color: colors.onInk, fontSize: 14, fontWeight: '700' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  statusHint: { ...type.small, color: colors.muted, marginTop: 3 },
  statusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radius.md,
  },
  statusBtnText: { fontSize: 13, fontWeight: '700' },
  permHeader: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: spacing.sm },
  permGroup: { marginTop: spacing.md, gap: 2 },
  permGroupTitle: { ...type.label, color: colors.faint, marginBottom: 4 },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  permLabel: { ...type.body, color: colors.inkSoft, flex: 1 },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 50,
    borderRadius: radius.lg,
    backgroundColor: colors.loseSoft,
    borderWidth: 1,
    borderColor: '#fecdd3',
  },
  deleteText: { color: colors.lose, fontSize: 14, fontWeight: '700' },
});
