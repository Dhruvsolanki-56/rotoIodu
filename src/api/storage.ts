/**
 * Token + user storage.
 *
 * On native, the JWT access token is kept in expo-secure-store (Keychain /
 * Keystore). On web that native module doesn't exist, so we fall back to
 * AsyncStorage (which uses localStorage). The cached user object is
 * non-sensitive and always lives in AsyncStorage.
 */
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { BackendUser } from '../types';

const TOKEN_KEY = 'auth_token';
const EXPIRY_KEY = 'auth_token_expiry';
const USER_KEY = 'auth_user';

const isWeb = Platform.OS === 'web';
// SecureStore is unavailable on web; guard against missing native methods too.
const secureAvailable = !isWeb && typeof SecureStore.setItemAsync === 'function';

async function secureSet(key: string, value: string): Promise<void> {
  if (secureAvailable) {
    await SecureStore.setItemAsync(key, value);
  } else {
    await AsyncStorage.setItem(key, value);
  }
}

async function secureGet(key: string): Promise<string | null> {
  if (secureAvailable) {
    return SecureStore.getItemAsync(key);
  }
  return AsyncStorage.getItem(key);
}

async function secureDelete(key: string): Promise<void> {
  if (secureAvailable) {
    await SecureStore.deleteItemAsync(key);
  } else {
    await AsyncStorage.removeItem(key);
  }
}

export async function getToken(): Promise<string | null> {
  try {
    return await secureGet(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setToken(token: string, expiry?: string): Promise<void> {
  await secureSet(TOKEN_KEY, token);
  if (expiry) await AsyncStorage.setItem(EXPIRY_KEY, expiry);
}

export async function getTokenExpiry(): Promise<string | null> {
  return AsyncStorage.getItem(EXPIRY_KEY);
}

export async function clearAuth(): Promise<void> {
  try {
    await secureDelete(TOKEN_KEY);
  } catch {
    /* ignore */
  }
  await AsyncStorage.multiRemove([EXPIRY_KEY, USER_KEY]);
}

export async function getStoredUser(): Promise<BackendUser | null> {
  const raw = await AsyncStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as BackendUser;
  } catch {
    return null;
  }
}

export async function setStoredUser(user: BackendUser): Promise<void> {
  await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function isExpired(expiry: string | null, marginMs = 0): boolean {
  if (!expiry) return false;
  const t = new Date(expiry).getTime();
  if (Number.isNaN(t)) return false;
  return Date.now() >= t + marginMs;
}
