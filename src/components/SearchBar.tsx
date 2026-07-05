import React from 'react';
import { View, TextInput, StyleSheet, Pressable, ScrollView, Text } from 'react-native';
import { Search, X } from 'lucide-react-native';
import { colors, radius, spacing, type, shadow } from '../theme';

export const SearchBar: React.FC<{
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
}> = ({ value, onChangeText, placeholder = 'Search…' }) => (
  <View style={styles.wrap}>
    <Search size={18} color={colors.faint} strokeWidth={2.5} />
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={colors.faint}
      style={styles.input}
      autoCapitalize="none"
      returnKeyType="search"
    />
    {value ? (
      <Pressable onPress={() => onChangeText('')} hitSlop={10}>
        <X size={16} color={colors.faint} />
      </Pressable>
    ) : null}
  </View>
);

export interface ChipOption {
  key: string;
  label: string;
}

export const FilterChips: React.FC<{
  options: ChipOption[];
  active: string;
  onSelect: (key: string) => void;
}> = ({ options, active, onSelect }) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={styles.chipRow}
  >
    {options.map((opt) => {
      const isActive = opt.key === active;
      return (
        <Pressable
          key={opt.key}
          onPress={() => onSelect(opt.key)}
          style={[styles.chip, isActive && styles.chipActive]}
        >
          <Text style={[styles.chipText, isActive && styles.chipTextActive]}>{opt.label}</Text>
        </Pressable>
      );
    })}
  </ScrollView>
);

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 46,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    ...shadow.card,
  },
  input: { flex: 1, color: colors.ink, fontSize: 14, fontWeight: '500' },
  chipRow: { gap: spacing.sm, paddingVertical: 2 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { ...type.small, color: colors.muted, fontWeight: '600' },
  chipTextActive: { color: colors.onInk },
});
