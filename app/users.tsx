import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Modal, Alert } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Users as UsersIcon, ChevronRight, X } from 'lucide-react-native';
import { userService, AppUser } from '../src/api/services';
import { ROLE_LABEL, BackendUserRole } from '../src/types';
import { colors, radius, spacing, type, shadow } from '../src/theme';
import { DetailHeader } from '../src/components/DetailHeader';
import { Loading, EmptyState, Avatar, AddButton, Badge } from '../src/components/ui';
import { TextField, SelectField, SaveBar, FormKAV, Option } from '../src/components/form';
import { PressableScale, listEntering, Animated } from '../src/components/motion';
import { initials } from '../src/lib/format';

const ROLE_OPTIONS: Option[] = [
  { label: 'Admin', value: 'admin' },
  { label: 'Staff', value: 'staff' },
  { label: 'Sales Person', value: 'sales_person' },
];

export default function UsersScreen() {
  const router = useRouter();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const load = useCallback(async () => {
    try {
      setUsers(await userService.list());
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <View style={styles.safe}>
      <DetailHeader
        title="User Management"
        subtitle={`${users.length} users`}
        right={<AddButton onPress={() => setShowCreate(true)} />}
      />
      {loading ? (
        <Loading label="Loading users…" />
      ) : (
        <FlatList
          data={users}
          keyExtractor={(u) => String(u.id)}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<EmptyState icon={<UsersIcon size={26} color={colors.faint} />} title="No users" />}
          renderItem={({ item, index }) => (
            <Animated.View entering={listEntering(index)}>
            <PressableScale
              onPress={() => router.push(`/user/${item.id}`)}
              style={styles.row}
            >
              <Avatar text={initials(item.full_name)} />
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.name} numberOfLines={1}>
                  {item.full_name}
                </Text>
                <Text style={styles.email} numberOfLines={1}>
                  {item.email}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 5 }}>
                <Badge label={ROLE_LABEL[item.role as BackendUserRole] || item.role} />
                <View style={[styles.statusDot, { backgroundColor: item.is_active ? colors.winSoft : colors.loseSoft }]}>
                  <Text style={[styles.statusText, { color: item.is_active ? colors.win : colors.lose }]}>
                    {item.is_active ? 'Active' : 'Inactive'}
                  </Text>
                </View>
              </View>
              <ChevronRight size={18} color={colors.ghost} />
            </PressableScale>
            </Animated.View>
          )}
        />
      )}

      <CreateUserModal
        visible={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={() => {
          setShowCreate(false);
          load();
        }}
      />
    </View>
  );
}

const CreateUserModal: React.FC<{ visible: boolean; onClose: () => void; onCreated: () => void }> = ({
  visible,
  onClose,
  onCreated,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Option>({ label: 'Sales Person', value: 'sales_person' });
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setFullName('');
    setEmail('');
    setPassword('');
    setRole({ label: 'Sales Person', value: 'sales_person' });
  };

  const save = async () => {
    if (!fullName.trim() || !email.trim() || password.length < 6) {
      Alert.alert('Missing info', 'Name, a valid email, and a password (6+ chars) are required.');
      return;
    }
    setSaving(true);
    try {
      await userService.create({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        role: String(role.value),
      });
      reset();
      onCreated();
    } catch (e: any) {
      Alert.alert('Create failed', e?.message || 'Could not create user');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.safe}>
        <DetailHeaderless title="New User" onClose={onClose} />
        <FormKAV>
          <View style={styles.modalForm}>
            <TextField label="Full Name" required value={fullName} onChangeText={setFullName} placeholder="Jane Doe" />
            <TextField
              label="Email"
              required
              value={email}
              onChangeText={setEmail}
              placeholder="jane@company.com"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TextField
              label="Temporary Password"
              required
              value={password}
              onChangeText={setPassword}
              placeholder="Min. 6 characters"
            />
            <SelectField label="Role" required display={role.label} options={ROLE_OPTIONS} onSelect={setRole} />
          </View>
          <SaveBar onSave={save} saving={saving} label="Create User" />
        </FormKAV>
      </View>
    </Modal>
  );
};

// Lightweight header for the modal (no router back; uses a close handler).
const DetailHeaderless: React.FC<{ title: string; onClose: () => void }> = ({ title, onClose }) => (
  <View style={styles.modalHeader}>
    <Text style={styles.modalTitle}>{title}</Text>
    <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
      <X size={20} color={colors.muted} />
    </Pressable>
  </View>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing['3xl'] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    padding: spacing.md,
    ...shadow.card,
  },
  name: { ...type.bodyStrong, color: colors.ink },
  email: { ...type.small, color: colors.muted },
  statusDot: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full },
  statusText: { fontSize: 10, fontWeight: '700' },
  modalForm: { padding: spacing.lg, gap: spacing.lg, flex: 1 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing['3xl'],
    paddingBottom: spacing.md,
  },
  modalTitle: { ...type.h1, color: colors.ink },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
