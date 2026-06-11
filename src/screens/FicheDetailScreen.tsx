import React, { useCallback, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Badge, Body, Button, Card, Muted, Row, Screen, Subtitle, Title } from '@/components/UI';
import { getFiche } from '@/api/jcr';
import type { JcrFiche } from '@/types';
import { ApiError } from '@/api/client';
import {
  emergencyPhone,
  ficheName,
  isLicenseExpired,
  missingEmergency,
  statusLabel,
} from '@/lib/fiche';
import type { FichesStackParamList } from '@/navigation/types';
import { colors, spacing } from '@/theme/colors';

type Props = NativeStackScreenProps<FichesStackParamList, 'FicheDetail'>;

export default function FicheDetailScreen({ route, navigation }: Props) {
  const { jid, preview } = route.params;
  const [fiche, setFiche] = useState<JcrFiche | null>(preview ?? null);
  const [loading, setLoading] = useState(!preview);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setFiche(await getFiche(jid));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Chargement impossible.');
    } finally {
      setLoading(false);
    }
  }, [jid]);

  // Recharge à chaque affichage (notamment au retour de l'écran d'édition).
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (!fiche) {
    return <Screen loading={loading} error={error} onRetry={load}>{null}</Screen>;
  }

  const p = fiche.profile;
  const phone = emergencyPhone(p);
  const expired = isLicenseExpired(p);

  return (
    <Screen loading={loading && !fiche} error={error} onRetry={load}>
      <View style={styles.titleRow}>
        <Title>{ficheName(fiche)}</Title>
        <Button title="✎ Modifier" variant="outline" onPress={() => navigation.navigate('FicheEdit', { jid, fiche })} />
      </View>
      <Body style={{ fontWeight: '700', color: colors.redDark }}>{statusLabel(p)}</Body>

      {/* Contact d'urgence — priorité absolue */}
      <Card style={missingEmergency(p) ? styles.alert : styles.emergency}>
        <Subtitle style={missingEmergency(p) ? { color: colors.white } : undefined}>
          Contact d'urgence
        </Subtitle>
        {missingEmergency(p) ? (
          <Body style={{ color: colors.white }}>⚠ Aucun contact d'urgence renseigné !</Body>
        ) : (
          <Pressable onPress={() => Linking.openURL(`tel:${phone}`)}>
            <Text style={styles.phone}>{phone}</Text>
          </Pressable>
        )}
      </Card>

      {/* Identité + licence */}
      <Card>
        <Subtitle>Identité</Subtitle>
        <Row label="Licence" value={str(fiche.identity?.license)} />
        <Row label="Naissance" value={str(fiche.identity?.birth_year)} />
        <Row label="Sexe" value={str(fiche.identity?.gender)} />
        <Row label="Grade / ceinture" value={p.kyu} />
        {p.license_expiry ? (
          <View style={styles.licRow}>
            <Text style={styles.licLabel}>Licence expire</Text>
            <Text style={[styles.licValue, expired && styles.licExpired]}>
              {p.license_expiry}{expired ? '  ⚠ EXPIRÉE' : ''}
            </Text>
          </View>
        ) : null}
        <Row label="Visite médicale" value={p.medical_validity} />
      </Card>

      {/* Responsables */}
      {(p.parents ?? []).length > 0 && (
        <Card>
          <Subtitle>Responsables</Subtitle>
          {p.parents.map((c, i) => (
            <View key={i} style={styles.parent}>
              <Body style={{ fontWeight: '700' }}>
                {c.name}
                {c.relation ? ` (${c.relation})` : ''}
              </Body>
              {c.phone ? (
                <Pressable onPress={() => Linking.openURL(`tel:${c.phone}`)}>
                  <Text style={styles.link}>{c.phone}</Text>
                </Pressable>
              ) : null}
              {c.email ? (
                <Pressable onPress={() => Linking.openURL(`mailto:${c.email}`)}>
                  <Text style={styles.link}>{c.email}</Text>
                </Pressable>
              ) : null}
            </View>
          ))}
        </Card>
      )}

      {/* Médical */}
      {(p.allergies || p.medical_notes || p.doctor) && (
        <Card>
          <Subtitle>Médical</Subtitle>
          {p.allergies ? (
            <>
              <Muted>Allergies</Muted>
              <Body>{p.allergies}</Body>
            </>
          ) : null}
          {p.medical_notes ? (
            <>
              <Muted>Notes médicales</Muted>
              <Body>{p.medical_notes}</Body>
            </>
          ) : null}
          <Row label="Médecin" value={p.doctor} />
        </Card>
      )}

      {/* Divers */}
      {(p.address || p.notes) && (
        <Card>
          <Subtitle>Divers</Subtitle>
          {p.address ? <Body>{p.address}</Body> : null}
          {p.notes ? <Muted>{p.notes}</Muted> : null}
        </Card>
      )}

      {(p.group_ids ?? []).length > 0 && (
        <View style={styles.groups}>
          {p.group_ids.map((g) => (
            <Badge key={g} label={`Groupe #${g}`} />
          ))}
        </View>
      )}
    </Screen>
  );
}

function str(v: unknown): string {
  return v === undefined || v === null ? '' : String(v);
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  emergency: { borderColor: colors.success, borderWidth: 2 },
  alert: { backgroundColor: colors.red, borderColor: colors.red },
  phone: { fontSize: 24, fontWeight: '800', color: colors.success },
  link: { fontSize: 16, color: colors.info, fontWeight: '600', paddingVertical: 2 },
  parent: { gap: 2, paddingVertical: spacing.xs, borderTopWidth: 1, borderTopColor: colors.border },
  groups: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  licRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.lg, paddingVertical: 3 },
  licLabel: { fontSize: 14, color: colors.textMuted },
  licValue: { fontSize: 14, color: colors.textPrimary, fontWeight: '600', flex: 1, textAlign: 'right' },
  licExpired: { color: colors.red, fontWeight: '800' },
});
