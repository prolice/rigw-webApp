import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Body, Button, Card, Muted, Screen, Subtitle, Title } from '@/components/UI';
import { createAnnouncement, listDojos, uploadAnnouncementImage } from '@/api/rigw';
import type { AnnouncementTarget } from '@/types';
import { ApiError } from '@/api/client';
import { colors, radius, spacing } from '@/theme/colors';

/**
 * Composition d'une annonce depuis l'app Sensei. À la publication, le serveur
 * envoie aussitôt le push aux membres ciblés (cf. plugin rigw-members).
 * Onglet réservé aux senseis/admins (gating dans RootNavigator).
 */
export default function AnnouncementComposeScreen() {
  const [dojos, setDojos] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [target, setTarget] = useState<AnnouncementTarget>('all');
  const [selectedDojos, setSelectedDojos] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageId, setImageId] = useState<number | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setDojos(await listDojos());
    } catch (e) {
      setLoadError(e instanceof ApiError ? e.message : 'Chargement des dojos impossible.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function toggleDojo(d: string) {
    setSelectedDojos((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
    );
  }

  function reset() {
    setTitle('');
    setContent('');
    setTarget('all');
    setSelectedDojos([]);
    setImageUri(null);
    setImageId(null);
  }

  async function pickImage() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Accès refusé', "Autorisez l'accès aux photos pour joindre une image.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (result.canceled || !result.assets?.length) return;

    const asset = result.assets[0];
    setImageUri(asset.uri);
    setImageId(null);
    setUploadingImage(true);
    try {
      const media = await uploadAnnouncementImage({
        uri: asset.uri,
        name: asset.fileName ?? `annonce-${Date.now()}.jpg`,
        type: asset.mimeType ?? 'image/jpeg',
      });
      setImageId(media.id);
    } catch (e) {
      setImageUri(null);
      Alert.alert('Échec', e instanceof ApiError ? e.message : "Envoi de l'image impossible.");
    } finally {
      setUploadingImage(false);
    }
  }

  function removeImage() {
    setImageUri(null);
    setImageId(null);
  }

  async function submit() {
    const t = title.trim();
    if (!t) {
      Alert.alert('Titre manquant', 'Donnez un titre à votre annonce.');
      return;
    }
    if (target === 'dojos' && selectedDojos.length === 0) {
      Alert.alert('Aucun dojo', 'Sélectionnez au moins un dojo, ou ciblez « Tous les membres ».');
      return;
    }
    if (uploadingImage) {
      Alert.alert('Image en cours', "Patientez la fin de l'envoi de l'image.");
      return;
    }

    const audience =
      target === 'all' ? 'tous les membres' : selectedDojos.join(', ');
    Alert.alert(
      'Publier l’annonce ?',
      `Une notification sera envoyée à : ${audience}.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Publier',
          style: 'destructive',
          onPress: async () => {
            setSubmitting(true);
            try {
              await createAnnouncement({
                title: t,
                content: content.trim(),
                target,
                dojos: target === 'dojos' ? selectedDojos : [],
                image_id: imageId ?? undefined,
              });
              reset();
              Alert.alert('Annonce publiée', 'La notification a été envoyée aux destinataires.');
            } catch (e) {
              Alert.alert(
                'Échec',
                e instanceof ApiError ? e.message : 'Publication impossible.'
              );
            } finally {
              setSubmitting(false);
            }
          },
        },
      ]
    );
  }

  return (
    <Screen loading={loading} error={loadError} onRetry={load}>
      <Title>Nouvelle annonce</Title>
      <Muted>
        Publiée immédiatement ; une notification push part aussitôt vers les membres ciblés.
      </Muted>

      <Card>
        <View style={{ gap: 4 }}>
          <Muted>Titre</Muted>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Ex. Stage annulé samedi"
            placeholderTextColor={colors.textMuted}
            maxLength={120}
          />
        </View>

        <View style={{ gap: 4 }}>
          <Muted>Message</Muted>
          <TextInput
            style={[styles.input, styles.multiline]}
            value={content}
            onChangeText={setContent}
            placeholder="Détails de l’annonce…"
            placeholderTextColor={colors.textMuted}
            multiline
          />
        </View>
      </Card>

      <Card>
        <Subtitle>Image (optionnel)</Subtitle>
        <Muted>Jointe à la notification (visible sur Android) et affichée dans l’annonce.</Muted>
        {imageUri ? (
          <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
            <Image source={{ uri: imageUri }} style={styles.preview} resizeMode="cover" />
            {uploadingImage ? (
              <View style={styles.uploadRow}>
                <ActivityIndicator color={colors.red} />
                <Muted>Envoi de l’image…</Muted>
              </View>
            ) : (
              <Muted>{imageId ? 'Image prête à être jointe.' : 'Image non envoyée.'}</Muted>
            )}
            <View style={styles.chipRow}>
              <Pressable onPress={pickImage} style={styles.chip} disabled={uploadingImage}>
                <Text style={styles.chipText}>Changer</Text>
              </Pressable>
              <Pressable onPress={removeImage} style={styles.chip} disabled={uploadingImage}>
                <Text style={styles.chipText}>Retirer</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable onPress={pickImage} style={styles.addImage}>
            <Text style={styles.addImageText}>+ Ajouter une image</Text>
          </Pressable>
        )}
      </Card>

      <Card>
        <Subtitle>Destinataires</Subtitle>
        <View style={styles.chipRow}>
          <Chip label="Tous les membres" active={target === 'all'} onPress={() => setTarget('all')} />
          <Chip label="Dojos choisis" active={target === 'dojos'} onPress={() => setTarget('dojos')} />
        </View>

        {target === 'dojos' && (
          <View style={{ gap: spacing.xs, marginTop: spacing.sm }}>
            {dojos.length === 0 ? (
              <Muted>Aucun dojo disponible.</Muted>
            ) : (
              dojos.map((d) => (
                <Pressable key={d} onPress={() => toggleDojo(d)} style={styles.checkRow}>
                  <View style={[styles.checkbox, selectedDojos.includes(d) && styles.checkboxOn]}>
                    {selectedDojos.includes(d) && <Text style={styles.checkMark}>✓</Text>}
                  </View>
                  <Body>{d}</Body>
                </Pressable>
              ))
            )}
          </View>
        )}
      </Card>

      <Button title="Publier l’annonce" onPress={submit} loading={submitting} />
    </Screen>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 15,
    color: colors.textPrimary,
    backgroundColor: colors.white,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  preview: {
    width: '100%',
    height: 170,
    borderRadius: radius.md,
    backgroundColor: colors.border,
  },
  uploadRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  addImage: {
    marginTop: spacing.sm,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  addImageText: { color: colors.red, fontWeight: '700', fontSize: 15 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.red, borderColor: colors.red },
  chipText: { fontSize: 14, color: colors.textPrimary },
  chipTextActive: { color: colors.white, fontWeight: '700' },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 4 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: colors.red, borderColor: colors.red },
  checkMark: { color: colors.white, fontSize: 14, fontWeight: '800' },
});
