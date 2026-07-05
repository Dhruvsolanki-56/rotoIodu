import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, Pressable, ScrollView } from 'react-native';
import { X, Check } from 'lucide-react-native';
import { colors, radius, spacing, type, shadow } from '../theme';

export interface FilterSection {
  key: string;
  label: string;
  options: string[];
}

export type Selections = Record<string, string[]>;

export const FilterSheet: React.FC<{
  visible: boolean;
  sections: FilterSection[];
  initial: Selections;
  onClose: () => void;
  onApply: (sel: Selections) => void;
}> = ({ visible, sections, initial, onClose, onApply }) => {
  const [sel, setSel] = useState<Selections>(initial);

  // Re-sync when reopened
  React.useEffect(() => {
    if (visible) setSel(initial);
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (key: string, value: string) => {
    setSel((prev) => {
      const cur = prev[key] || [];
      const next = cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value];
      return { ...prev, [key]: next };
    });
  };

  const total = Object.values(sel).reduce((s, arr) => s + arr.length, 0);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>Filters</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <Pressable onPress={() => setSel({})} hitSlop={8}>
                <Text style={styles.clear}>Clear</Text>
              </Pressable>
              <Pressable onPress={onClose} hitSlop={10}>
                <X size={20} color={colors.muted} />
              </Pressable>
            </View>
          </View>

          <ScrollView style={{ maxHeight: 460 }} showsVerticalScrollIndicator={false}>
            {sections.map((section) => (
              <View key={section.key} style={styles.section}>
                <Text style={styles.sectionLabel}>{section.label}</Text>
                <View style={styles.chips}>
                  {section.options.length === 0 ? (
                    <Text style={styles.noneText}>None available</Text>
                  ) : (
                    section.options.map((opt) => {
                      const active = (sel[section.key] || []).includes(opt);
                      return (
                        <Pressable
                          key={opt}
                          onPress={() => toggle(section.key, opt)}
                          style={[styles.chip, active && styles.chipActive]}
                        >
                          {active ? <Check size={12} color={colors.onInk} /> : null}
                          <Text style={[styles.chipText, active && styles.chipTextActive]} numberOfLines={1}>
                            {opt}
                          </Text>
                        </Pressable>
                      );
                    })
                  )}
                </View>
              </View>
            ))}
          </ScrollView>

          <Pressable
            onPress={() => onApply(sel)}
            style={({ pressed }) => [styles.apply, pressed && { transform: [{ scale: 0.99 }] }]}
          >
            <Text style={styles.applyText}>Apply{total > 0 ? ` (${total})` : ''}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(28,25,23,0.4)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius['2xl'],
    borderTopRightRadius: radius['2xl'],
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    maxHeight: '85%',
  },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, alignSelf: 'center', marginBottom: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  title: { ...type.h2, color: colors.ink },
  clear: { ...type.small, color: colors.muted, fontWeight: '700' },
  section: { marginBottom: spacing.lg },
  sectionLabel: { ...type.label, color: colors.muted, marginBottom: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  noneText: { ...type.small, color: colors.faint },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: '100%',
  },
  chipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { ...type.small, color: colors.muted, fontWeight: '600', flexShrink: 1 },
  chipTextActive: { color: colors.onInk },
  apply: {
    height: 52,
    borderRadius: radius.lg,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
    ...shadow.raised,
  },
  applyText: { color: colors.onInk, fontSize: 15, fontWeight: '700' },
});
