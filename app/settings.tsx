import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  Alert,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import {
  Lock,
  LogOut,
  ShieldCheck,
  Mail,
  User as UserIcon,
  AtSign,
  Building2,
  CreditCard,
  FileText,
  Save,
  Upload,
  X,
  Calendar,
  Clock,
  Check,
  Camera,
} from 'lucide-react-native';
import { useAuth } from '../src/auth/AuthContext';
import { authService, settingsService } from '../src/api/services';
import { ROLE_LABEL } from '../src/types';
import type { GlobalInvoiceSettings } from '../src/types';
import { colors, radius, spacing, type, shadow } from '../src/theme';
import { DetailHeader } from '../src/components/DetailHeader';
import { Card, Avatar, Row, Divider } from '../src/components/ui';
import { initials } from '../src/lib/format';

// ── Shared input ─────────────────────────────────────────────────────────────

const Input: React.FC<{
  placeholder: string;
  value: string;
  onChangeText: (v: string) => void;
  secureTextEntry?: boolean;
  keyboardType?: any;
  multiline?: boolean;
}> = ({ placeholder, value, onChangeText, secureTextEntry, keyboardType, multiline }) => (
  <TextInput
    placeholder={placeholder}
    placeholderTextColor={colors.faint}
    value={value}
    onChangeText={onChangeText}
    secureTextEntry={secureTextEntry}
    keyboardType={keyboardType}
    multiline={multiline}
    style={[s.input, multiline && { height: 80, textAlignVertical: 'top', paddingTop: 12 }]}
  />
);

const FieldRow: React.FC<{
  label: string;
  hint?: string;
  children: React.ReactNode;
}> = ({ label, hint, children }) => (
  <View style={s.fieldRow}>
    <View style={s.fieldLabelWrap}>
      <Text style={s.fieldLabel}>{label}</Text>
      {hint ? <Text style={s.fieldHint}>{hint}</Text> : null}
    </View>
    {children}
  </View>
);

const SectionTitle: React.FC<{
  icon: React.ComponentType<any>;
  iconColor: string;
  iconBg: string;
  title: string;
  description?: string;
}> = ({ icon: Icon, iconColor, iconBg, title, description }) => (
  <View style={s.sectionHeader}>
    <View style={[s.sectionIcon, { backgroundColor: iconBg }]}>
      <Icon size={14} color={iconColor} />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={s.sectionTitle}>{title}</Text>
      {description ? <Text style={s.sectionDesc}>{description}</Text> : null}
    </View>
  </View>
);

// ── Tab type ─────────────────────────────────────────────────────────────────

type TabId = 'profile' | 'company' | 'deals';

const TABS: { id: TabId; label: string }[] = [
  { id: 'profile', label: 'Profile' },
  { id: 'company', label: 'Company' },
  { id: 'deals', label: 'Alerts' },
];

// ── Image Upload Component ───────────────────────────────────────────────────

const ImageUploadField: React.FC<{
  label: string;
  hint?: string;
  value: string;
  onUploaded: (url: string) => void;
  onRemove: () => void;
  field: string;
}> = ({ label, hint, value, onUploaded, onRemove, field }) => {
  const [uploading, setUploading] = useState(false);

  const pick = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Camera roll access is required to upload images.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: true,
    });
    if (result.canceled || !result.assets?.[0]) return;

    setUploading(true);
    try {
      const { url } = await settingsService.uploadSettingsImage(field, result.assets[0].uri);
      onUploaded(url);
    } catch (e: any) {
      Alert.alert('Upload failed', e?.message || 'Could not upload image');
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={s.uploadWrap}>
      <View style={s.uploadLabelRow}>
        <View>
          <Text style={s.fieldLabel}>{label}</Text>
          {hint ? <Text style={s.fieldHint}>{hint}</Text> : null}
        </View>
        {value ? (
          <Pressable onPress={onRemove} hitSlop={8}>
            <Text style={s.removeText}>
              <X size={10} color={colors.lose} /> Remove
            </Text>
          </Pressable>
        ) : null}
      </View>

      {uploading ? (
        <View style={s.uploadPlaceholder}>
          <ActivityIndicator size="small" color={colors.ink} />
          <Text style={s.uploadPlaceholderText}>Uploading…</Text>
        </View>
      ) : value ? (
        <View style={s.uploadPreview}>
          <Image
            source={{ uri: value }}
            style={s.uploadImage}
            resizeMode="contain"
          />
          <Pressable onPress={pick} style={s.changeBtn}>
            <Text style={s.changeBtnText}>Change</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable onPress={pick} style={s.uploadPlaceholder}>
          <Camera size={18} color={colors.faint} />
          <Text style={s.uploadPlaceholderText}>Tap to upload image</Text>
          <Text style={[s.fieldHint, { marginTop: 2 }]}>PNG, JPG · Max 5 MB</Text>
        </Pressable>
      )}
    </View>
  );
};

