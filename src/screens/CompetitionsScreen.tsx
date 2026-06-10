import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text } from 'react-native';
import { Body, Card, Muted, Row, Screen, Subtitle, Title } from '@/components/UI';
import { listCompetitions } from '@/api/jcc';
import type { JccCompetition } from '@/types';
import { ApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { colors, spacing } from '@/theme/colors';

/** Décode les entités HTML basiques d'un titre WP rendu. */
function decode(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&#0?39;/g, "'")
    .replace(/&#8217;/g, '’')
    .replace(/&quot;/g, '"')
    .replace(/<[^>]+>/g, '')
    .trim();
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
      setItems(await listCompetitions());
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
      <Title>Compétitions</Title>
      {!user?.isAdmin && (
        <Muted style={{ marginBottom: spacing.xs }}>
          Les détails complets (lieu, frais, contact) sont réservés aux administrateurs.
        </Muted>
      )}

      {items.length === 0 && !loading && (
        <Card>
          <Body>Aucune compétition.</Body>
        </Card>
      )}

      {items.map((c) => {
        const d = c.jcc_details ?? null;
        return (
          <Card key={c.id}>
            <Subtitle>{decode(c.title?.rendered ?? '')}</Subtitle>
            {d ? (
              <>
                <Row label="Du" value={d.start_date} />
                <Row label="Au" value={d.end_date} />
                <Row label="Lieu" value={[d.location, d.city].filter(Boolean).join(', ')} />
                <Row label="Clôture" value={d.deadline} />
                <Row label="Frais" value={d.fees} />
                <Row label="Coach" value={d.coach_names} />
                {d.contact ? (
                  <>
                    <Muted>Contact</Muted>
                    <Body>{d.contact}</Body>
                  </>
                ) : null}
              </>
            ) : (
              <Muted>Détails non disponibles (droits insuffisants).</Muted>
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
  link: { color: colors.info, fontWeight: '700', marginTop: spacing.xs },
});
