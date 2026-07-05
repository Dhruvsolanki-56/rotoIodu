/**
 * Reusable form kit for create/edit screens — mono styled.
 * TextField, TextArea, SwitchRow, SelectField (sync options or async search),
 * DateField (calendar modal), and SaveBar.
 */
import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  Modal,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Switch,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { ChevronDown, Search, X, Check, Calendar as CalIcon, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { colors, radius, spacing, type, shadow } from '../theme';

export interface Option {
  label: string;
  value: string | number;
  sub?: string;
}

export const FieldLabel: React.FC<{ children: React.ReactNode; required?: boolean }> = ({
  children,
  required,
}) => (
  <Text style={styles.label}>
    {children}
    {required ? <Text style={{ color: colors.lose }}> *</Text> : null}
  </Text>
);

export const TextField: React.FC<{
  label?: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  keyboardType?: any;
  autoCapitalize?: any;
  multiline?: boolean;
}> = ({ label, value, onChangeText, placeholder, required, keyboardType, autoCapitalize, multiline }) => (
  <View style={styles.fieldWrap}>
    {label ? <FieldLabel required={required}>{label}</FieldLabel> : null}
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={colors.faint}
      keyboardType={keyboardType}
      autoCapitalize={autoCapitalize}
      multiline={multiline}
      style={[styles.input, multiline && styles.inputMultiline]}
    />
  </View>
);

export const SwitchRow: React.FC<{
  label: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  hint?: string;
}> = ({ label, value, onValueChange, hint }) => (
  <View style={styles.switchRow}>
    <View style={{ flex: 1 }}>
      <Text style={styles.switchLabel}>{label}</Text>
      {hint ? <Text style={styles.switchHint}>{hint}</Text> : null}
    </View>
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ false: colors.borderStrong, true: colors.ink }}
      thumbColor={colors.surface}
    />
  </View>
);

