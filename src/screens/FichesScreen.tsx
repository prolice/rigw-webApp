import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Badge, Body, Card, Muted, Screen, Subtitle, Title } from '@/components/UI';
import { listFiches } from '@/api/jcr';
import type { JcrFiche } from '@/types';
import { ApiError } from '@/api/client';
import { ficheName, missingEmergency, statusLabel } from '@/lib/fiche';
import type { FichesStackParamList } from '@/navigation/types';
import { colors, radius, spacing } from '@/theme/colors';

type Props = NativeStackScreenProps<FichesStackParamList, 'FichesList'>;

export default function FichesScreen({ navigation }: Props) {
  const [fiches, setFiches] = useState<JcrFiche[]>([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    setError(null);
    try {
      setFiches(await listFiches());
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

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const sorted = [...fiches].sort((a, b) => ficheName(a).localeCompare(ficheName(b)));
    if (!needle) return sorted;
    return sorted.filter((f) => {
      const hay = `${ficheName(f)} ${f.identity?.license ?? ''}`.toLowerCase();
      return hay.includes(needle);
    });
  }, [fiches, q]);

  return (
    <Screen
      loading={loading}
      error={error}
      onRetry={() => load()}
      refreshing={refreshing}
      onRefresh={() => load(true)}
    >
      <Title>Effectifs</Title>
      <TextInput
        style={styles.search}
        value={q}
        onChangeText={setQ}
        placeholder="Rechercher (nom, licence)…"
        placeholderTextColor={colors.textMuted}
        autoCapitalize="none"
      />
      <Muted style={{ marginBottom: spacing.xs }}>{filtered.length} judoka(s)</Muted>

      {filtered.map((f) => (
        <Pressable key={f.id} onPress={() => navigation.navigate('FicheDetail', { jid: f.id, preview: f })}>
          {({ pressed }) => (
            <Card style={pressed ? { opacity: 0.85 } : undefined}>
              <View style={styles.head}>
                <Subtitle>{ficheName(f)}</Subtitle>
                {missingEmergency(f.profile) && <Badge label="⚠ contact" tone="red" />}
              </View>
              <View style={styles.meta}>
                {f.identity?.license ? <Muted>Lic. {String(f.identity.license)}</Muted> : null}
                {f.identity?.birth_year ? <Muted>· {String(f.identity.birth_year)}</Muted> : null}
              </View>
              <Body style={styles.status}>{statusLabel(f.profile)}</Body>
            </Card>
          )}
        </Pressable>
      ))}

      {filtered.length === 0 && !loading && (
        <Card>
          <Body>Aucun résultat.</Body>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 16,
    backgroundColor: colors.white,
    color: colors.textPrimary,
  },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  meta: { flexDirection: 'row', gap: spacing.xs },
  status: { fontWeight: '600', color: colors.redDark },
});
