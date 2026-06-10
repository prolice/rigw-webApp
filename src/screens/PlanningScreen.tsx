import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge, Body, Button, Card, Muted, Screen, Subtitle, Title } from '@/components/UI';
import { getAssignments } from '@/api/jsp';
import type { AssignmentsResponse } from '@/types';
import { ApiError } from '@/api/client';
import { addDays, humanDate, todayYmd } from '@/lib/dates';
import { colors, spacing } from '@/theme/colors';

export default function PlanningScreen() {
  const [date, setDate] = useState(todayYmd());
  const [data, setData] = useState<AssignmentsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (d: string, isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    setError(null);
    try {
      setData(await getAssignments(d));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Chargement impossible.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(date);
  }, [date, load]);

  return (
    <Screen
      loading={loading}
      error={error}
      onRetry={() => load(date)}
      refreshing={refreshing}
      onRefresh={() => load(date, true)}
    >
      <Title>Planning</Title>

      <View style={styles.nav}>
        <Button title="‹ Veille" variant="outline" onPress={() => setDate((d) => addDays(d, -1))} style={styles.navBtn} />
        <Button title="Aujourd'hui" variant="ghost" onPress={() => setDate(todayYmd())} style={styles.navBtn} />
        <Button title="Lend. ›" variant="outline" onPress={() => setDate((d) => addDays(d, 1))} style={styles.navBtn} />
      </View>
      <Muted style={{ textAlign: 'center', marginBottom: spacing.sm }}>{humanDate(date)}</Muted>

      {data && data.courses.length === 0 && (
        <Card>
          <Body>Aucun cours ce jour-là.</Body>
        </Card>
      )}

      {data?.courses.map((c) => {
        const present = c.senseis.filter((s) => !s.absent);
        const uncovered = present.length === 0;
        return (
          <Card key={c.course_id}>
            <View style={styles.courseHead}>
              <Subtitle>{c.course}</Subtitle>
              {uncovered && <Badge label="à remplacer" tone="red" />}
            </View>
            <Muted>
              {[c.time, c.location].filter(Boolean).join(' · ') || 'Horaire non précisé'}
            </Muted>

            <View style={{ gap: spacing.xs, marginTop: spacing.xs }}>
              {c.senseis.length === 0 && <Muted>Aucun Sensei affecté.</Muted>}
              {c.senseis.map((s) => (
                <View key={s.id} style={styles.senseiRow}>
                  <Text style={[styles.senseiName, s.absent && styles.absent]}>{s.name}</Text>
                  <View style={styles.tags}>
                    {s.role === 'remplacant' && <Badge label="R" tone="info" />}
                    {s.absent && <Badge label="absent" tone="warning" />}
                  </View>
                </View>
              ))}
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', gap: spacing.sm },
  navBtn: { flex: 1, paddingHorizontal: spacing.sm },
  courseHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  senseiRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  senseiName: { fontSize: 15, color: colors.textPrimary, fontWeight: '600' },
  absent: { textDecorationLine: 'line-through', color: colors.textMuted },
  tags: { flexDirection: 'row', gap: spacing.xs },
});
