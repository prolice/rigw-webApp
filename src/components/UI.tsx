import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '@/theme/colors';

// ===== Texte =====
export function Title({ children, style }: { children: React.ReactNode; style?: TextStyle }) {
  return <Text style={[styles.title, style]}>{children}</Text>;
}
export function Subtitle({ children, style }: { children: React.ReactNode; style?: TextStyle }) {
  return <Text style={[styles.subtitle, style]}>{children}</Text>;
}
export function Muted({ children, style }: { children: React.ReactNode; style?: TextStyle }) {
  return <Text style={[styles.muted, style]}>{children}</Text>;
}
export function Body({ children, style }: { children: React.ReactNode; style?: TextStyle }) {
  return <Text style={[styles.body, style]}>{children}</Text>;
}

// ===== Carte =====
export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

// ===== Badge =====
export function Badge({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'neutral' | 'red' | 'success' | 'warning' | 'info';
}) {
  const bg =
    tone === 'red'
      ? colors.red
      : tone === 'success'
      ? colors.success
      : tone === 'warning'
      ? colors.warning
      : tone === 'info'
      ? colors.info
      : colors.border;
  const fg = tone === 'neutral' ? colors.textPrimary : colors.white;
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color: fg }]}>{label}</Text>
    </View>
  );
}

// ===== Bouton =====
export function Button({
  title,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'outline' | 'ghost';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const isPrimary = variant === 'primary';
  const isOutline = variant === 'outline';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.btn,
        isPrimary && styles.btnPrimary,
        isOutline && styles.btnOutline,
        variant === 'ghost' && styles.btnGhost,
        (disabled || loading) && styles.btnDisabled,
        pressed && { opacity: 0.85 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? colors.white : colors.red} />
      ) : (
        <Text
          style={[
            styles.btnText,
            isPrimary ? { color: colors.white } : { color: colors.red },
          ]}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}

// ===== Conteneur d'écran avec gestion loading / erreur / pull-to-refresh =====
export function Screen({
  children,
  loading,
  error,
  onRetry,
  refreshing,
  onRefresh,
  scroll = true,
}: {
  children: React.ReactNode;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  refreshing?: boolean;
  onRefresh?: () => void;
  scroll?: boolean;
}) {
  let inner: React.ReactNode;
  if (loading) {
    inner = (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.red} />
      </View>
    );
  } else if (error) {
    inner = (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>Oups</Text>
        <Body style={{ textAlign: 'center', marginBottom: spacing.lg }}>{error}</Body>
        {onRetry && <Button title="Réessayer" onPress={onRetry} variant="outline" />}
      </View>
    );
  } else if (scroll) {
    inner = (
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.red} />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
    );
  } else {
    inner = <View style={{ flex: 1 }}>{children}</View>;
  }

  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>{inner}</SafeAreaView>;
}

// ===== Ligne label / valeur =====
export function Row({ label, value }: { label: string; value?: React.ReactNode }) {
  if (value === undefined || value === null || value === '') return null;
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scrollContent: { padding: spacing.lg, gap: spacing.md },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.sm },
  title: { fontSize: 26, fontWeight: '800', color: colors.textPrimary, letterSpacing: 0.5 },
  subtitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  body: { fontSize: 15, color: colors.textPrimary, lineHeight: 21 },
  muted: { fontSize: 13, color: colors.textMuted },
  errorTitle: { fontSize: 20, fontWeight: '800', color: colors.red },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  badge: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.sm, alignSelf: 'flex-start' },
  badgeText: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
  btn: { borderRadius: radius.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  btnPrimary: { backgroundColor: colors.red },
  btnOutline: { borderWidth: 1.5, borderColor: colors.red, backgroundColor: 'transparent' },
  btnGhost: { backgroundColor: 'transparent' },
  btnDisabled: { opacity: 0.5 },
  btnText: { fontSize: 16, fontWeight: '700' },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.lg, paddingVertical: 3 },
  rowLabel: { fontSize: 14, color: colors.textMuted, flexShrink: 0 },
  rowValue: { fontSize: 14, color: colors.textPrimary, fontWeight: '600', flex: 1, textAlign: 'right' },
});
