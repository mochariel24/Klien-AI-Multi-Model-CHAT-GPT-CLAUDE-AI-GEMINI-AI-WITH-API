import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { PROVIDERS } from '@/constants/providers';
import { hasProviderKey, removeProviderKey, saveProviderKey } from '@/services/secureKeyStore';
import type { AIProvider } from '@/types/chat';

const KEY_PORTALS: Record<AIProvider, string> = {
  openai: 'https://platform.openai.com/api-keys',
  anthropic: 'https://console.anthropic.com/settings/keys',
  google: 'https://aistudio.google.com/app/apikey',
};

export default function SettingsScreen() {
  const router = useRouter();
  const inputRef = useRef<TextInputInstance>(null);
  const draftRef = useRef('');
  const [statuses, setStatuses] = useState<Record<AIProvider, boolean>>({
    openai: false,
    anthropic: false,
    google: false,
  });
  const [activeProvider, setActiveProvider] = useState<AIProvider>('openai');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.all(PROVIDERS.map(async (item) => [item.id, await hasProviderKey(item.id)] as const))
      .then((entries) => {
        if (active) setStatuses(Object.fromEntries(entries) as Record<AIProvider, boolean>);
      })
      .catch(() => {
        if (active) Alert.alert('Penyimpanan aman tidak tersedia', 'Kunci API belum dapat diperiksa pada perangkat ini.');
      });
    return () => { active = false; };
  }, []);

  const chooseProvider = (provider: AIProvider) => {
    draftRef.current = '';
    inputRef.current?.clear();
    setActiveProvider(provider);
  };

  const saveKey = async () => {
    const key = draftRef.current.trim();
    if (!key) {
      Alert.alert('Kunci API kosong', 'Tempel kunci API pada kolom terlebih dahulu.');
      return;
    }
    setSaving(true);
    try {
      await saveProviderKey(activeProvider, key);
      draftRef.current = '';
      inputRef.current?.clear();
      setStatuses((current) => ({ ...current, [activeProvider]: true }));
      Alert.alert('Kunci tersimpan', 'Kunci disimpan di penyimpanan aman perangkat.');
    } catch {
      Alert.alert('Gagal menyimpan', 'Penyimpanan aman perangkat menolak kunci. Coba lagi atau periksa perangkat.');
    } finally {
      setSaving(false);
    }
  };

  const confirmRemove = () => {
    const name = PROVIDERS.find((item) => item.id === activeProvider)?.shortName ?? activeProvider;
    Alert.alert('Hapus kunci ' + name + '?', 'Kunci akan dihapus dari penyimpanan aman perangkat.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus kunci',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeProviderKey(activeProvider);
            draftRef.current = '';
            inputRef.current?.clear();
            setStatuses((current) => ({ ...current, [activeProvider]: false }));
          } catch {
            Alert.alert('Gagal menghapus', 'Silakan coba lagi.');
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Kembali" onPress={() => router.back()} style={styles.backButton}>
          <Feather name="arrow-left" size={20} color="#F5F7FA" />
        </Pressable>
        <Text style={styles.headerTitle}>Pengaturan BYOK</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.introIcon}><Feather name="shield" size={23} color="#94BDFF" /></View>
        <Text style={styles.title}>Kunci API kamu</Text>
        <Text style={styles.subtitle}>
          Kunci disimpan dengan SecureStore di Keychain iOS atau Keystore Android. Kunci tidak masuk ke riwayat SQLite.
        </Text>

        <View style={styles.providerTabs}>
          {PROVIDERS.map((item) => {
            const selected = activeProvider === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => chooseProvider(item.id)}
                style={[styles.providerTab, selected && styles.providerTabSelected]}
              >
                <Text style={[styles.providerTabText, selected && styles.providerTabTextSelected]}>{item.shortName}</Text>
                <View style={[styles.statusDot, statuses[item.id] ? styles.statusDotReady : styles.statusDotMissing]} />
              </Pressable>
            );
          })}
        </View>

        <View style={styles.keyCard}>
          <View style={styles.keyCardHeading}>
            <View style={styles.keyIcon}><Feather name="key" size={17} color="#91B9F5" /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.providerName}>{PROVIDERS.find((item) => item.id === activeProvider)?.name}</Text>
              <Text style={styles.keyStatus}>{statuses[activeProvider] ? 'Kunci sudah tersimpan' : 'Belum ada kunci tersimpan'}</Text>
            </View>
            {statuses[activeProvider] && <Feather name="check-circle" size={17} color="#77D7B1" />}
          </View>
          <Text style={styles.fieldLabel}>Kunci API</Text>
          <TextInput
            ref={inputRef}
            defaultValue=""
            onChangeText={(value) => { draftRef.current = value; }}
            placeholder="Tempel kunci API di sini"
            placeholderTextColor="#73839A"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
            textContentType="none"
            importantForAutofill="no"
            returnKeyType="done"
            style={styles.keyInput}
            accessibilityLabel="Kunci API provider"
          />
          <Text style={styles.privacyHint}>Kunci tidak ditampilkan lagi setelah disimpan.</Text>
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            onPress={() => void saveKey()}
            style={({ pressed }) => [styles.saveButton, pressed && styles.pressed, saving && styles.disabled]}
          >
            <Feather name="lock" size={16} color="#08111D" />
            <Text style={styles.saveButtonText}>{saving ? 'Menyimpan...' : 'Simpan kunci dengan aman'}</Text>
          </Pressable>
          {statuses[activeProvider] && (
            <Pressable accessibilityRole="button" onPress={confirmRemove} style={styles.removeButton}>
              <Text style={styles.removeText}>Hapus kunci tersimpan</Text>
            </Pressable>
          )}
          <Pressable
            accessibilityRole="link"
            onPress={() => void Linking.openURL(KEY_PORTALS[activeProvider])}
            style={styles.portalButton}
          >
            <Text style={styles.portalText}>Buka halaman resmi untuk membuat kunci</Text>
            <Feather name="external-link" size={14} color="#9ABEFF" />
          </Pressable>
        </View>

        <View style={styles.noteCard}>
          <Feather name="info" size={15} color="#9ABEFF" />
          <Text style={styles.noteText}>
            BYOK berarti kamu memakai kunci dan kuota provider milikmu sendiri. Provider dapat mengenakan biaya sesuai akun dan penggunaan.
          </Text>
        </View>
        <Text style={styles.footer}>Jangan kirim kunci API melalui chat atau unggah ke GitHub.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#09111D' },
  header: { height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 17, borderBottomWidth: 1, borderBottomColor: '#172538' },
  backButton: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: '#111D2B' },
  headerTitle: { color: '#F5F7FA', fontSize: 14, fontWeight: '700' },
  content: { paddingHorizontal: 20, paddingTop: 25, paddingBottom: 32 },
  introIcon: { width: 47, height: 47, borderRadius: 16, backgroundColor: '#14243A', borderWidth: 1, borderColor: '#2C4566', alignItems: 'center', justifyContent: 'center' },
  title: { color: '#F5F7FA', fontSize: 25, fontWeight: '800', marginTop: 15 },
  subtitle: { color: '#9AA9BC', fontSize: 13, lineHeight: 20, marginTop: 7 },
  providerTabs: { flexDirection: 'row', gap: 7, marginTop: 22, marginBottom: 12 },
  providerTab: { flex: 1, height: 42, borderRadius: 13, borderWidth: 1, borderColor: '#22344A', backgroundColor: '#111D2B', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 7 },
  providerTabSelected: { borderColor: '#80AEFF', backgroundColor: '#1B2C44' },
  providerTabText: { color: '#A5B2C4', fontSize: 12, fontWeight: '700' },
  providerTabTextSelected: { color: '#D6E6FF' },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusDotReady: { backgroundColor: '#77D7B1' },
  statusDotMissing: { backgroundColor: '#53647A' },
  keyCard: { borderWidth: 1, borderColor: '#22344A', backgroundColor: '#111D2B', padding: 16, borderRadius: 19 },
  keyCardHeading: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18 },
  keyIcon: { height: 36, width: 36, borderRadius: 12, backgroundColor: '#1A2C43', alignItems: 'center', justifyContent: 'center' },
  providerName: { color: '#F5F7FA', fontSize: 14, fontWeight: '700' },
  keyStatus: { color: '#91A0B4', fontSize: 11, marginTop: 3 },
  fieldLabel: { color: '#C7D1DE', fontSize: 11, fontWeight: '700', marginBottom: 7 },
  keyInput: { height: 47, paddingHorizontal: 12, color: '#F5F7FA', fontSize: 13, borderRadius: 12, borderWidth: 1, borderColor: '#2A3C53', backgroundColor: '#0B1522' },
  privacyHint: { color: '#7E8FA5', fontSize: 10, marginTop: 7 },
  saveButton: { height: 47, borderRadius: 13, backgroundColor: '#80AEFF', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, marginTop: 16 },
  saveButtonText: { color: '#08111D', fontSize: 12, fontWeight: '800' },
  removeButton: { alignItems: 'center', paddingVertical: 12, marginTop: 3 },
  removeText: { color: '#F29696', fontSize: 11, fontWeight: '700' },
  portalButton: { flexDirection: 'row', gap: 6, justifyContent: 'center', alignItems: 'center', paddingVertical: 10 },
  portalText: { color: '#9ABEFF', fontSize: 11, fontWeight: '600' },
  noteCard: { flexDirection: 'row', gap: 9, padding: 13, marginTop: 14, borderRadius: 14, backgroundColor: '#111D2B', borderWidth: 1, borderColor: '#22344A' },
  noteText: { color: '#A4B2C5', flex: 1, fontSize: 11, lineHeight: 17 },
  footer: { color: '#74849A', fontSize: 10, textAlign: 'center', marginTop: 20 },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.6 },
});
