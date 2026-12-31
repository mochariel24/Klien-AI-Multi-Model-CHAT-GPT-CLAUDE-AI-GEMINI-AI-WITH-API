import * as SecureStore from 'expo-secure-store';
import type { AIProvider } from '@/types/chat';

const storageKey: Record<AIProvider, string> = {
  openai: 'byok_openai_api_key',
  anthropic: 'byok_anthropic_api_key',
  google: 'byok_google_api_key',
};

export async function saveProviderKey(provider: AIProvider, value: string): Promise<void> {
  const key = value.trim();
  if (!key) {
    throw new Error('Kunci API tidak boleh kosong.');
  }
  await SecureStore.setItemAsync(storageKey[provider], key);
}

export async function readProviderKey(provider: AIProvider): Promise<string | null> {
  return SecureStore.getItemAsync(storageKey[provider]);
}

export async function hasProviderKey(provider: AIProvider): Promise<boolean> {
  return (await readProviderKey(provider)) !== null;
}

export async function removeProviderKey(provider: AIProvider): Promise<void> {
  await SecureStore.deleteItemAsync(storageKey[provider]);
}