export const SelectField: React.FC<{
  label?: string;
  placeholder?: string;
  required?: boolean;
  value?: string | number | null;
  display?: string; // current label to show
  options?: Option[];
  loadOptions?: (query: string) => Promise<Option[]>;
  onSelect: (opt: Option) => void;
  allowClear?: boolean;
  onClear?: () => void;
}> = ({
  label,
  placeholder = 'Select…',
  required,
  display,
  options,
  loadOptions,
  onSelect,
  allowClear,
  onClear,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [list, setList] = useState<Option[]>(options || []);
  const [loading, setLoading] = useState(false);
  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);

  const runLoad = useCallback(
    async (q: string) => {
      if (!loadOptions) {
        const lower = q.toLowerCase();
        setList((options || []).filter((o) => o.label.toLowerCase().includes(lower)));
        return;
      }
      setLoading(true);
      try {
        setList(await loadOptions(q));
      } finally {
        setLoading(false);
      }
    },
    [loadOptions, options],
  );

  useEffect(() => {
    if (!open) return;
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => runLoad(query), 250);
    return () => debounce.current && clearTimeout(debounce.current);
  }, [open, query, runLoad]);

  return (
    <View style={styles.fieldWrap}>
      {label ? <FieldLabel required={required}>{label}</FieldLabel> : null}
      <Pressable style={styles.select} onPress={() => { setOpen(true); setQuery(''); }}>
        <Text style={[styles.selectText, !display && { color: colors.faint }]} numberOfLines={1}>
          {display || placeholder}
        </Text>
        {allowClear && display ? (
          <Pressable onPress={onClear} hitSlop={10}>
            <X size={16} color={colors.faint} />
          </Pressable>
        ) : (
          <ChevronDown size={18} color={colors.faint} />
        )}
      </Pressable>

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{label || 'Select'}</Text>
              <Pressable onPress={() => setOpen(false)} hitSlop={10}>
                <X size={20} color={colors.muted} />
              </Pressable>
            </View>
            <View style={styles.modalSearch}>
              <Search size={18} color={colors.faint} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search…"
                placeholderTextColor={colors.faint}
                style={styles.modalSearchInput}
                autoFocus
              />
            </View>
            {loading ? (
              <ActivityIndicator color={colors.ink} style={{ marginVertical: spacing.xl }} />
            ) : (
              <FlatList
                data={list}
                keyExtractor={(o) => String(o.value)}
                keyboardShouldPersistTaps="handled"
                style={{ maxHeight: 380 }}
                ListEmptyComponent={<Text style={styles.modalEmpty}>No results</Text>}
                renderItem={({ item }) => (
                  <Pressable
                    style={styles.optionRow}
                    onPress={() => {
                      onSelect(item);
                      setOpen(false);
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.optionLabel}>{item.label}</Text>
                      {item.sub ? <Text style={styles.optionSub}>{item.sub}</Text> : null}
                    </View>
                  </Pressable>
                )}
              />
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

// ── Date field with a lightweight calendar modal ─────────────────────────────
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export const DateField: React.FC<{
  label?: string;
  value?: string | null; // ISO yyyy-mm-dd
  onChange: (iso: string) => void;
  required?: boolean;
  placeholder?: string;
}> = ({ label, value, onChange, required, placeholder = 'Select date' }) => {
  const [open, setOpen] = useState(false);
  const initial = value ? new Date(value) : new Date();
  const [view, setView] = useState({ y: initial.getFullYear(), m: initial.getMonth() });

  const display = value
    ? new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : '';

  const firstDow = new Date(view.y, view.m, 1).getDay();
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(firstDow).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const selectedStr = value ? new Date(value).toDateString() : '';

  const pick = (day: number) => {
    const d = new Date(view.y, view.m, day);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    onChange(iso);
    setOpen(false);
  };

  const shiftMonth = (delta: number) => {
    let m = view.m + delta;
    let y = view.y;
    if (m < 0) { m = 11; y--; }
    if (m > 11) { m = 0; y++; }
    setView({ y, m });
  };

  return (
    <View style={styles.fieldWrap}>
      {label ? <FieldLabel required={required}>{label}</FieldLabel> : null}
      <Pressable style={styles.select} onPress={() => setOpen(true)}>
        <Text style={[styles.selectText, !display && { color: colors.faint }]}>{display || placeholder}</Text>
        <CalIcon size={18} color={colors.faint} />
      </Pressable>

      <Modal visible={open} animationType="fade" transparent onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.calBackdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.calCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.calHeader}>
              <Pressable onPress={() => shiftMonth(-1)} hitSlop={10} style={styles.calNav}>
                <ChevronLeft size={18} color={colors.inkSoft} />
              </Pressable>
              <Text style={styles.calTitle}>
                {MONTHS[view.m]} {view.y}
              </Text>
              <Pressable onPress={() => shiftMonth(1)} hitSlop={10} style={styles.calNav}>
                <ChevronRight size={18} color={colors.inkSoft} />
              </Pressable>
            </View>
            <View style={styles.calDowRow}>
              {DOW.map((d, i) => (
                <Text key={i} style={styles.calDow}>
                  {d}
                </Text>
              ))}
            </View>
            <View style={styles.calGrid}>
              {cells.map((day, i) => {
                if (day === null) return <View key={i} style={styles.calCell} />;
                const isSel = new Date(view.y, view.m, day).toDateString() === selectedStr;
                return (
                  <Pressable key={i} style={styles.calCell} onPress={() => pick(day)}>
                    <View style={[styles.calDay, isSel && styles.calDaySel]}>
                      <Text style={[styles.calDayText, isSel && styles.calDayTextSel]}>{day}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
            <Pressable
              style={styles.calToday}
              onPress={() => {
                const t = new Date();
                setView({ y: t.getFullYear(), m: t.getMonth() });
                pick(t.getDate());
              }}
            >
              <Text style={styles.calTodayText}>Today</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

export const SaveBar: React.FC<{
  onSave: () => void;
  saving?: boolean;
  label?: string;
  disabled?: boolean;
}> = ({ onSave, saving, label = 'Save', disabled }) => (
  <View style={styles.saveBar}>
    <Pressable
      onPress={onSave}
      disabled={saving || disabled}
      style={({ pressed }) => [
        styles.saveBtn,
        (saving || disabled) && { opacity: 0.5 },
        pressed && { transform: [{ scale: 0.99 }] },
      ]}
    >
      {saving ? (
        <ActivityIndicator color={colors.onInk} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Check size={18} color={colors.onInk} />
          <Text style={styles.saveText}>{label}</Text>
        </View>
      )}
    </Pressable>
  </View>
);

export const FormKAV: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    {children}
  </KeyboardAvoidingView>
);

const styles = StyleSheet.create({
  fieldWrap: { gap: 7 },
  label: { ...type.label, color: colors.muted, paddingLeft: 2 },
  input: {
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    color: colors.ink,
    fontSize: 14,
    fontWeight: '600',
  },
  inputMultiline: { minHeight: 96, textAlignVertical: 'top' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  switchLabel: { ...type.bodyStrong, color: colors.ink },
  switchHint: { ...type.small, color: colors.muted, marginTop: 2 },
  select: {
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  selectText: { flex: 1, color: colors.ink, fontSize: 14, fontWeight: '600' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(28,25,23,0.4)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius['2xl'],
    borderTopRightRadius: radius['2xl'],
    padding: spacing.lg,
    paddingBottom: spacing['3xl'],
    maxHeight: '80%',
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  modalTitle: { ...type.h2, color: colors.ink },
  modalSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 46,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  modalSearchInput: { flex: 1, color: colors.ink, fontSize: 14, fontWeight: '500' },
  modalEmpty: { ...type.body, color: colors.muted, textAlign: 'center', padding: spacing.xl },
  optionRow: {
    paddingVertical: 14,
    paddingHorizontal: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  optionLabel: { ...type.bodyStrong, color: colors.ink },
  optionSub: { ...type.small, color: colors.muted, marginTop: 2 },
  calBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(28,25,23,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  calCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    width: '100%',
    maxWidth: 340,
    ...shadow.raised,
  },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  calNav: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calTitle: { ...type.h3, color: colors.ink },
  calDowRow: { flexDirection: 'row', marginBottom: spacing.sm },
  calDow: { flex: 1, textAlign: 'center', ...type.label, color: colors.faint },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calCell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  calDay: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  calDaySel: { backgroundColor: colors.ink },
  calDayText: { ...type.body, color: colors.inkSoft },
  calDayTextSel: { color: colors.onInk, fontWeight: '700' },
  calToday: {
    marginTop: spacing.md,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceAlt,
  },
  calTodayText: { ...type.small, color: colors.inkSoft, fontWeight: '700' },
  saveBar: {
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
    backgroundColor: colors.bg,
  },
  saveBtn: {
    height: 52,
    borderRadius: radius.lg,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.raised,
  },
  saveText: { color: colors.onInk, fontSize: 15, fontWeight: '700' },
});
