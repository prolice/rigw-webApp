import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Badge, Body, Card, Muted, Screen, Subtitle, Title } from '@/components/UI';
import { getAbsences, getAvailability, listSenseis } from '@/api/jsp';
import type { AbsenceMap, AvailabilityMap, Sensei } from '@/types';
import { ApiError } from '@/api/client';
import { shortDate } from '@/lib/dates';
import { spacing } from '@/theme/colors';

const DAY_LABEL: Record<string, string> = {
  mon: 'Lun', tue: 'Mar', wed: 'Mer', thu: 'Jeu', fri: 'Ven', sat: 'Sam', sun: 'Dim',
};
const PERIOD_LABEL: Record<string, string> = {
  morning: 'matin', afternoon: 'après-midi', evening: 'soir',
};

export default function SenseisScreen() {
  const [senseis, setSenseis] = useState<Sensei[]>([]);
  const [avail, setAvail] = useState<AvailabilityMap>({});
  const [absences, setAbsences] = useState<AbsenceMap>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
        return (
          <Card key={s.id}>
            <Subtitle>{s.name}</Subtitle>

            <Body style={styles.section}>Disponibilités</Body>
            {days.length === 0 ? (
              <Muted>Aucune contrainte (disponible par défaut).</Muted>
            ) : (
              days.map((d) => (
                <View key={d} style={styles.availRow}>
                  <Badge label={DAY_LABEL[d] ?? d} />
                  <Muted style={{ flex: 1 }}>
                    {(av!.slots[d] ?? []).map((p) => PERIOD_LABEL[p] ?? p).join(', ')}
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
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { fontWeight: '800', marginTop: spacing.sm },
  availRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
