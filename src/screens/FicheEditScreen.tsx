import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Body, Button, Card, Muted, Screen, Subtitle } from '@/components/UI';
import { DateField } from '@/components/DateField';
import { updateFiche } from '@/api/jcr';
import type { JcrParent, JcrProfile } from '@/types';
import { ApiError } from '@/api/client';
import { ficheName } from '@/lib/fiche';
import type { FichesStackParamList } from '@/navigation/types';
import { colors, radius, spacing } from '@/theme/colors';

type Props = NativeStackScreenProps<FichesStackParamList, 'FicheEdit'>;

const LEVELS: [string, string][] = [
  ['debutant', 'Débutant'], ['amical', 'Amical'], ['national', 'National'],
  ['international', 'International'], ['european_cup', 'European Cup'],
  ['circuit_eju', 'Circuit EJU'], ['circuit_ijf', 'Circuit IJF'],
  ['qual_olympique', 'Qual. Olympique'], ['olympique', 'Olympique'],
];

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

function LabeledInput({
  label,
  value,
  onChangeText,
  multiline,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  multiline?: boolean;
  keyboardType?: 'default' | 'phone-pad' | 'email-address';
}) {
  return (
    <View style={{ gap: 4 }}>
      <Muted>{label}</Muted>
      <TextInput
        style={[styles.input, multiline && styles.multiline]}
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        keyboardType={keyboardType}
        autoCapitalize={keyboardType === 'email-address' ? 'none' : 'sentences'}
        placeholderTextColor={colors.textMuted}
      />
    </View>
  );
}

export default function FicheEditScreen({ route, navigation }: Props) {
  const { jid, fiche } = route.params;
  const p = fiche.profile;

  const [status, setStatus] = useState(p.competitor_status || 'non_competiteur');
  const [level, setLevel] = useState(p.level || '');
  const [kyu, setKyu] = useState(p.kyu || '');
  const [emergencyPhone, setEmergencyPhone] = useState(p.emergency_phone || '');
  const [licenseExpiry, setLicenseExpiry] = useState(p.license_expiry || '');
  const [medicalValidity, setMedicalValidity] = useState(p.medical_validity || '');
  const [allergies, setAllergies] = useState(p.allergies || '');
  const [medicalNotes, setMedicalNotes] = useState(p.medical_notes || '');
  const [doctor, setDoctor] = useState(p.doctor || '');
  const [address, setAddress] = useState(p.address || '');
  const [notes, setNotes] = useState(p.notes || '');
  const [parents, setParents] = useState<JcrParent[]>(() =>
    (p.parents ?? []).map((c) => ({ ...c }))
  );
  const [saving, setSaving] = useState(false);

  const setParent = (i: number, key: keyof JcrParent, v: string) =>
    setParents((prev) => prev.map((c, idx) => (idx === i ? { ...c, [key]: v } : c)));
  const addParent = () =>
    setParents((prev) => [...prev, { name: '', relation: '', phone: '', email: '' }]);
  const removeParent = (i: number) => setParents((prev) => prev.filter((_, idx) => idx !== i));

  const save = async () => {
    setSaving(true);
    try {
      const payload: Partial<JcrProfile> = {
        competitor_status: status,
        level: status === 'competiteur' ? level : '',
        kyu,
        emergency_phone: emergencyPhone,
        license_expiry: licenseExpiry,
        medical_validity: medicalValidity,
        allergies,
        medical_notes: medicalNotes,
        doctor,
        address,
        notes,
        parents: parents.filter((c) => c.name || c.phone || c.email),
      };
      await updateFiche(jid, payload);
      Alert.alert('Fiche enregistrée');
      navigation.goBack();
    } catch (e) {
      Alert.alert('Erreur', e instanceof ApiError ? e.message : 'Échec de l’enregistrement.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Subtitle>{ficheName(fiche)}</Subtitle>
      <Muted>L'identité (nom, licence) est gérée sur le site ; ici tu modifies la fiche étendue.</Muted>

      <Card>
        <Subtitle>Statut</Subtitle>
        <View style={styles.chips}>
          <Chip label="Non Compétiteur" active={status === 'non_competiteur'} onPress={() => setStatus('non_competiteur')} />
          <Chip label="Compétiteur" active={status === 'competiteur'} onPress={() => setStatus('competiteur')} />
        </View>
        {status === 'competiteur' && (
          <>
            <Muted style={{ marginTop: spacing.xs }}>Niveau</Muted>
            <View style={styles.chips}>
              {LEVELS.map(([k, l]) => (
                <Chip key={k} label={l} active={level === k} onPress={() => setLevel(k)} />
              ))}
            </View>
          </>
        )}
        <LabeledInput label="Grade / ceinture (ex. 1dan, marron)" value={kyu} onChangeText={setKyu} />
      </Card>

      <Card>
        <Subtitle>Licence & médical</Subtitle>
        <Muted>Expiration de la licence</Muted>
        <DateField value={licenseExpiry} onChange={setLicenseExpiry} placeholder="(aucune)" />
        <Muted>Validité visite médicale</Muted>
        <DateField value={medicalValidity} onChange={setMedicalValidity} placeholder="(aucune)" />
        <LabeledInput label="Allergies" value={allergies} onChangeText={setAllergies} multiline />
        <LabeledInput label="Notes médicales" value={medicalNotes} onChangeText={setMedicalNotes} multiline />
        <LabeledInput label="Médecin" value={doctor} onChangeText={setDoctor} />
      </Card>

      <Card>
        <Subtitle>Contact d'urgence</Subtitle>
        <LabeledInput label="Téléphone d'urgence" value={emergencyPhone} onChangeText={setEmergencyPhone} keyboardType="phone-pad" />
      </Card>

      <Card>
        <View style={styles.head}>
          <Subtitle>Responsables</Subtitle>
          <Button title="+ Ajouter" variant="ghost" onPress={addParent} />
        </View>
        {parents.length === 0 && <Muted>Aucun responsable.</Muted>}
        {parents.map((c, i) => (
          <View key={i} style={styles.parent}>
            <View style={styles.head}>
              <Body style={{ fontWeight: '700' }}>Responsable {i + 1}</Body>
              <Pressable onPress={() => removeParent(i)} hitSlop={8}>
                <Text style={styles.del}>✕</Text>
              </Pressable>
            </View>
            <LabeledInput label="Nom" value={c.name} onChangeText={(v) => setParent(i, 'name', v)} />
            <LabeledInput label="Relation (ex. mère)" value={c.relation} onChangeText={(v) => setParent(i, 'relation', v)} />
            <LabeledInput label="Téléphone" value={c.phone} onChangeText={(v) => setParent(i, 'phone', v)} keyboardType="phone-pad" />
            <LabeledInput label="Email" value={c.email} onChangeText={(v) => setParent(i, 'email', v)} keyboardType="email-address" />
          </View>
        ))}
      </Card>

      <Card>
        <Subtitle>Divers</Subtitle>
        <LabeledInput label="Adresse" value={address} onChangeText={setAddress} multiline />
        <LabeledInput label="Notes" value={notes} onChangeText={setNotes} multiline />
      </Card>

      <Button title="Enregistrer" onPress={save} loading={saving} style={{ marginBottom: spacing.xl }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  chipActive: { backgroundColor: colors.red, borderColor: colors.red },
  chipText: { fontSize: 14, color: colors.textPrimary },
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
  multiline: { minHeight: 64, textAlignVertical: 'top' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  parent: { gap: spacing.xs, paddingTop: spacing.sm, marginTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  del: { color: colors.red, fontSize: 18, fontWeight: '800' },
});