// ── Profile Tab ──────────────────────────────────────────────────────────────

const ProfileTab: React.FC = () => {
  const { user, logout } = useAuth();
  const [oldPwd, setOldPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);

  const changePassword = async () => {
    if (!oldPwd || !newPwd) return;
    if (newPwd.length < 6) {
      Alert.alert('Weak password', 'New password must be at least 6 characters.');
      return;
    }
    if (newPwd !== confirm) {
      Alert.alert('Mismatch', 'New password and confirmation do not match.');
      return;
    }
    setSaving(true);
    try {
      await authService.changePassword(oldPwd, newPwd);
      Alert.alert('Success', 'Your password has been updated.');
      setOldPwd('');
      setNewPwd('');
      setConfirm('');
    } catch (e: any) {
      Alert.alert('Failed', e?.message || 'Could not change password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* Profile card */}
      <Card style={{ alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl }}>
        <Avatar text={initials(user?.full_name || user?.username)} size={64} />
        <Text style={s.name}>{user?.full_name}</Text>
        <View style={s.roleBadge}>
          <ShieldCheck size={12} color={colors.muted} />
          <Text style={s.roleText}>{user ? ROLE_LABEL[user.role] : ''}</Text>
        </View>
      </Card>

      {/* Account */}
      <Card>
        <Text style={s.cardSectionTitle}>Account</Text>
        <Row
          label="Username"
          value={
            <View style={s.iconValue}>
              <AtSign size={13} color={colors.faint} />
              <Text style={s.valueText}>{user?.username}</Text>
            </View>
          }
        />
        <Divider />
        <Row
          label="Email"
          value={
            <View style={s.iconValue}>
              <Mail size={13} color={colors.faint} />
              <Text style={s.valueText} numberOfLines={1}>{user?.email}</Text>
            </View>
          }
        />
      </Card>

      {/* Change password */}
      <Card>
        <View style={s.sectionTitleRow}>
          <Lock size={15} color={colors.muted} />
          <Text style={s.cardSectionTitle}>Change Password</Text>
        </View>
        <Input placeholder="Current password" value={oldPwd} onChangeText={setOldPwd} secureTextEntry />
        <Input placeholder="New password (min. 6 chars)" value={newPwd} onChangeText={setNewPwd} secureTextEntry />
        <Input placeholder="Confirm new password" value={confirm} onChangeText={setConfirm} secureTextEntry />
        <Pressable
          onPress={changePassword}
          disabled={saving || !oldPwd || !newPwd}
          style={({ pressed }) => [
            s.saveBtn,
            (saving || !oldPwd || !newPwd) && { opacity: 0.5 },
            pressed && { transform: [{ scale: 0.98 }] },
          ]}
        >
          {saving ? (
            <ActivityIndicator color={colors.onInk} />
          ) : (
            <Text style={s.saveText}>Update Password</Text>
          )}
        </Pressable>
      </Card>

      {/* Logout */}
      <Pressable
        onPress={() =>
          Alert.alert('Log out', 'Are you sure?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Log out', style: 'destructive', onPress: () => logout() },
          ])
        }
        style={({ pressed }) => [s.logout, pressed && { opacity: 0.7 }]}
      >
        <LogOut size={18} color={colors.lose} />
        <Text style={s.logoutText}>Log Out</Text>
      </Pressable>
    </>
  );
};

// ── Company & Invoice Tab ────────────────────────────────────────────────────

