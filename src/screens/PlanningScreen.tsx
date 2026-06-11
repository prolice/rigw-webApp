import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge, Body, Button, Card, Muted, Screen, Subtitle, Title } from '@/components/UI';
import { DateField } from '@/components/DateField';
import { getWeek } from '@/api/jsp';
import type { PlanningCourse, WeekResponse } from '@/types';
import { ApiError } from '@/api/client';
import { addDays, humanDate, todayYmd } from '@/lib/dates';
import { colors, radius, spacing } from '@/theme/colors';

function CourseCard({ c }: { c: PlanningCourse }) {
  const present = c.senseis.filter((s) => !s.absent);
  const uncovered = present.length === 0;
  return (
    <Card style={styles.courseCard}>
      <View style={styles.courseHead}>
        <Subtitle>{c.course}</Subtitle>
        {uncovered && <Badge label="à remplacer" tone="red" />}
      </View>
      <Muted>{[c.time, c.location].filter(Boolean).join(' · ') || 'Horaire non précisé'}</Muted>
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
}

export default function PlanningScreen() {
  const [anchor, setAnchor] = useState(todayYmd());
  const [data, setData] = useState<WeekResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (d: string, isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    setError(null);
    try {
      setData(await getWeek(d));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Chargement impossible.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(anchor);
  }, [anchor, load]);

  const today = todayYmd();

  return (
    <Screen
      loading={loading}
      error={error}
      onRetry={() => load(anchor)}
      refreshing={refreshing}
      onRefresh={() => load(anchor, true)}
    >
      <Title>Planning</Title>

      <View style={styles.nav}>
        <Button title="‹ Sem." variant="outline" onPress={() => setAnchor((d) => addDays(d, -7))} style={styles.navBtn} />
        <Button title="Cette semaine" variant="ghost" onPress={() => setAnchor(today)} style={styles.navBtn} />
        <Button title="Sem. ›" variant="outline" onPress={() => setAnchor((d) => addDays(d, 7))} style={styles.navBtn} />
      </View>

      <Muted>Aller à une date :</Muted>
      <DateField value={anchor} onChange={setAnchor} />

      {data?.days.map((day) => {
        const isToday = day.date === today;
        return (
          <View key={day.date} style={styles.day}>
            <View style={[styles.dayHeader, isToday && styles.dayHeaderToday]}>
              <Text style={[styles.dayTitle, isToday && { color: colors.white }]}>
                {humanDate(day.date)}
              </Text>
              {isToday && <Badge label="aujourd'hui" tone="neutral" />}
            </View>
            {day.courses.length === 0 ? (
              <Muted style={{ paddingLeft: spacing.sm }}>—</Muted>
            ) : (
              day.courses.map((c) => <CourseCard key={c.course_id} c={c} />)
            )}
          </View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', gap: spacing.sm },
  navBtn: { flex: 1, paddingHorizontal: spacing.sm },
  day: { gap: spacing.xs },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.border,
    marginTop: spacing.sm,
  },
  dayHeaderToday: { backgroundColor: colors.red },
  dayTitle: { fontSize: 15, fontWeight: '800', color: colors.textPrimary, textTransform: 'capitalize' },
  courseCard: { marginLeft: spacing.sm },
  courseHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  senseiRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  senseiName: { fontSize: 15, color: colors.textPrimary, fontWeight: '600' },
  absent: { textDecorationLine: 'line-through', color: colors.textMuted },
  tags: { flexDirection: 'row', gap: spacing.xs },
});
