import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { DEFAULT_MODELS, MODELS, PROVIDERS, providerName } from '@/constants/providers';
import { listMessages, renameThread, saveMessage } from '@/services/database';
import { generateReply } from '@/services/ai/generateReply';
import { hasProviderKey } from '@/services/secureKeyStore';
import MarkdownMessage from '@/components/MarkdownMessage';
import type { AIProvider, ChatMessage } from '@/types/chat';

const colors = {
  background: '#09111D',
  card: '#111D2B',
  border: '#22344A',
  text: '#F5F7FA',
  muted: '#91A0B4',
  accent: '#80AEFF',
};

export default function ChatScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ threadId: string }>();
  const threadId = Array.isArray(params.threadId) ? params.threadId[0] : params.threadId;
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [provider, setProvider] = useState<AIProvider>('openai');
  const [model, setModel] = useState(DEFAULT_MODELS.openai);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [keyConfigured, setKeyConfigured] = useState(false);

  const selectedProviderName = useMemo(() => providerName(provider), [provider]);

  const loadMessages = useCallback(async () => {
    if (!threadId) return;
    try {
      setMessages(await listMessages(threadId));
    } catch {
      Alert.alert('Riwayat gagal dimuat', 'Data percakapan lokal tidak dapat dibaca.');
    }
  }, [threadId]);

  useFocusEffect(
    useCallback(() => {
      void loadMessages();
    }, [loadMessages])
  );

  useEffect(() => {
    let active = true;
    void hasProviderKey(provider)
      .then((result) => { if (active) setKeyConfigured(result); })
      .catch(() => { if (active) setKeyConfigured(false); });
    return () => { active = false; };
  }, [provider]);

  const selectProvider = (nextProvider: AIProvider) => {
    setProvider(nextProvider);
    setModel(DEFAULT_MODELS[nextProvider]);
  };

  const goToSettings = () => router.push('/settings');

  const send = async () => {
    const text = input.trim();
    if (!text || loading || !threadId) return;
    if (!await hasProviderKey(provider)) {
      Alert.alert(
        'Kunci API belum ditambahkan',
        'Simpan kunci ' + selectedProviderName + ' di perangkat untuk mulai mengirim pesan.',
        [
          { text: 'Nanti', style: 'cancel' },
          { text: 'Buka pengaturan', onPress: goToSettings },
        ]
      );
      return;
    }

    setInput('');
    setLoading(true);
    try {
      const firstMessage = messages.length === 0;
      const userMessage = await saveMessage(threadId, 'user', text, provider, model);
      const historyWithUser = [...messages, userMessage];
      setMessages(historyWithUser);
      if (firstMessage) {
        await renameThread(threadId, text.replace(/\s+/g, ' '));
      }

      const answer = await generateReply(provider, model, historyWithUser);
      if (!answer) throw new Error('Model tidak mengembalikan teks. Silakan coba lagi.');
      const assistantMessage = await saveMessage(threadId, 'assistant', answer, provider, model);
      setMessages((current) => [...current, assistantMessage]);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Coba lagi setelah memeriksa koneksi dan model.';
      Alert.alert('Pesan belum mendapat jawaban', message, [
        { text: 'Tutup', style: 'cancel' },
        { text: 'Pengaturan', onPress: goToSettings },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Kembali" onPress={() => router.back()} style={styles.backButton}>
          <Feather name="arrow-left" size={20} color={colors.text} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Percakapan AI</Text>
          <Text style={styles.headerSubtitle}>Riwayat tersimpan lokal</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Pengaturan kunci API" onPress={goToSettings} style={styles.settingsButton}>
          <Feather name="key" size={18} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.selectorPanel}>
        <Text style={styles.selectorLabel}>MODEL AI</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.providerRow}>
          {PROVIDERS.map((item) => {
            const selected = item.id === provider;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => selectProvider(item.id)}
                style={[styles.providerPill, selected && styles.providerPillSelected]}
              >
                <Text style={[styles.providerText, selected && styles.providerTextSelected]}>{item.shortName}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.modelRow}>
          {MODELS[provider].map((item) => {
            const selected = item.id === model;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setModel(item.id)}
                style={[styles.modelPill, selected && styles.modelPillSelected]}
              >
                <Text style={[styles.modelText, selected && styles.modelTextSelected]}>{item.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <View style={[styles.keyStatus, keyConfigured ? styles.keyStatusReady : styles.keyStatusMissing]}>
          <Feather name={keyConfigured ? 'shield' : 'alert-circle'} size={13} color={keyConfigured ? '#75D5B0' : '#F0BC74'} />
          <Text style={[styles.keyStatusText, { color: keyConfigured ? '#75D5B0' : '#F0BC74' }]}>
            {keyConfigured ? 'Kunci ' + selectedProviderName + ' tersimpan aman' : 'Tambahkan kunci API ' + selectedProviderName}
          </Text>
          {!keyConfigured && (
            <Pressable onPress={goToSettings}>
              <Text style={styles.addKeyLink}>Tambah</Text>
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.messages}
        contentContainerStyle={messages.length ? styles.messagesContent : styles.emptyMessages}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        {messages.length === 0 ? (
          <View style={styles.welcome}>
            <View style={styles.welcomeLogo}><Feather name="zap" size={24} color={colors.accent} /></View>
            <Text style={styles.welcomeTitle}>Apa yang ingin kamu tanyakan?</Text>
            <Text style={styles.welcomeText}>Pilih provider dan model di atas. Jawaban dan riwayat disimpan di perangkat ini.</Text>
            <View style={styles.privacyNote}>
              <Feather name="lock" size={14} color="#8DB7FA" />
              <Text style={styles.privacyText}>Permintaan dikirim langsung ke provider pilihanmu.</Text>
            </View>
          </View>
        ) : messages.map((message) => {
          const isUser = message.role === 'user';
          return (
            <View key={message.id} style={[styles.messageRow, isUser && styles.userMessageRow]}>
              {!isUser && (
                <View style={styles.assistantMark}><Feather name="cpu" size={13} color={colors.accent} /></View>
              )}
              <View style={[styles.messageBubble, isUser ? styles.userBubble : styles.assistantBubble]}>
                {!isUser && <Text style={styles.messageProvider}>{providerName(message.provider)} · {message.model}</Text>}
                {isUser ? (
                  <Text selectable style={styles.userContent}>{message.content}</Text>
                ) : (
                  <MarkdownMessage content={message.content} />
                )}
                <Text style={[styles.messageTime, isUser && styles.userTime]}>
                  {new Date(message.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
            </View>
          );
        })}
        {loading && (
          <View style={styles.loadingRow}>
            <View style={styles.assistantMark}><Feather name="cpu" size={13} color={colors.accent} /></View>
            <View style={styles.loadingBubble}>
              <View style={styles.loadingDot} />
              <Text style={styles.loadingText}>{selectedProviderName} sedang menyusun jawaban...</Text>
            </View>
          </View>
        )}
      </ScrollView>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={6}>
        <View style={styles.composer}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Tulis pesan..."
            placeholderTextColor="#708097"
            multiline
            maxLength={12000}
            editable={!loading}
            returnKeyType="default"
            style={styles.input}
            accessibilityLabel="Pesan untuk model AI"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kirim pesan"
            disabled={!input.trim() || loading}
            onPress={() => void send()}
            style={({ pressed }) => [
              styles.sendButton,
              (!input.trim() || loading) && styles.sendButtonDisabled,
              pressed && styles.sendButtonPressed,
            ]}
          >
            <Feather name={loading ? 'clock' : 'arrow-up'} size={19} color="#08111D" />
          </Pressable>
        </View>
        <Text style={styles.disclaimer}>Model dapat keliru. Data pesan dikirim ke provider saat kamu mengirim.</Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  header: { height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#172538' },
  backButton: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { color: colors.text, fontWeight: '700', fontSize: 14 },
  headerSubtitle: { color: colors.muted, fontSize: 10, marginTop: 2 },
  settingsButton: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  selectorPanel: { paddingHorizontal: 17, paddingTop: 13, paddingBottom: 11, borderBottomWidth: 1, borderBottomColor: '#172538' },
  selectorLabel: { color: colors.muted, fontSize: 9, fontWeight: '800', letterSpacing: 1.4, marginBottom: 8 },
  providerRow: { gap: 7, paddingRight: 5 },
  providerPill: { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 13, backgroundColor: '#121D2B', borderWidth: 1, borderColor: colors.border },
  providerPillSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  providerText: { color: '#A7B4C5', fontSize: 12, fontWeight: '700' },
  providerTextSelected: { color: '#08111D' },
  modelRow: { gap: 7, paddingTop: 8, paddingRight: 5 },
  modelPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: '#0D1724' },
  modelPillSelected: { backgroundColor: '#203654' },
  modelText: { color: '#8C9CB1', fontSize: 10 },
  modelTextSelected: { color: '#C9DEFF', fontWeight: '700' },
  keyStatus: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, minHeight: 20 },
  keyStatusReady: { opacity: 0.9 },
  keyStatusMissing: {},
  keyStatusText: { flex: 1, fontSize: 10 },
  addKeyLink: { color: '#A9CAFF', fontSize: 10, fontWeight: '800' },
  messages: { flex: 1 },
  messagesContent: { paddingHorizontal: 15, paddingTop: 15, paddingBottom: 22, gap: 14 },
  emptyMessages: { flexGrow: 1, justifyContent: 'center', padding: 26 },
  welcome: { alignItems: 'center', maxWidth: 340, alignSelf: 'center' },
  welcomeLogo: { width: 60, height: 60, borderRadius: 21, borderWidth: 1, borderColor: '#2B4566', backgroundColor: '#14243A', alignItems: 'center', justifyContent: 'center', marginBottom: 17 },
  welcomeTitle: { color: colors.text, fontSize: 19, textAlign: 'center', fontWeight: '700' },
  welcomeText: { color: colors.muted, fontSize: 13, textAlign: 'center', lineHeight: 20, marginTop: 8 },
  privacyNote: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#111E2F', paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12, marginTop: 18 },
  privacyText: { color: '#A8B8CC', fontSize: 10 },
  messageRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 7 },
  userMessageRow: { justifyContent: 'flex-end' },
  assistantMark: { width: 24, height: 24, borderRadius: 9, backgroundColor: '#172A42', alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  messageBubble: { maxWidth: '84%', paddingHorizontal: 13, paddingTop: 10, paddingBottom: 8, borderRadius: 17 },
  userBubble: { backgroundColor: '#345A8C', borderBottomRightRadius: 5 },
  assistantBubble: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderBottomLeftRadius: 5 },
  messageProvider: { color: '#91B8F2', fontSize: 9, fontWeight: '700', marginBottom: 5 },
  userContent: { color: '#FFFFFF', fontSize: 14, lineHeight: 21 },
  messageTime: { alignSelf: 'flex-end', color: '#7B8BA0', fontSize: 9, marginTop: 4 },
  userTime: { color: '#D1E0F4' },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  loadingBubble: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 14, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  loadingDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.accent },
  loadingText: { color: colors.muted, fontSize: 11 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 9, paddingHorizontal: 13, paddingVertical: 9, marginHorizontal: 13, marginBottom: 4, borderRadius: 19, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  input: { flex: 1, maxHeight: 120, minHeight: 40, paddingTop: 10, paddingBottom: 8, color: colors.text, fontSize: 14, lineHeight: 20 },
  sendButton: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  sendButtonDisabled: { backgroundColor: '#41536B' },
  sendButtonPressed: { opacity: 0.75 },
  disclaimer: { color: '#66778E', textAlign: 'center', fontSize: 9, paddingBottom: 7, paddingHorizontal: 16 },
});