const CompanyInvoiceTab: React.FC = () => {
  const [inv, setInv] = useState<Partial<GlobalInvoiceSettings>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    settingsService
      .getInvoiceSettings()
      .then((s) => setInv(s))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const field = (key: keyof GlobalInvoiceSettings) => ({
    value: String(inv[key] ?? ''),
    onChangeText: (v: string) => setInv((p) => ({ ...p, [key]: v })),
  });

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await settingsService.updateInvoiceSettings(inv);
      setInv(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={{ padding: spacing['3xl'], alignItems: 'center' }}>
        <ActivityIndicator color={colors.ink} />
        <Text style={[s.fieldHint, { marginTop: spacing.md }]}>Loading settings…</Text>
      </View>
    );
  }

  return (
    <>
      {/* Company Details */}
      <Card>
        <SectionTitle
          icon={Building2}
          iconColor="#7c3aed"
          iconBg="#f5f3ff"
          title="Company Details"
          description="Appears on generated invoices"
        />
        <FieldRow label="Company Name">
          <Input placeholder="Rototech Engineers Pvt Ltd" {...field('company_name')} />
        </FieldRow>
        <FieldRow label="GSTIN">
          <Input placeholder="27XXXXX0000X1ZX" {...field('company_gstin')} />
        </FieldRow>
        <FieldRow label="PAN">
          <Input placeholder="AAAAA0000A" {...field('company_pan')} />
        </FieldRow>
        <FieldRow label="State">
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 2 }}>
              <Input placeholder="Maharashtra" {...field('company_state')} />
            </View>
            <View style={{ flex: 1 }}>
              <Input placeholder="Code (27)" {...field('company_state_code')} />
            </View>
          </View>
        </FieldRow>
        <FieldRow label="Email">
          <Input placeholder="accounts@company.com" keyboardType="email-address" {...field('company_email')} />
        </FieldRow>
        <FieldRow label="Phone">
          <Input placeholder="+91 98765 43210" keyboardType="phone-pad" {...field('company_phone')} />
        </FieldRow>
        <FieldRow label="Address">
          <Input placeholder="Plot No. 1, Industrial Area…" multiline {...field('company_address')} />
        </FieldRow>
      </Card>

      {/* Logo & Signature */}
      <Card>
        <SectionTitle
          icon={FileText}
          iconColor="#4f46e5"
          iconBg="#eef2ff"
          title="Logo & Signature"
          description="Images on generated invoice PDFs"
        />
        <ImageUploadField
          label="Company Logo"
          hint="Shown in top-left of invoices"
          value={(inv.logo_url as string) || ''}
          onUploaded={(url) => setInv((p) => ({ ...p, logo_url: url }))}
          onRemove={() => setInv((p) => ({ ...p, logo_url: '' }))}
          field="company_logo"
        />
        <View style={{ height: 12 }} />
        <ImageUploadField
          label="Authorized Signature"
          hint="Shown in signature section of invoices"
          value={(inv.signature_url as string) || ''}
          onUploaded={(url) => setInv((p) => ({ ...p, signature_url: url }))}
          onRemove={() => setInv((p) => ({ ...p, signature_url: '' }))}
          field="authorized_signature"
        />
      </Card>

      {/* Bank Details */}
      <Card>
        <SectionTitle
          icon={CreditCard}
          iconColor="#059669"
          iconBg="#ecfdf5"
          title="Bank Details"
          description="Shown in invoice payment section"
        />
        {[
          { label: 'Bank Name', key: 'bank_name' as const, ph: 'HDFC Bank' },
          { label: 'Account Holder', key: 'bank_account_holder' as const, ph: 'Rototech Engineering' },
          { label: 'Account Number', key: 'bank_account_number' as const, ph: '50200012345678' },
          { label: 'IFSC Code', key: 'bank_ifsc' as const, ph: 'HDFC0001234' },
          { label: 'Branch', key: 'bank_branch' as const, ph: 'Pune Main Branch' },
        ].map(({ label, key, ph }) => (
          <FieldRow key={key} label={label}>
            <Input placeholder={ph} {...field(key)} />
          </FieldRow>
        ))}
      </Card>

      {/* Invoice Numbering & Tax */}
      <Card>
        <SectionTitle
          icon={FileText}
          iconColor="#d97706"
          iconBg="#fffbeb"
          title="Invoice Numbering & Tax"
          description="Controls serial numbers and default GST"
        />
        <FieldRow label="Invoice Prefix" hint="e.g. INV → INV-2025-0001">
          <Input placeholder="INV" {...field('invoice_prefix')} />
        </FieldRow>
        <FieldRow label="Next Invoice #" hint="Auto-increments on finalize">
          <Input
            placeholder="1"
            keyboardType="number-pad"
            value={String(inv.next_invoice_number ?? '')}
            onChangeText={(v) => setInv((p) => ({ ...p, next_invoice_number: Number(v) || undefined }))}
          />
        </FieldRow>
        <FieldRow label="Default GST %" hint="Split as CGST + SGST">
          <Input
            placeholder="18"
            keyboardType="decimal-pad"
            value={String(inv.default_gst_rate ?? '')}
            onChangeText={(v) => setInv((p) => ({ ...p, default_gst_rate: Number(v) || undefined }))}
          />
        </FieldRow>
        <FieldRow label="Terms & Conditions">
          <Input placeholder="1. Payment due within 30 days…" multiline {...field('terms_and_conditions')} />
        </FieldRow>
      </Card>

      {/* Save button */}
      <Pressable
        onPress={handleSave}
        disabled={saving}
        style={({ pressed }) => [
          s.saveBtn,
          saved && { backgroundColor: '#059669' },
          saving && { opacity: 0.6 },
          pressed && { transform: [{ scale: 0.98 }] },
        ]}
      >
        {saving ? (
          <ActivityIndicator color={colors.onInk} />
        ) : saved ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Check size={16} color={colors.onInk} />
            <Text style={s.saveText}>Saved!</Text>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Save size={16} color={colors.onInk} />
            <Text style={s.saveText}>Save Invoice Settings</Text>
          </View>
        )}
      </Pressable>
    </>
  );
};

