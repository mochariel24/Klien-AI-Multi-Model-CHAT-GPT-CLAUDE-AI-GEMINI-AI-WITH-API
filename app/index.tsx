import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { createThread, deleteThread, listThreads } from '@/services/database';
import { providerName } from '@/constants/providers';
import type { ChatThread } from '@/types/chat';

const colors = {
  background: '#09111D',
  card: '#111D2B',
  border: '#1F3044',
  text: '#F5F7FA',
  muted: '#8D9BB0',
  accent: '#80AEFF',
};

function formatDate(value: string): string {
  const date = new Date(value);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

export default function HomeScreen() {
  const router = useRouter();
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setThreads(await listThreads());
    } catch {
      Alert.alert('Database tidak dapat dibuka', 'Coba tutup lalu buka kembali aplikasi.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const startChat = async () => {
    try {
      const threadId = await createThread();
      router.push({ pathname: '/chat/[threadId]', params: { threadId } });
    } catch {
      Alert.alert('Percakapan gagal dibuat', 'Penyimpanan lokal tidak dapat diakses.');
    }
  };

  const confirmDelete = (thread: ChatThread) => {
    Alert.alert('Hapus percakapan?', 'Pesan di percakapan ini juga akan dihapus dari perangkat.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await deleteThread(thread.id);
          await load();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View style={styles.brand}>
          <View style={styles.logo}><Feather name="message-circle" size={21} color="#09111D" /></View>
          <View>
            <Text style={styles.brandName}>Ruang AI</Text>
            <Text style={styles.brandCaption}>PILIH MODEL, SIMPAN LOKAL</Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pengaturan API"
          onPress={() => router.push('/settings')}
          style={styles.iconButton}
        >
          <Feather name="settings" size={20} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.intro}>
        <Text style={styles.kicker}>RUANG KERJA PRIBADI</Text>
        <Text style={styles.title}>Percakapan</Text>
        <Text style={styles.subtitle}>Riwayat tersimpan di perangkat ini.</Text>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => void startChat()}
        style={({ pressed }) => [styles.newChat, pressed && styles.pressed]}
      >
        <View style={styles.newChatIcon}><Feather name="plus" size={22} color="#09111D" /></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.newChatTitle}>Percakapan baru</Text>
          <Text style={styles.newChatSubtitle}>Pilih Claude, Gemini, atau ChatGPT</Text>
        </View>
        <Feather name="arrow-up-right" size={19} color="#09111D" />
      </Pressable>

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>Riwayat</Text>
        <Text style={styles.count}>{threads.length} percakapan</Text>
      </View>

      <FlatList
        data={threads}
        keyExtractor={(item) => item.id}
        contentContainerStyle={threads.length ? styles.list : styles.emptyList}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.accent} />}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}><Feather name="message-square" size={23} color={colors.accent} /></View>
            <Text style={styles.emptyTitle}>Belum ada percakapan</Text>
            <Text style={styles.emptyText}>Mulai percakapan untuk mengirim pertanyaan ke model AI pilihanmu.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push({ pathname: '/chat/[threadId]', params: { threadId: item.id } })}
            onLongPress={() => confirmDelete(item)}
            style={({ pressed }) => [styles.threadCard, pressed && styles.pressed]}
          >
            <View style={styles.threadIcon}><Feather name="message-square" size={18} color={colors.accent} /></View>
            <View style={styles.threadCopy}>
              <Text numberOfLines={1} style={styles.threadTitle}>{item.title}</Text>
              <Text numberOfLines={1} style={styles.threadPreview}>{item.preview || 'Mulai tulis pesan pertama'}</Text>
              <Text style={styles.threadMeta}>
                {item.messageCount} pesan{item.lastProvider ? ' · ' + providerName(item.lastProvider) : ''}
              </Text>
            </View>
            <View style={styles.threadRight}>
              <Text style={styles.threadDate}>{formatDate(item.updatedAt)}</Text>
              <Feather name="chevron-right" size={17} color={colors.muted} />
            </View>
          </Pressable>
        )}
      />
      <Text style={styles.footer}>BYOK · Kunci API disimpan aman di perangkat</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 20 },
  header: { height: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  brandName: { color: colors.text, fontWeight: '800', fontSize: 15, letterSpacing: 0.2 },
  brandCaption: { color: colors.muted, fontSize: 9, fontWeight: '700', letterSpacing: 1.2, marginTop: 2 },
  iconButton: { width: 42, height: 42, borderWidth: 1, borderColor: colors.border, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  intro: { marginTop: 22, marginBottom: 18 },
  kicker: { color: colors.accent, fontSize: 10, fontWeight: '800', letterSpacing: 1.7 },
  title: { color: colors.text, fontSize: 30, lineHeight: 36, fontWeight: '800', marginTop: 5 },
  subtitle: { color: colors.muted, fontSize: 14, marginTop: 6 },
  newChat: { minHeight: 76, padding: 15, flexDirection: 'row', alignItems: 'center', borderRadius: 19, backgroundColor: colors.accent, gap: 12 },
  newChatIcon: { height: 40, width: 40, borderRadius: 13, backgroundColor: '#A9CAFF', alignItems: 'center', justifyContent: 'center' },
  newChatTitle: { color: '#09111D', fontSize: 15, fontWeight: '800' },
  newChatSubtitle: { color: '#233A5A', fontSize: 11, marginTop: 3 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 28, marginBottom: 12 },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  count: { color: colors.muted, fontSize: 12 },
  list: { paddingBottom: 20, gap: 10 },
  emptyList: { flexGrow: 1, justifyContent: 'center', paddingBottom: 60 },
  emptyCard: { alignItems: 'center', padding: 25, borderWidth: 1, borderColor: colors.border, borderRadius: 20, backgroundColor: colors.card },
  emptyIcon: { width: 52, height: 52, borderRadius: 18, backgroundColor: '#192B42', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  emptyTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  emptyText: { color: colors.muted, fontSize: 13, textAlign: 'center', lineHeight: 20, marginTop: 7 },
  threadCard: { minHeight: 92, paddingHorizontal: 13, paddingVertical: 13, flexDirection: 'row', alignItems: 'center', borderRadius: 17, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, gap: 11 },
  threadIcon: { height: 39, width: 39, borderRadius: 13, backgroundColor: '#192B42', alignItems: 'center', justifyContent: 'center' },
  threadCopy: { flex: 1, gap: 4 },
  threadTitle: { color: colors.text, fontSize: 14, fontWeight: '700' },
  threadPreview: { color: colors.muted, fontSize: 12 },
  threadMeta: { color: '#6F83A0', fontSize: 10, marginTop: 2 },
  threadRight: { alignItems: 'flex-end', gap: 12 },
  threadDate: { color: colors.muted, fontSize: 10 },
  footer: { color: '#6C7C92', fontSize: 10, textAlign: 'center', paddingVertical: 10 },
  pressed: { opacity: 0.78 },
});
