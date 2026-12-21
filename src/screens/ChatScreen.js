import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import NemoMascot from '../components/NemoMascot';
import ConfettiBurst from '../components/ConfettiBurst';
import { useApp } from '../context/AppContext';
import { askNemoAI } from '../services/aiService';
import { speakText, stopSpeaking } from '../services/voiceService';
import { notifySuccess, notifyWarning, tapLight } from '../services/hapticService';
import { formatCurrency } from '../utils/currency';
import { COLORS, RADIUS, SHADOWS } from '../theme';

const QUICK_PROMPTS = [
  'How much am I spending on subscriptions?',
  'Am I spending more than I earn?',
  'Eating out ka budget ₹3,000 kar do',
  'Nemo, meri salary aaj receive hui hai',
  'Mujhe ₹20,000 save karne hain. Help me plan.',
  'What are my biggest financial commitments?',
];

function renderFormattedText(text, isUser) {
  const parts = String(text || '').split(/(\*\*.*?\*\*)/g);
  return (
    <Text style={[styles.msgText, isUser ? styles.userText : styles.botText]}>
      {parts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <Text key={idx} style={{ fontWeight: '800' }}>
              {part.slice(2, -2)}
            </Text>
          );
        }
        return part.replace(/\*/g, '');
      })}
    </Text>
  );
}