// ── Deals Follow-up Tab ──────────────────────────────────────────────────────

const FOLLOWUP_KEY = 'followup_config';

interface FollowupConfig {
  followup_days: number;
  enabled: boolean;
}

const DealsAlertTab: React.FC = () => {
  const [config, setConfig] = useState<FollowupConfig>({ followup_days: 7, enabled: true });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(FOLLOWUP_KEY)
      .then((raw) => {
        if (raw) setConfig({ followup_days: 7, enabled: true, ...JSON.parse(raw) });
      })
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    await AsyncStorage.setItem(FOLLOWUP_KEY, JSON.stringify(config));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <>
      {/* Info banner */}
      <Card style={s.infoBanner}>
        <Calendar size={16} color={colors.ink} />
        <View style={{ flex: 1 }}>
          <Text style={s.infoBannerTitle}>Deal Attention Alerts</Text>
          <Text style={s.infoBannerDesc}>
            Configure how many days after a deal is added before it appears in the Dashboard's attention alerts.
          </Text>
        </View>
      </Card>

      <Card>
        <SectionTitle
          icon={Clock}
          iconColor="#2563eb"
          iconBg="#eff6ff"
          title="Follow-up Days"
          description="Dashboard alerts for deals needing attention"
        />

        <FieldRow label="Follow-up After" hint="Pending deals older than this will be flagged">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 90 }}>
              <Input
                placeholder="7"
                keyboardType="number-pad"
                value={String(config.followup_days)}
                onChangeText={(v) =>
                  setConfig((p) => ({ ...p, followup_days: Math.max(1, Number(v) || 1) }))
                }
              />
            </View>
            <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '600' }}>days</Text>
          </View>
        </FieldRow>

        <FieldRow label="Enable Alerts" hint="Show follow-up alerts on dashboard">
          <Pressable
            onPress={() => setConfig((p) => ({ ...p, enabled: !p.enabled }))}
            style={[s.toggle, config.enabled && s.toggleOn]}
          >
            <View style={[s.toggleKnob, config.enabled && s.toggleKnobOn]} />
          </Pressable>
        </FieldRow>

        {/* Current config summary */}
        <View style={s.configSummary}>
          <Text style={s.configSummaryText}>
            <Text style={{ fontWeight: '800', color: colors.inkSoft }}>Current: </Text>
            {config.enabled
              ? `Deals pending for ${config.followup_days} day${config.followup_days !== 1 ? 's' : ''} will be flagged`
              : 'Follow-up alerts disabled'}
          </Text>
        </View>
      </Card>

      <Pressable
        onPress={handleSave}
        style={({ pressed }) => [
          s.saveBtn,
          saved && { backgroundColor: '#059669' },
          pressed && { transform: [{ scale: 0.98 }] },
        ]}
      >
        {saved ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Check size={16} color={colors.onInk} />
            <Text style={s.saveText}>Saved!</Text>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Save size={16} color={colors.onInk} />
            <Text style={s.saveText}>Save</Text>
          </View>
        )}
      </Pressable>
    </>
  );
};

