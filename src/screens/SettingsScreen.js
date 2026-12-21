import React, { useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import FinancialCard from '../components/FinancialCard';
import NemoMascot from '../components/NemoMascot';
import PrimaryButton from '../components/PrimaryButton';
import { useApp } from '../context/AppContext';
import { checkBackendHealth } from '../services/aiService';
import { scheduleTestNotification } from '../services/notificationService';
import { shareFinancialReport } from '../services/exportService';
import { formatCurrency } from '../utils/currency';
import { COLORS, RADIUS } from '../theme';

export default function SettingsScreen({ navigation }) {
  const {
    profile,
    session,
    summary,
    goals,
    transactions,
    isSupabaseConfigured,
    backendUrl,
    setBackendUrl,
    voiceRepliesEnabled,
    setVoiceRepliesEnabled,
    budgetAlertsEnabled,
    setBudgetAlertsEnabled,
    notificationPrefs,
    setNotificationPref,
    setCurrency,
    updateProfile,
    clearChatHistory,
    resetDemoData,
    signOut,
  } = useApp();

  const [urlInput, setUrlInput] = useState(backendUrl || '');
  const [healthStatus, setHealthStatus] = useState('');
  const [testing, setTesting] = useState(false);
  const [incomeInput, setIncomeInput] = useState(String(profile.monthlyIncome || 0));
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [pName, setPName] = useState(profile.name || '');
  const [pAge, setPAge] = useState(profile.age || '');
  const [pOcc, setPOcc] = useState(profile.occupation || '');
  const [pDebt, setPDebt] = useState(String(profile.totalDebt || 0));
  const [pSavings, setPSavings] = useState(String(profile.currentSavings || 0));

  const handleSaveBackend = async () => {
    await setBackendUrl(urlInput);
    setTesting(true);
    const res = await checkBackendHealth(urlInput);
    setTesting(false);
    setHealthStatus(res.ok ? `✅ ${res.message}` : `ℹ️ ${res.message}`);
  };

  const handleSaveIncome = () => {
    const val = Number(incomeInput);
    if (!(val >= 0)) return;
    updateProfile({ monthlyIncome: val });
    Alert.alert('Saved', `Monthly income updated to ${formatCurrency(val, profile.currency)}.`);
  };

  const handleClearChat = () => {
    Alert.alert('Clear chat history?', 'Resets your conversation history with Nemo.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clearChatHistory },
    ]);
  };

  const handleReset = () => {
    Alert.alert('Reset demo data?', 'Restores the sample transactions, budgets, and goals.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: resetDemoData },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Profile & Settings</Text>

        {/* Profile Identity Card */}
        <FinancialCard style={styles.profileCard}>
          <NemoMascot size={60} float={false} mood={summary.nemoMood} />
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={styles.name}>{profile.name || 'Friend'}</Text>
            <Text style={styles.email}>{profile.email || session?.email || 'demo@nemoai.app'}</Text>
            <Text style={styles.metaLine}>
              {[profile.age ? `${profile.age} yrs` : null, profile.employment, profile.occupation]
                .filter(Boolean)
                .join(' • ') || 'Nemo AI Member'}
            </Text>
          </View>
        </FinancialCard>

        {/* Currency Switcher */}
        <FinancialCard style={styles.card}>
          <Text style={styles.cardTitle}>Display Currency</Text>
          <View style={styles.currencyRow}>
            {[
              { code: 'INR', sym: '₹', label: 'INR (Rupee)' },
              { code: 'USD', sym: '$', label: 'USD (Dollar)' },
            ].map((opt) => {
              const active = profile.currency === opt.code;
              return (
                <TouchableOpacity
                  key={opt.code}
                  style={[styles.currBtn, active && styles.currActive]}
                  onPress={() => setCurrency(opt.code)}
                >
                  <Text style={[styles.currSym, active && { color: COLORS.coral }]}>{opt.sym}</Text>
                  <Text style={[styles.currLabel, active && { color: COLORS.navy }]}>{opt.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </FinancialCard>

        {/* Voice & Alerts Preferences */}
        <FinancialCard style={styles.card}>
          <Text style={styles.cardTitle}>Companion Preferences</Text>
          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.switchLabel}>Spoken Voice Replies</Text>
              <Text style={styles.switchSub}>Nemo speaks answers aloud automatically</Text>
            </View>
            <Switch
              value={voiceRepliesEnabled}
              onValueChange={setVoiceRepliesEnabled}
              trackColor={{ false: COLORS.borderStrong, true: COLORS.teal }}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.switchLabel}>Budget & Pattern Alerts</Text>
              <Text style={styles.switchSub}>Show proactive coaching insights on Home</Text>
            </View>
            <Switch
              value={budgetAlertsEnabled}
              onValueChange={setBudgetAlertsEnabled}
              trackColor={{ false: COLORS.borderStrong, true: COLORS.teal }}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.switchLabel}>Monthly Budget Reminders</Text>
              <Text style={styles.switchSub}>Check-in alerts before month-end</Text>
            </View>
            <Switch
              value={Boolean(notificationPrefs?.budgetReminders)}
              onValueChange={(v) => setNotificationPref('budgetReminders', v)}
              trackColor={{ false: COLORS.borderStrong, true: COLORS.teal }}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.switchLabel}>Savings Goal Reminders</Text>
              <Text style={styles.switchSub}>Gentle nudges for active milestones</Text>
            </View>
            <Switch
              value={Boolean(notificationPrefs?.savingsReminders)}
              onValueChange={(v) => setNotificationPref('savingsReminders', v)}
              trackColor={{ false: COLORS.borderStrong, true: COLORS.teal }}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.switchLabel}>Monthly Summary Digest</Text>
              <Text style={styles.switchSub}>Recap income, spending & savings rate</Text>
            </View>
            <Switch
              value={Boolean(notificationPrefs?.monthlySummary)}
              onValueChange={(v) => setNotificationPref('monthlySummary', v)}
              trackColor={{ false: COLORS.borderStrong, true: COLORS.teal }}
            />
          </View>
          <PrimaryButton
            title="Send Test Alert (3s)"
            variant="outline"
            icon="notifications-outline"
            onPress={async () => {
              const res = await scheduleTestNotification({
                screen: 'Goals',
                safeSpendText: formatCurrency(summary.safeDailySpend, profile.currency),
              });
              Alert.alert(res.ok ? 'Notification Scheduled' : 'Permission Needed', res.message);
            }}
            style={{ marginTop: 10, height: 44 }}
          />
        </FinancialCard>

        {/* Monthly Income Update */}
        <FinancialCard style={styles.card}>
          <Text style={styles.cardTitle}>Financial Profile — Monthly Income</Text>
          <View style={styles.inlineRow}>
            <TextInput
              style={[styles.input, { flex: 1, marginRight: 10 }]}
              value={incomeInput}
              onChangeText={setIncomeInput}
              keyboardType="numeric"
              placeholder="75000"
              placeholderTextColor={COLORS.textMuted}
            />
            <TouchableOpacity style={styles.smallSaveBtn} onPress={handleSaveIncome}>
              <Text style={styles.smallSaveText}>Save</Text>
            </TouchableOpacity>
          </View>
        </FinancialCard>

        {/* Backend & Gemini Connection */}
        <FinancialCard style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Node.js AI Backend URL</Text>
            <Ionicons name="server-outline" size={18} color={COLORS.tealDark} />
          </View>
          <Text style={styles.cardSub}>
            API keys stay safely on your backend. Leave blank for the grounded local engine.
          </Text>
          <TextInput
            style={[styles.input, { marginTop: 10 }]}
            value={urlInput}
            onChangeText={setUrlInput}
            placeholder="http://192.168.1.10:4000"
            placeholderTextColor={COLORS.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <PrimaryButton
            title="Save & Test Connection"
            variant="teal"
            loading={testing}
            onPress={handleSaveBackend}
            style={{ marginTop: 12, height: 46 }}
          />
          {healthStatus ? <Text style={styles.healthText}>{healthStatus}</Text> : null}
        </FinancialCard>

        {/* Privacy & Data Status */}
        <FinancialCard style={styles.card}>
          <Text style={styles.cardTitle}>Privacy & Integrations</Text>
          <StatusRow label="Action Permission Guard" ok value="Always Ask First" />
          <StatusRow label="Supabase Auth & DB" ok={isSupabaseConfigured} value={isSupabaseConfigured ? 'Connected' : 'Local Mode'} />
          <StatusRow label="PDF Statement Parser" ok={Boolean(backendUrl)} value={backendUrl ? 'Live Backend' : 'Sample Preview'} />
        </FinancialCard>

        {/* Shortcuts */}
        <FinancialCard style={styles.card}>
          <TouchableOpacity
            style={styles.actionRow}
            onPress={() => {
              setPName(profile.name || '');
              setPAge(profile.age || '');
              setPOcc(profile.occupation || '');
              setPDebt(String(profile.totalDebt || 0));
              setPSavings(String(profile.currentSavings || 0));
              setEditProfileOpen(true);
            }}
          >
            <Ionicons name="person-outline" size={20} color={COLORS.navy} />
            <Text style={styles.actionLabel}>Edit Profile & Financial Info</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.actionRow} onPress={() => setPrivacyOpen(true)}>
            <Ionicons name="shield-checkmark-outline" size={20} color={COLORS.navy} />
            <Text style={styles.actionLabel}>Privacy & Data Security</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.actionRow} onPress={() => navigation.navigate('Goals')}>
            <Ionicons name="trophy-outline" size={20} color={COLORS.navy} />
            <Text style={styles.actionLabel}>Goals & Bill Reminders</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.actionRow} onPress={() => navigation.navigate('Statement')}>
            <Ionicons name="document-text-outline" size={20} color={COLORS.navy} />
            <Text style={styles.actionLabel}>Upload Bank Statement (PDF)</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity
            style={styles.actionRow}
            onPress={() =>
              shareFinancialReport({ profile, summary, goals, transactions }).catch(() =>
                Alert.alert('Share failed', 'Could not open the share sheet.')
              )
            }
          >
            <Ionicons name="share-social-outline" size={20} color={COLORS.tealDark} />
            <Text style={[styles.actionLabel, { color: COLORS.tealDark }]}>Share Financial Summary Report</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.actionRow} onPress={handleClearChat}>
            <Ionicons name="chatbubble-ellipses-outline" size={20} color={COLORS.navy} />
            <Text style={styles.actionLabel}>Clear Chat History</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.actionRow} onPress={handleReset}>
            <Ionicons name="refresh-outline" size={20} color={COLORS.coralDark} />
            <Text style={[styles.actionLabel, { color: COLORS.coralDark }]}>Reset Demo Data</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        </FinancialCard>

        <PrimaryButton
          title="Sign Out"
          variant="outline"
          icon="log-out-outline"
          onPress={signOut}
          style={{ marginTop: 6, marginBottom: 28 }}
        />
      </ScrollView>

      {/* Edit Profile & Financial Info Modal */}
      <Modal visible={editProfileOpen} transparent animationType="fade" onRequestClose={() => setEditProfileOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Profile & Finances</Text>
            <Text style={styles.mLabel}>Name</Text>
            <TextInput style={styles.input} value={pName} onChangeText={setPName} />
            <Text style={styles.mLabel}>Age</Text>
            <TextInput style={styles.input} value={pAge} onChangeText={setPAge} keyboardType="numeric" />
            <Text style={styles.mLabel}>Occupation</Text>
            <TextInput style={styles.input} value={pOcc} onChangeText={setPOcc} />
            <Text style={styles.mLabel}>Current Savings</Text>
            <TextInput style={styles.input} value={pSavings} onChangeText={setPSavings} keyboardType="numeric" />
            <Text style={styles.mLabel}>Total Debt</Text>
            <TextInput style={styles.input} value={pDebt} onChangeText={setPDebt} keyboardType="numeric" />
            <PrimaryButton
              title="Save Changes"
              variant="teal"
              onPress={() => {
                updateProfile({
                  name: pName.trim() || profile.name,
                  age: pAge.trim(),
                  occupation: pOcc.trim(),
                  currentSavings: Number(pSavings) || 0,
                  totalDebt: Number(pDebt) || 0,
                });
                setEditProfileOpen(false);
              }}
              style={{ marginTop: 16 }}
            />
            <PrimaryButton title="Cancel" variant="ghost" onPress={() => setEditProfileOpen(false)} style={{ marginTop: 4 }} />
          </View>
        </View>
      </Modal>

      {/* Privacy Information Modal */}
      <Modal visible={privacyOpen} transparent animationType="fade" onRequestClose={() => setPrivacyOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Privacy & Security</Text>
            <Text style={styles.privacyText}>
              • Your financial data stays stored on your device (and your private Supabase account if configured with Row Level Security).
            </Text>
            <Text style={styles.privacyText}>
              • AI API keys never ship inside the mobile APK — Gemini calls run strictly through the Node.js backend.
            </Text>
            <Text style={styles.privacyText}>
              • Nemo never modifies your budgets, goals, or transactions without your explicit Confirm & Apply approval, and supports one-tap Undo.
            </Text>
            <PrimaryButton title="Got it" variant="teal" onPress={() => setPrivacyOpen(false)} style={{ marginTop: 14 }} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function StatusRow({ label, ok, value }) {
  return (
    <View style={styles.statusRow}>
      <Text style={styles.statusLabel}>{label}</Text>
      <View style={[styles.statusBadge, { backgroundColor: ok ? COLORS.tealSoft : COLORS.cardMuted }]}>
        <Text style={[styles.statusValue, { color: ok ? COLORS.tealDark : COLORS.textSecondary }]}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 16 },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.navy, marginBottom: 14 },
  profileCard: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  name: { fontSize: 18, fontWeight: '800', color: COLORS.navy },
  email: { fontSize: 12.5, color: COLORS.textSecondary, marginTop: 1 },
  metaLine: { fontSize: 11.5, color: COLORS.tealDark, fontWeight: '700', marginTop: 4 },
  card: { marginBottom: 13 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.navy },
  cardSub: { fontSize: 12.5, color: COLORS.textMuted, marginTop: 3, lineHeight: 18 },
  currencyRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  currBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, borderRadius: RADIUS.md, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.cardMuted },
  currActive: { borderColor: COLORS.coral, backgroundColor: COLORS.coralSoft },
  currSym: { fontSize: 17, fontWeight: '800', color: COLORS.textSecondary },
  currLabel: { fontSize: 13.5, fontWeight: '700', color: COLORS.textSecondary },
  switchRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  switchLabel: { fontSize: 14, fontWeight: '700', color: COLORS.navy },
  switchSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  inlineRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  input: { height: 46, borderRadius: RADIUS.md, backgroundColor: COLORS.cardMuted, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 12, fontSize: 14, color: COLORS.text },
  smallSaveBtn: { height: 46, paddingHorizontal: 20, borderRadius: RADIUS.md, backgroundColor: COLORS.navy, alignItems: 'center', justifyContent: 'center' },
  smallSaveText: { color: COLORS.white, fontWeight: '700', fontSize: 14 },
  healthText: { fontSize: 12.5, color: COLORS.textSecondary, marginTop: 10, fontWeight: '600' },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  statusLabel: { fontSize: 13, color: COLORS.textSecondary, flex: 1, paddingRight: 8 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill },
  statusValue: { fontSize: 11.5, fontWeight: '700' },
  actionRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 },
  actionLabel: { flex: 1, fontSize: 14.5, fontWeight: '600', color: COLORS.navy },
  divider: { height: 1, backgroundColor: '#F0ECE2' },
  modalBackdrop: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.navy, marginBottom: 10 },
  mLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, marginTop: 9, marginBottom: 4 },
  privacyText: { fontSize: 13.5, color: COLORS.textSecondary, lineHeight: 20, marginBottom: 10 },
});
