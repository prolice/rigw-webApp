import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

/**
 * Base de l'API WordPress (incluant /wp-json). Modifiable à l'exécution depuis
 * l'écran Profil (utile pour basculer entre prod et un WordPress local de test).
 */
const FALLBACK_API_BASE = 'https://www.rigw.be/wp-json';

const KEY_API_BASE = 'rigw.apiBase';
const KEY_TOKEN = 'rigw.jwt';

export function defaultApiBase(): string {
  const fromExtra = (Constants.expoConfig?.extra as Record<string, string> | undefined)
    ?.defaultApiBase;
  return (fromExtra || FALLBACK_API_BASE).replace(/\/+$/, '');
}

export async function getApiBase(): Promise<string> {
  const stored = await SecureStore.getItemAsync(KEY_API_BASE);
  return (stored || defaultApiBase()).replace(/\/+$/, '');
}

export async function setApiBase(base: string): Promise<void> {
  await SecureStore.setItemAsync(KEY_API_BASE, base.replace(/\/+$/, ''));
}

// ===== Token JWT =====
export async function getToken(): Promise<string | null> {
  return SecureStore.getItemAsync(KEY_TOKEN);
}
export async function setToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(KEY_TOKEN, token);
}
export async function clearToken(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY_TOKEN);
}
