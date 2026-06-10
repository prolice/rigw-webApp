import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Badge, Body, Button, Card, Muted, Row, Screen, Subtitle, Title } from '@/components/UI';
import { useAuth } from '@/auth/AuthContext';
import { getApiBase } from '@/config';
import { spacing } from '@/theme/colors';

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const [apiBase, setApiBase] = useState('');

  useEffect(() => {
    getApiBase().then(setApiBase);
  }, []);

  return (
    <Screen>
      <Title>Profil</Title>

      <Card>
        <Subtitle>{user?.name ?? 'Utilisateur'}</Subtitle>
        {user?.email ? <Muted>{user.email}</Muted> : null}
        <View style={styles.roles}>
          {user?.isAdmin && <Badge label="Administrateur" tone="red" />}
          {user?.isSensei && !user?.isAdmin && <Badge label="Sensei" tone="info" />}
          {user?.canViewFiches && <Badge label="Accès fiches" tone="success" />}
        </View>
        <Row label="Rôles WP" value={(user?.roles ?? []).join(', ')} />
      </Card>

      <Card>
        <Subtitle>Connexion</Subtitle>
        <Row label="API" value={apiBase} />
        <Muted>Authentification JWT. Le token est stocké chiffré sur l'appareil.</Muted>
      </Card>

      <Button title="Se déconnecter" variant="outline" onPress={signOut} style={{ marginTop: spacing.md }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  roles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginVertical: spacing.xs },
});
