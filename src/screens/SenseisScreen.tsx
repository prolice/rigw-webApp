import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Badge, Body, Button, Card, Muted, Screen, Subtitle, Title } from '@/components/UI';
import { DateField } from '@/components/DateField';
import {
  addAbsence,
  deleteAbsence,
  getAbsences,
  getAvailability,
  listSenseis,
  saveAvailability,
} from '@/api/jsp';
import type { Absence, AbsenceMap, AvailabilityMap, Sensei } from '@/types';
import { ApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { shortDate, todayYmd } from '@/lib/dates';
import { colors, radius, spacing } from '@/theme/colors';

const DAYS: [string, string][] = [
  ['mon', 'Lun'], ['tue', 'Mar'], ['wed', 'Mer'], ['thu', 'Jeu'],
  ['fri', 'Ven'], ['sat', 'Sam'], ['sun', 'Dim'],
];
const PERIODS: [string, string][] = [
  ['morning', 'Matin'], ['afternoon', 'Après-midi'], ['evening', 'Soir'],
];

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

// ===== Éditeur de disponibilités =====
function AvailabilityEditor({
  uid,
  initial,
  initialNote,
  onSaved,
}: {
  uid: number;
  initial: Record<string, string[]>;
  initialNote: string;
  onSaved: (slots: Record<string, string[]>, note: string) => void;
}) {
  const [slots, setSlots] = useState<Record<string, string[]>>(() => ({ ...initial }));
  const [note, setNote] = useState(initialNote);
  const [saving, setSaving] = useState(false);

  const toggle = (day: string, period: string) => {
    setSlots((prev) => {
      const cur = prev[day] ?? [];
      const next = cur.includes(period) ? cur.filter((p) => p !== period) : [...cur, period];
      const copy = { ...prev };
      if (next.length) copy[day] = next;
      else delete copy[day];
      return copy;
    });
  };

  const save = async () => {
    setSaving(true);
    try {
      const res = await saveAvailability(slots, note, uid);
      onSaved(res.availability.slots ?? {}, res.availability.note ?? '');
      Alert.alert('Disponibilités enregistrées');
    } catch (e) {
      Alert.alert('Erreur', e instanceof ApiError ? e.message : 'Échec.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.editor}>
      <Muted>Coche les périodes où tu es disponible. Aucune coche = disponible par défaut.</Muted>
      {DAYS.map(([dk, dl]) => (
        <View key={dk} style={styles.gridRow}>
          <Text style={styles.gridDay}>{dl}</Text>
          <View style={styles.chips}>
            {PERIODS.map(([pk, pl]) => (
              <Chip key={pk} label={pl} active={(slots[dk] ?? []).includes(pk)} onPress={() => toggle(dk, pk)} />
            ))}
          </View>
        </View>
      ))}
      <TextInput
        style={styles.input}
        value={note}
        onChangeText={setNote}
        placeholder="Note (optionnel)"
        placeholderTextColor={colors.textMuted}
      />
      <Button title="Enregistrer les disponibilités" onPress={save} loading={saving} />
    </View>
  );
}

// ===== Éditeur d'absences =====
function AbsenceEditor({
  uid,
  absences,
  onChange,
}: {
  uid: number;
  absences: Absence[];
  onChange: (next: Absence[]) => void;
}) {
  const [from, setFrom] = useState(todayYmd());
  const [to, setTo] = useState(todayYmd());
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const add = async () => {
    setBusy(true);
    try {
      const res = await addAbsence(from, to, reason, uid);
      onChange(res.absences ?? []);
      setReason('');
      Alert.alert('Absence ajoutée');
    } catch (e) {
      Alert.alert('Erreur', e instanceof ApiError ? e.message : 'Échec.');
    } finally {
      setBusy(false);
    }
  };

  const remove = (index: number) => {
    Alert.alert('Supprimer cette absence ?', undefined, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          try {
            const res = await deleteAbsence(index, uid);
            onChange(res.absences ?? []);
          } catch (e) {
            Alert.alert('Erreur', e instanceof ApiError ? e.message : 'Échec.');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.editor}>
      {absences.length === 0 && <Muted>Aucune absence enregistrée.</Muted>}
      {absences.map((a, i) => (
        <View key={i} style={styles.absRow}>
          <Badge label={`${shortDate(a.from)} → ${shortDate(a.to)}`} tone="warning" />
          <Text style={styles.absReason}>{a.reason || '—'}</Text>
          <Pressable onPress={() => remove(i)} hitSlop={8}>
            <Text style={styles.del}>✕</Text>
          </Pressable>
        </View>
      ))}
      <View style={styles.absForm}>
        <View style={styles.absDates}>
          <View style={{ flex: 1 }}>
            <Muted>Du</Muted>
            <DateField value={from} onChange={setFrom} />
          </View>
          <View style={{ flex: 1 }}>
            <Muted>Au</Muted>
            <DateField value={to} onChange={setTo} />
          </View>
        </View>
        <TextInput
          style={styles.input}
          value={reason}
          onChangeText={setReason}
          placeholder="Motif (optionnel)"
          placeholderTextColor={colors.textMuted}
        />
        <Button title="Ajouter l'absence" onPress={add} loading={busy} variant="outline" />
      </View>
    </View>
  );
}

export default function SenseisScreen() {
  const { user } = useAuth();
  const [senseis, setSenseis] = useState<Sensei[]>([]);
  const [avail, setAvail] = useState<AvailabilityMap>({});
  const [absences, setAbsences] = useState<AbsenceMap>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<number | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    setError(null);
    try {
      const [s, a, ab] = await Promise.all([listSenseis(), getAvailability(), getAbsences()]);
      setSenseis(s);
      setAvail(a);
      setAbsences(ab);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Chargement impossible.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Screen
      loading={loading}
      error={error}
      onRetry={() => load()}
      refreshing={refreshing}
      onRefresh={() => load(true)}
    >
      <Title>Sensei</Title>
      <Muted style={{ marginBottom: spacing.sm }}>Disponibilités hebdomadaires & absences</Muted>

      {senseis.length === 0 && (
        <Card>
          <Body>Aucun Sensei enregistré.</Body>
        </Card>
      )}

      {senseis.map((s) => {
        const av = avail[String(s.id)];
        const abs = absences[String(s.id)] ?? [];
        const days = av ? Object.keys(av.slots) : [];
        const canEdit = !!user && (user.isAdmin || user.id === s.id);
        const isEditing = editing === s.id;
        return (
          <Card key={s.id}>
            <View style={styles.head}>
              <Subtitle>{s.name}</Subtitle>
              {canEdit && (
                <Button
                  title={isEditing ? 'Fermer' : 'Modifier'}
                  variant="ghost"
                  onPress={() => setEditing(isEditing ? null : s.id)}
                />
              )}
            </View>

            {!isEditing && (
              <>
                <Body style={styles.section}>Disponibilités</Body>
                {days.length === 0 ? (
                  <Muted>Aucune contrainte (disponible par défaut).</Muted>
                ) : (
                  days.map((d) => (
                    <View key={d} style={styles.availRow}>
                      <Badge label={DAYS.find(([k]) => k === d)?.[1] ?? d} />
                      <Muted style={{ flex: 1 }}>
                        {(av!.slots[d] ?? [])
                          .map((p) => PERIODS.find(([k]) => k === p)?.[1] ?? p)
                          .join(', ')}
                      </Muted>
                    </View>
                  ))
                )}
                {av?.note ? <Muted>Note : {av.note}</Muted> : null}

                <Body style={styles.section}>Absences à venir</Body>
                {abs.length === 0 ? (
                  <Muted>Aucune.</Muted>
                ) : (
                  abs.map((a, i) => (
                    <View key={i} style={styles.availRow}>
                      <Badge label={`${shortDate(a.from)} → ${shortDate(a.to)}`} tone="warning" />
                      {a.reason ? <Muted style={{ flex: 1 }}>{a.reason}</Muted> : null}
                    </View>
                  ))
                )}
              </>
            )}

            {isEditing && (
              <>
                <Body style={styles.section}>Disponibilités</Body>
                <AvailabilityEditor
                  uid={s.id}
                  initial={av?.slots ?? {}}
                  initialNote={av?.note ?? ''}
                  onSaved={(slots, note) =>
                    setAvail((prev) => ({ ...prev, [String(s.id)]: { slots, note } }))
                  }
                />
                <Body style={styles.section}>Absences</Body>
                <AbsenceEditor
                  uid={s.id}
                  absences={abs}
                  onChange={(next) => setAbsences((prev) => ({ ...prev, [String(s.id)]: next }))}
                />
              </>
            )}
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  section: { fontWeight: '800', marginTop: spacing.sm },
  availRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  editor: { gap: spacing.sm, marginTop: spacing.xs },
  gridRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  gridDay: { width: 36, fontWeight: '700', color: colors.textPrimary },
  chips: { flexDirection: 'row', gap: spacing.xs, flex: 1, flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  chipActive: { backgroundColor: colors.red, borderColor: colors.red },
  chipText: { fontSize: 13, color: colors.textPrimary },
  chipTextActive: { color: colors.white, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 15,
    backgroundColor: colors.white,
    color: colors.textPrimary,
  },
  absRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  absReason: { flex: 1, color: colors.textMuted, fontSize: 13 },
  del: { color: colors.red, fontSize: 18, fontWeight: '800', paddingHorizontal: spacing.xs },
  absForm: { gap: spacing.sm, marginTop: spacing.xs },
  absDates: { flexDirection: 'row', gap: spacing.sm },
});
