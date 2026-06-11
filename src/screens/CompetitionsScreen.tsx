import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text } from 'react-native';
import { Badge, Body, Card, Muted, Row, Screen, Subtitle, Title } from '@/components/UI';
import { listUpcomingCompetitions } from '@/api/jcc';
import type { JccCompetition } from '@/types';
import { ApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { shortDate } from '@/lib/dates';
import { colors, spacing } from '@/theme/colors';

/** Décode les entités HTML basiques d'un titre WP. */
function decode(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&#0?39;/g, "'")
    .replace(/&#8217;/g, '’')
    .replace(/&quot;/g, '"')
    .replace(/<[^>]+>/g, '')
    .trim();
}

function dateRange(c: JccCompetition): string {
  if (c.start_date && c.end_date && c.end_date !== c.start_date) {
    return `${shortDate(c.start_date)} → ${shortDate(c.end_date)}`;
  }
  return c.start_date ? shortDate(c.start_date) : '';
}

export default function CompetitionsScreen() {
  const { user } = useAuth();
  const [items, setItems] = useState<JccCompetition[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    setError(null);
    try {
      setItems(await listUpcomingCompetitions());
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
      <Title>Compétitions à venir</Title>
      {!user?.isAdmin && (
        <Muted style={{ marginBottom: spacing.xs }}>
          Les détails complets (frais, contact) sont réservés aux administrateurs.
        </Muted>
      )}

      {items.length === 0 && !loading && (
        <Card>
          <Body>Aucune compétition à venir.</Body>
        </Card>
      )}

      {items.map((c, idx) => {
        const d = c.details;
        return (
          <Card key={c.id} style={idx === 0 ? styles.next : undefined}>
            <Subtitle>{decode(c.title)}</Subtitle>
            {idx === 0 && <Badge label="prochaine" tone="red" />}
            <Row label="Date" value={dateRange(c)} />
            <Row label="Lieu" value={[c.location, c.city].filter(Boolean).join(', ')} />
            <Row label="Clôture" value={c.deadline ? shortDate(c.deadline) : ''} />
            {d && (
              <>
                <Row label="Frais" value={d.fees} />
                <Row label="Coach" value={d.coach_names} />
                {d.contact ? (
                  <>
                    <Muted>Contact</Muted>
                    <Body>{d.contact}</Body>
                  </>
                ) : null}
              </>
            )}
            {c.link ? (
              <Pressable onPress={() => Linking.openURL(c.link)}>
                <Text style={styles.link}>Ouvrir la fiche sur le site ›</Text>
              </Pressable>
            ) : null}
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  next: { borderColor: colors.red, borderWidth: 2 },
  link: { color: colors.info, fontWeight: '700', marginTop: spacing.xs },
});