export default function ChatScreen({ route, navigation }) {
  const {
    profile,
    transactions,
    budgets,
    goals,
    summary,
    conversations,
    activeConversationId,
    chatHistory,
    backendUrl,
    voiceRepliesEnabled,
    setVoiceRepliesEnabled,
    appendChatMessage,
    startNewConversation,
    selectConversation,
    deleteConversation,
    confirmChatAction,
    undoChatAction,
    cancelChatAction,
    clearChatHistory,
  } = useApp();

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [activeMood, setActiveMood] = useState(summary.nemoMood || 'happy');
  const listRef = useRef(null);

  useEffect(() => {
    if (route?.params?.prefill) {
      setInput(route.params.prefill);
    }
    return () => stopSpeaking();
  }, [route?.params?.prefill]);

  const sendMessage = async (overrideText) => {
    const text = String(overrideText ?? input).trim();
    if (!text || sending) return;

    stopSpeaking();
    tapLight();
    setInput('');
    appendChatMessage({ role: 'user', text });
    setSending(true);
    setActiveMood('thoughtful');

    const result = await askNemoAI({
      message: text,
      context: { profile, transactions, budgets, goals },
      history: chatHistory,
      backendUrl,
    });

    const nextMood = result.mood || 'happy';
    setActiveMood(nextMood);

    appendChatMessage({
      role: 'assistant',
      text: result.reply,
      source: result.source,
      mood: nextMood,
      pendingAction: result.pendingAction || null,
    });

    setSending(false);
    setTimeout(() => listRef.current?.scrollToEnd?.({ animated: true }), 120);

    if (voiceRepliesEnabled && result.reply) {
      speakText(result.reply, {
        onStart: () => setSpeaking(true),
        onDone: () => setSpeaking(false),
      });
    }
  };

  const handleConfirm = (msgId) => {
    const summaryLabel = confirmChatAction(msgId);
    notifySuccess();
    setConfettiKey((k) => k + 1);
    setActiveMood('happy');
    if (voiceRepliesEnabled && summaryLabel) {
      speakText(`Done! ${summaryLabel}`, {
        onStart: () => setSpeaking(true),
        onDone: () => setSpeaking(false),
      });
    }
  };

  const handleUndo = (msgId) => {
    undoChatAction(msgId);
    notifyWarning();
    setActiveMood('thoughtful');
  };

  const handleCancel = (msgId) => {
    cancelChatAction(msgId);
    notifyWarning();
    setActiveMood('encouraging');
  };

  const displayMood = speaking ? 'speaking' : sending ? 'thoughtful' : activeMood;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Companion Header with Personality Mood */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <NemoMascot size={46} float={false} mood={displayMood} />
          <View style={{ marginLeft: 10, flex: 1 }}>
            <Text style={styles.title}>Nemo Companion</Text>
            <View style={styles.liveRow}>
              <View style={styles.liveDot} />
              <Text style={styles.subtitle} numberOfLines={1}>
                {speaking
                  ? 'Speaking aloud...'
                  : sending
                  ? 'Analyzing real data...'
                  : `Safe: ${formatCurrency(summary.safeToSpend, profile.currency)} • ${backendUrl ? 'Gemini Live' : 'Grounded Math'}`}
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.headerBtns}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => setHistoryOpen(true)}
          >
            <Ionicons name="time-outline" size={18} color={COLORS.navy} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.iconBtn, voiceRepliesEnabled && styles.iconBtnActive]}
            onPress={() => {
              if (voiceRepliesEnabled) stopSpeaking();
              setVoiceRepliesEnabled(!voiceRepliesEnabled);
            }}
          >
            <Ionicons
              name={voiceRepliesEnabled ? 'volume-high' : 'volume-mute'}
              size={18}
              color={voiceRepliesEnabled ? COLORS.tealDark : COLORS.textSecondary}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => {
              startNewConversation();
              tapLight();
            }}
          >
            <Ionicons name="add" size={20} color={COLORS.navy} />
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 84 : 0}
      >
        <FlatList
          ref={listRef}
          data={chatHistory}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.chatList}
          onContentSizeChange={() => listRef.current?.scrollToEnd?.({ animated: true })}
          renderItem={({ item }) => {
            const isUser = item.role === 'user';
            const action = item.pendingAction;
            const status = item.actionStatus;

            return (
              <View style={[styles.msgRow, isUser ? styles.rowRight : styles.rowLeft]}>
                {!isUser ? (
                  <View style={styles.botAvatar}>
                    <Ionicons name="sparkles" size={13} color={COLORS.mint} />
                  </View>
                ) : null}

                <View style={{ maxWidth: '84%' }}>
                  <View style={[styles.bubble, isUser ? styles.userBubble : styles.botBubble]}>
                    {renderFormattedText(item.text, isUser)}
                    {!isUser ? (
                      <TouchableOpacity
                        style={styles.replayBtn}
                        onPress={() =>
                          speakText(item.text, {
                            onStart: () => setSpeaking(true),
                            onDone: () => setSpeaking(false),
                          })
                        }
                      >
                        <Ionicons name="volume-medium-outline" size={13} color={COLORS.textMuted} />
                        <Text style={styles.sourceTag}>
                          {item.source === 'gemini' ? 'Gemini • Real data' : 'Grounded math'} • Tap to listen
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>

                  {/* Nemo Action Confirmation Card — standout differentiator! */}
                  {action ? (
                    <View style={styles.actionCard}>
                      <View style={styles.actionHead}>
                        <Ionicons name="flash" size={15} color={COLORS.coralDark} />
                        <Text style={styles.actionTitle}>{action.title}</Text>
                      </View>

                      <View style={styles.diffRow}>
                        <View style={styles.diffBox}>
                          <Text style={styles.diffLabel}>BEFORE</Text>
                          <Text style={styles.diffValOld}>{action.beforeLabel}</Text>
                        </View>
                        <Ionicons name="arrow-forward" size={16} color={COLORS.tealDark} />
                        <View style={[styles.diffBox, styles.diffBoxNew]}>
                          <Text style={[styles.diffLabel, { color: COLORS.tealDark }]}>PROPOSED</Text>
                          <Text style={styles.diffValNew}>{action.afterLabel}</Text>
                        </View>
                      </View>

                      {action.impact ? <Text style={styles.impactText}>{action.impact}</Text> : null}

                      {status === 'pending' ? (
                        <View style={styles.actionBtns}>
                          <TouchableOpacity style={styles.cancelBtn} onPress={() => handleCancel(item.id)}>
                            <Text style={styles.cancelText}>Cancel</Text>
                          </TouchableOpacity>
                          <TouchableOpacity style={styles.confirmBtn} onPress={() => handleConfirm(item.id)}>
                            <Ionicons name="checkmark-circle" size={16} color={COLORS.white} />
                            <Text style={styles.confirmText}>Confirm & Apply</Text>
                          </TouchableOpacity>
                        </View>
                      ) : status === 'confirmed' ? (
                        <View>
                          <View style={styles.doneBanner}>
                            <Ionicons name="checkmark-circle" size={15} color={COLORS.income} />
                            <Text style={styles.doneText}>Applied: {item.actionBadge || action.summary}</Text>
                          </View>
                          <View style={styles.afterActionRow}>
                            <TouchableOpacity
                              style={styles.viewHomeBtn}
                              onPress={() => {
                                tapLight();
                                navigation.navigate(
                                  action.type === 'UPDATE_BUDGET'
                                    ? 'Budgets'
                                    : action.type === 'ADD_GOAL'
                                    ? 'Goals'
                                    : 'Dashboard'
                                );
                              }}
                            >
                              <Text style={styles.viewHomeText}>
                                {action.type === 'UPDATE_BUDGET'
                                  ? 'View updated Plans →'
                                  : action.type === 'ADD_GOAL'
                                  ? 'View in Goals →'
                                  : 'View updated Home →'}
                              </Text>
                            </TouchableOpacity>
                            {item.undoData ? (
                              <TouchableOpacity style={styles.undoBtn} onPress={() => handleUndo(item.id)}>
                                <Ionicons name="arrow-undo" size={13} color={COLORS.textSecondary} />
                                <Text style={styles.undoText}>Undo</Text>
                              </TouchableOpacity>
                            ) : null}
                          </View>
                        </View>
                      ) : status === 'undone' ? (
                        <View style={[styles.doneBanner, { backgroundColor: COLORS.warningSoft }]}>
                          <Ionicons name="arrow-undo-circle" size={15} color="#B57B14" />
                          <Text style={[styles.doneText, { color: '#B57B14' }]}>Undone — previous value restored</Text>
                        </View>
                      ) : (
                        <View style={[styles.doneBanner, { backgroundColor: COLORS.cardMuted }]}>
                          <Ionicons name="close-circle" size={15} color={COLORS.textMuted} />
                          <Text style={[styles.doneText, { color: COLORS.textMuted }]}>Cancelled — no changes made</Text>
                        </View>
                      )}
                    </View>
                  ) : null}
                </View>
              </View>
            );
          }}
          ListFooterComponent={
            sending ? (
              <View style={[styles.msgRow, styles.rowLeft]}>
                <View style={styles.botAvatar}>
                  <Ionicons name="sparkles" size={13} color={COLORS.mint} />
                </View>
                <View style={[styles.bubble, styles.botBubble, styles.typingBubble]}>
                  <ActivityIndicator size="small" color={COLORS.tealDark} />
                  <Text style={styles.typingText}>Calculating from your live records...</Text>
                </View>
              </View>
            ) : null
          }
        />

        {/* Hinglish & English Quick Prompts */}
        <View style={styles.chipsWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
            {QUICK_PROMPTS.map((p) => (
              <TouchableOpacity key={p} style={styles.promptChip} onPress={() => sendMessage(p)} activeOpacity={0.75}>
                <Text style={styles.promptText}>{p}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Voice-first Composer */}
        <View style={styles.composer}>
          <TextInput
            style={styles.input}
            placeholder='Speak (keyboard mic) or type in Hinglish...'
            placeholderTextColor={COLORS.textMuted}
            value={input}
            onChangeText={setInput}
            onSubmitEditing={() => sendMessage()}
            returnKeyType="send"
          />
          <TouchableOpacity
            style={[styles.sendBtn, !input.trim() && { opacity: 0.45 }]}
            onPress={() => sendMessage()}
            disabled={!input.trim() || sending}
          >
            <Ionicons name="send" size={18} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* Multi-Conversation History Modal */}
      <Modal visible={historyOpen} transparent animationType="slide" onRequestClose={() => setHistoryOpen(false)}>
        <View style={styles.histBackdrop}>
          <View style={styles.histSheet}>
            <View style={styles.histHead}>
              <Text style={styles.histTitle}>Conversation History</Text>
              <TouchableOpacity onPress={() => setHistoryOpen(false)}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.newChatBtn}
              onPress={() => {
                startNewConversation();
                setHistoryOpen(false);
              }}
            >
              <Ionicons name="add-circle" size={18} color={COLORS.white} />
              <Text style={styles.newChatText}>Start New Conversation</Text>
            </TouchableOpacity>

            <ScrollView style={{ maxHeight: 360 }}>
              {(conversations || []).map((conv) => {
                const active = conv.id === activeConversationId;
                return (
                  <View key={conv.id} style={[styles.convRow, active && styles.convActive]}>
                    <TouchableOpacity
                      style={{ flex: 1, paddingRight: 8 }}
                      onPress={() => {
                        selectConversation(conv.id);
                        setHistoryOpen(false);
                      }}
                    >
                      <Text style={[styles.convTitle, active && { color: COLORS.tealDark }]} numberOfLines={1}>
                        {conv.title || 'New Chat'}
                      </Text>
                      <Text style={styles.convMeta}>
                        {(conv.messages || []).length} messages
                        {active ? ' • Active' : ''}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() =>
                        Alert.alert('Delete conversation?', `Remove "${conv.title}"?`, [
                          { text: 'Cancel', style: 'cancel' },
                          { text: 'Delete', style: 'destructive', onPress: () => deleteConversation(conv.id) },
                        ])
                      }
                    >
                      <Ionicons name="trash-outline" size={18} color={COLORS.textMuted} />
                    </TouchableOpacity>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <ConfettiBurst triggerKey={confettiKey} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  title: { fontSize: 16.5, fontWeight: '800', color: COLORS.navy },
  liveRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.income, marginRight: 5 },
  subtitle: { fontSize: 11.5, color: COLORS.textSecondary, fontWeight: '600', flex: 1 },
  headerBtns: { flexDirection: 'row', gap: 6 },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.cardMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  iconBtnActive: { backgroundColor: COLORS.tealSoft, borderColor: '#AEE1D5' },
  chatList: { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 12 },
  msgRow: { flexDirection: 'row', marginBottom: 12, alignItems: 'flex-end' },
  rowRight: { justifyContent: 'flex-end' },
  rowLeft: { justifyContent: 'flex-start' },
  botAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  bubble: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 11 },
  userBubble: { backgroundColor: COLORS.navy, borderBottomRightRadius: 5 },
  botBubble: { backgroundColor: COLORS.white, borderBottomLeftRadius: 5, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.sm },
  msgText: { fontSize: 14.2, lineHeight: 20.5 },
  userText: { color: COLORS.white },
  botText: { color: COLORS.text },
  replayBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 7 },
  sourceTag: { fontSize: 10.5, color: COLORS.textMuted, fontWeight: '600' },
  typingBubble: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  typingText: { fontSize: 13, color: COLORS.textSecondary },
  actionCard: {
    marginTop: 8,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 13,
    borderWidth: 1.5,
    borderColor: COLORS.mint,
    ...SHADOWS.sm,
  },
  actionHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 9 },
  actionTitle: { fontSize: 13.5, fontWeight: '800', color: COLORS.navy },
  diffRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  diffBox: { flex: 1, backgroundColor: COLORS.cardMuted, padding: 9, borderRadius: RADIUS.sm, alignItems: 'center' },
  diffBoxNew: { backgroundColor: COLORS.tealSoft },
  diffLabel: { fontSize: 9, fontWeight: '800', color: COLORS.textMuted, letterSpacing: 0.6 },
  diffValOld: { fontSize: 13.5, fontWeight: '700', color: COLORS.textSecondary, marginTop: 2 },
  diffValNew: { fontSize: 13.5, fontWeight: '800', color: COLORS.tealDark, marginTop: 2 },
  impactText: { fontSize: 12, color: COLORS.textSecondary, marginTop: 9, lineHeight: 17 },
  actionBtns: { flexDirection: 'row', gap: 8, marginTop: 11 },
  cancelBtn: { flex: 0.9, height: 38, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.borderStrong, alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary },
  confirmBtn: { flex: 1.6, height: 38, borderRadius: RADIUS.md, backgroundColor: COLORS.tealDark, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  confirmText: { fontSize: 13, fontWeight: '800', color: COLORS.white },
  doneBanner: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.incomeSoft, padding: 8, borderRadius: RADIUS.sm, marginTop: 10 },
  doneText: { fontSize: 12, fontWeight: '700', color: COLORS.income, flex: 1 },
  afterActionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  viewHomeBtn: { paddingVertical: 4, paddingHorizontal: 2 },
  viewHomeText: { fontSize: 12.5, fontWeight: '800', color: COLORS.tealDark },
  undoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.cardMuted,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  undoText: { fontSize: 11.5, fontWeight: '700', color: COLORS.textSecondary },
  chipsWrap: { paddingVertical: 8 },
  chipsScroll: { paddingHorizontal: 14, gap: 8 },
  promptChip: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderStrong, paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADIUS.pill },
  promptText: { fontSize: 12, fontWeight: '600', color: COLORS.navy },
  composer: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, backgroundColor: COLORS.white, borderTopWidth: 1, borderTopColor: COLORS.border },
  input: { flex: 1, height: 46, borderRadius: RADIUS.pill, backgroundColor: COLORS.bg, paddingHorizontal: 16, fontSize: 14, color: COLORS.text, marginRight: 10 },
  sendBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: COLORS.coral, alignItems: 'center', justifyContent: 'center', ...SHADOWS.coral },
  histBackdrop: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'flex-end' },
  histSheet: { backgroundColor: COLORS.white, borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl, padding: 20, maxHeight: '72%' },
  histHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  histTitle: { fontSize: 18, fontWeight: '800', color: COLORS.navy },
  newChatBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: COLORS.tealDark, height: 44, borderRadius: RADIUS.md, marginBottom: 14 },
  newChatText: { color: COLORS.white, fontSize: 14, fontWeight: '800' },
  convRow: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border, marginBottom: 8, backgroundColor: COLORS.cardMuted },
  convActive: { borderColor: COLORS.teal, backgroundColor: COLORS.tealSoft },
  convTitle: { fontSize: 14, fontWeight: '700', color: COLORS.navy },
  convMeta: { fontSize: 11.5, color: COLORS.textMuted, marginTop: 2 },
});