// ── Main Settings Screen ─────────────────────────────────────────────────────

export default function SettingsScreen() {
  const [tab, setTab] = useState<TabId>('profile');

  return (
    <View style={s.safe}>
      <DetailHeader title="Settings" />
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          {/* Tab bar */}
          <View style={s.tabBar}>
            {TABS.map((t) => (
              <Pressable
                key={t.id}
                onPress={() => setTab(t.id)}
                style={[s.tab, tab === t.id && s.tabActive]}
              >
                <Text style={[s.tabText, tab === t.id && s.tabTextActive]}>{t.label}</Text>
              </Pressable>
            ))}
          </View>

          {tab === 'profile' && <ProfileTab />}
          {tab === 'company' && <CompanyInvoiceTab />}
          {tab === 'deals' && <DealsAlertTab />}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: 100, gap: spacing.md },

  // Tabs
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    padding: 3,
    ...shadow.card,
  },
  tab: {
    flex: 1,
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: {
    backgroundColor: colors.ink,
    ...shadow.card,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.muted,
  },
  tabTextActive: {
    color: colors.onInk,
    fontWeight: '800',
  },

  // Profile
  name: { ...type.h2, color: colors.ink },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  roleText: { ...type.small, color: colors.muted, fontWeight: '700' },
  cardSectionTitle: { ...type.label, color: colors.muted, marginBottom: spacing.sm },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: spacing.sm },
  iconValue: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  valueText: { ...type.bodyStrong, color: colors.ink },

  // Fields
  input: {
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSunken,
    paddingHorizontal: spacing.md,
    color: colors.ink,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  fieldRow: {
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  fieldLabelWrap: { marginBottom: 6 },
  fieldLabel: { fontSize: 12, fontWeight: '800', color: colors.inkSoft },
  fieldHint: { fontSize: 10, color: colors.faint, marginTop: 2 },

  // Section headers
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingBottom: spacing.md,
    marginBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  sectionIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: colors.ink },
  sectionDesc: { fontSize: 11, color: colors.muted, marginTop: 1 },

  // Image upload
  uploadWrap: { paddingVertical: 8 },
  uploadLabelRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  removeText: { fontSize: 11, fontWeight: '700', color: colors.lose },
  uploadPlaceholder: {
    height: 80,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.borderSoft,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  uploadPlaceholderText: { fontSize: 12, fontWeight: '600', color: colors.muted },
  uploadPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surfaceAlt,
  },
  uploadImage: { width: 60, height: 48, borderRadius: radius.sm },
  changeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  changeBtnText: { fontSize: 11, fontWeight: '700', color: colors.ink },

  // Buttons
  saveBtn: {
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  saveText: { color: colors.onInk, fontSize: 14, fontWeight: '700' },
  logout: {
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
  logoutText: { color: colors.lose, fontSize: 14, fontWeight: '700' },

  // Deals alert
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#f5f5f4',
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoBannerTitle: { fontSize: 14, fontWeight: '800', color: '#4c1d95' },
  infoBannerDesc: { fontSize: 12, color: colors.ink, marginTop: 4, lineHeight: 18 },
  toggle: {
    width: 48,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.border,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleOn: { backgroundColor: colors.ink },
  toggleKnob: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#ffffff',
    ...shadow.card,
  },
  toggleKnobOn: { alignSelf: 'flex-end' },
  configSummary: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
  },
  configSummaryText: { fontSize: 12, color: colors.muted, lineHeight: 17 },
});
