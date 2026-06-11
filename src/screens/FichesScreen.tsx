import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Badge, Body, Button, Card, Muted, Screen, Subtitle, Title } from '@/components/UI';
import { listFiches } from '@/api/jcr';
import type { JcrFiche } from '@/types';
import { ApiError } from '@/api/client';
import { ficheName, isLicenseExpired, missingEmergency, statusLabel } from '@/lib/fiche';
import type { FichesStackParamList } from '@/navigation/types';
import { colors, radius, spacing } from '@/theme/colors';

type Props = NativeStackScreenProps<FichesStackParamList, 'FichesList'>;
const PER_PAGE = 20;

export default function FichesScreen({ navigation }: Props) {
  const [items, setItems] = useState<JcrFiche[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [query, setQuery] = useState(''); // terme effectivement validé (bouton loupe / entrée)
  const [expired, setExpired] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (opts: { page: number; search: string; expired: boolean }, isRefresh = false) => {
      isRefresh ? setRefreshing(true) : setLoading(true);
      setError(null);
      try {
        const res = await listFiches({
          page: opts.page,
          per_page: PER_PAGE,
          search: opts.search,
          expired: opts.expired,
        });
        setItems(res.items);
        setTotal(res.total);
        setPages(res.pages);
        setPage(res.page);
      } catch (e) {
        setError(e instanceof ApiError ? e.message : 'Chargement impossible.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  // La recherche ne se déclenche que sur validation (bouton loupe / touche entrée)
  // ou sur changement de filtre. Revient en page 1.
  useEffect(() => {
    load({ page: 1, search: query, expired });
  }, [query, expired, load]);

  const submitSearch = () => setQuery(q.trim());

  // Rechargement au retour sur l'écran (après édition).
  useFocusEffect(
    useCallback(() => {
      load({ page, search: query, expired }, true);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  const go = (p: number) => load({ page: p, search: query, expired });

  return (
    <Screen
      loading={loading}
      error={error}
      onRetry={() => load({ page, search: query, expired })}
      refreshing={refreshing}
      onRefresh={() => load({ page, search: query, expired }, true)}
    >
      <Title>Effectifs</Title>

      <View style={styles.searchRow}>
        <TextInput
          style={styles.search}
          value={q}
          onChangeText={setQ}
          onSubmitEditing={submitSearch}
          returnKeyType="search"
          placeholder="Rechercher (nom, licence)…"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
        />
        <Pressable
          onPress={submitSearch}
          accessibilityRole="button"
          accessibilityLabel="Lancer la recherche"
          style={({ pressed }) => [styles.searchBtn, pressed && { opacity: 0.85 }]}
        >
          <Body style={styles.searchBtnIcon}>🔍</Body>
        </Pressable>
      </View>

      <View style={styles.filters}>
        <Button
          title={expired ? '✓ Licences expirées' : 'Licences expirées'}
          variant={expired ? 'primary' : 'outline'}
          onPress={() => setExpired((v) => !v)}
          style={{ flex: 1 }}
        />
      </View>
      <Muted>
        {total} judoka(s){expired ? ' (licence expirée)' : ''} · page {page}/{pages}
      </Muted>

      {items.map((f) => {
        const exp = isLicenseExpired(f.profile);
        return (
          <Pressable key={f.id} onPress={() => navigation.navigate('FicheDetail', { jid: f.id, preview: f })}>
            {({ pressed }) => (
              <Card style={[exp && styles.expiredCard, pressed && { opacity: 0.85 }]}>
                <View style={styles.head}>
                  <Subtitle>{ficheName(f)}</Subtitle>
                  <View style={styles.tags}>
                    {exp && <Badge label="licence expirée" tone="red" />}
                    {missingEmergency(f.profile) && <Badge label="⚠ contact" tone="red" />}
                  </View>
                </View>
                <View style={styles.meta}>
                  {f.identity?.license ? <Muted>Lic. {String(f.identity.license)}</Muted> : null}
                  {f.profile.license_expiry ? (
                    <Muted style={exp ? { color: colors.red, fontWeight: '700' } : undefined}>
                      · exp. {f.profile.license_expiry}
                    </Muted>
                  ) : null}
                </View>
                <Body style={styles.status}>{statusLabel(f.profile)}</Body>
              </Card>
            )}
          </Pressable>
        );
      })}

      {items.length === 0 && !loading && (
        <Card>
          <Body>Aucun résultat.</Body>
        </Card>
      )}

      {pages > 1 && (
        <View style={styles.pager}>
          <Button title="‹ Préc." variant="outline" disabled={page <= 1} onPress={() => go(page - 1)} style={styles.pagerBtn} />
          <Button title="Suiv. ›" variant="outline" disabled={page >= pages} onPress={() => go(page + 1)} style={styles.pagerBtn} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'stretch' },
  search: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 16,
    backgroundColor: colors.white,
    color: colors.textPrimary,
  },
  searchBtn: {
    width: 52,
    borderRadius: radius.md,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBtnIcon: { fontSize: 20, color: colors.textOnRed },
  filters: { flexDirection: 'row', gap: spacing.sm },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  tags: { flexDirection: 'row', gap: spacing.xs, flexShrink: 0 },
  meta: { flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' },
  status: { fontWeight: '600', color: colors.redDark },
  expiredCard: { borderColor: colors.red, borderWidth: 1.5 },
  pager: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  pagerBtn: { flex: 1 },
});
