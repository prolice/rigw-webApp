import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { toYmd } from '@/lib/dates';
import { shortDate } from '@/lib/dates';
import { colors, radius, spacing } from '@/theme/colors';

/**
 * Champ de date : ouvre le sélecteur natif et renvoie une valeur Y-m-d.
 * Léger wrapper autour de @react-native-community/datetimepicker.
 */
export function DateField({
  value,
  onChange,
  placeholder = 'Choisir une date',
}: {
  value: string; // Y-m-d ('' = vide)
  onChange: (ymd: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const current = value ? new Date(value + 'T00:00:00') : new Date();

  return (
    <>
      <Pressable style={styles.field} onPress={() => setOpen(true)}>
        <Text style={value ? styles.value : styles.placeholder}>
          {value ? shortDate(value) : placeholder}
        </Text>
      </Pressable>
      {open && (
        <DateTimePicker
          value={isNaN(current.getTime()) ? new Date() : current}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          onChange={(event, date) => {
            // Android ferme automatiquement ; iOS reste inline.
            if (Platform.OS !== 'ios') setOpen(false);
            if (event.type === 'set' && date) onChange(toYmd(date));
            else if (Platform.OS === 'ios' && date) onChange(toYmd(date));
          }}
        />
      )}
      {Platform.OS === 'ios' && open && (
        <Pressable onPress={() => setOpen(false)}>
          <Text style={styles.done}>OK</Text>
        </Pressable>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
  },
  value: { fontSize: 16, color: colors.textPrimary, fontWeight: '600' },
  placeholder: { fontSize: 16, color: colors.textMuted },
  done: { color: colors.red, fontWeight: '700', textAlign: 'right', padding: spacing.sm },
});
