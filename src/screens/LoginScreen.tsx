import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Body, Button, Muted, Title } from '@/components/UI';
import { useAuth } from '@/auth/AuthContext';
import { ApiError } from '@/api/client';
import { defaultApiBase, getApiBase, setApiBase } from '@/config';
import { colors, radius, spacing } from '@/theme/colors';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [apiBase, setApiBaseState] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    getApiBase().then(setApiBaseState);
  }, []);

  const onSubmit = async () => {
    setError(null);
    if (!username || !password) {
      setError('Identifiant et mot de passe requis.');
      return;
    }
    setLoading(true);
    try {
      const base = apiBase.trim().replace(/\/+$/, '') || defaultApiBase();
      await setApiBase(base);
      await signIn(username.trim(), password, base);
    } catch (e) {
      if (e instanceof ApiError) {
        if (e.status === 0) setError(e.message);
        else if (e.status === 400 || e.status === 401 || e.status === 403)
          // errorCode 48 = « Wrong user credentials » côté Simple JWT Login.
          setError(
            `${e.message}\n\nVérifie le mot de passe et que tu utilises bien ${
              username.includes('@') ? "l'EMAIL" : 'le LOGIN'
            } attendu par le réglage « JWT login type » du plugin.`
          );
        else if (e.status === 404)
          setError(
            "Endpoint /simple-jwt-login/v1/auth introuvable. Le plugin Simple JWT Login est-il installé et « Allow Authentication » activé ? (voir docs/WORDPRESS-SETUP.md)"
          );
        else setError(e.message);
      } else {
        setError('Erreur inattendue.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <View style={styles.logo}>
              <Text style={styles.logoText}>RIGW</Text>
            </View>
            <Title style={{ color: colors.white }}>Judo — Espace staff</Title>
            <Muted style={{ color: '#C9C2B5' }}>Accès Sensei & Administrateurs</Muted>
          </View>

          <View style={styles.form}>
            <Body style={styles.label}>Login WordPress (ou email)</Body>
            <TextInput
              style={styles.input}
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="username"
              placeholder="ton login WordPress"
              placeholderTextColor={colors.textMuted}
            />

            <Body style={styles.label}>Mot de passe</Body>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="••••••••"
              placeholderTextColor={colors.textMuted}
              onSubmitEditing={onSubmit}
            />

            {error && <Text style={styles.error}>{error}</Text>}

            <Button title="Se connecter" onPress={onSubmit} loading={loading} style={{ marginTop: spacing.sm }} />

            <Button
              title={showAdvanced ? 'Masquer les réglages' : 'Réglages avancés (URL API)'}
              onPress={() => setShowAdvanced((v) => !v)}
              variant="ghost"
            />

            {showAdvanced && (
              <>
                <Body style={styles.label}>URL de l'API (…/wp-json)</Body>
                <TextInput
                  style={styles.input}
                  value={apiBase}
                  onChangeText={setApiBaseState}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                  placeholder={defaultApiBase()}
                  placeholderTextColor={colors.textMuted}
                />
                <Muted>
                  Connexion via JWT (plugin requis côté WordPress). Le token est stocké de façon
                  chiffrée sur l'appareil.
                </Muted>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.black },
  content: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl, gap: spacing.xl },
  brand: { alignItems: 'center', gap: spacing.xs },
  logo: {
    width: 96,
    height: 96,
    borderRadius: radius.lg,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  logoText: { color: colors.white, fontSize: 28, fontWeight: '900', letterSpacing: 1 },
  form: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  label: { fontWeight: '700', marginTop: spacing.sm },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 16,
    color: colors.textPrimary,
    backgroundColor: colors.white,
  },
  error: { color: colors.red, fontWeight: '600', marginTop: spacing.sm },
});
