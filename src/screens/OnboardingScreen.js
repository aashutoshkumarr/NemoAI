import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import NemoMascot from '../components/NemoMascot';
import PrimaryButton from '../components/PrimaryButton';
import FinancialCard from '../components/FinancialCard';
import ProgressBar from '../components/ProgressBar';
import { useApp } from '../context/AppContext';
import { parseOnboardingAnswer } from '../services/financeService';
import { parseStatementPDF } from '../services/statementService';
import { speakText, stopSpeaking } from '../services/voiceService';
import { notifySuccess, tapLight } from '../services/hapticService';
import {
  FINANCIAL_CHALLENGES_LIST,
  FINANCIAL_GOALS_LIST,
  PAY_FREQUENCIES,
  formatCurrency,
  getCurrencySymbol,
} from '../utils/currency';
import { COLORS, RADIUS } from '../theme';

const QUESTIONS = [
  {
    key: 'monthlyIncome',
    title: 'Monthly Income',
    prompt: 'Roughly how much do you earn every month?',
    placeholder: 'Tap mic or type — e.g. "I earn 75000"',
    samples: ['50,000', '75,000', '1.2 lakh'],
  },
  {
    key: 'fixedExpenses',
    title: 'Monthly Fixed Expenses',
    prompt: 'What are your regular monthly expenses like rent, bills, and groceries?',
    placeholder: 'e.g. "Around 24000 for rent and bills"',
    samples: ['15,000', '24,000', '40,000'],
  },
  {
    key: 'currentSavings',
    title: 'Current Savings',
    prompt: 'How much do you currently have saved?',
    placeholder: 'e.g. "I have 80000 saved"',
    samples: ['25,000', '80,000', '1.5 lakh'],
  },
  {
    key: 'totalDebt',
    title: 'Debts & EMIs',
    prompt: 'Do you have any loans, EMIs, or credit card debt? Say zero if none.',
    placeholder: 'e.g. "18000" or "no debt"',
    samples: ['0', '18,000', '50,000'],
  },
  {
    key: 'commitments',
    title: 'Key Commitments',
    prompt: 'Any upcoming commitments like rent, family support, or subscriptions?',
    placeholder: 'e.g. "Rent, Wi-Fi and SIP"',
    samples: ['Rent & Wi-Fi', 'College fees', 'Family support'],
  },
  {
    key: 'primaryGoal',
    title: 'Financial Goal',
    prompt: 'What is your top money goal right now?',
    placeholder: 'e.g. "Build an emergency fund"',
    samples: ['Emergency Fund', 'Buy a Laptop', 'Save for Travel', 'Pay Off Debt'],
  },
  {
    key: 'financialChallenge',
    title: 'Biggest Challenge',
    prompt: 'What feels hardest about managing money right now?',
    placeholder: 'e.g. "Weekend food delivery & impulse shopping"',
    samples: ['Eating out spend', 'Saving consistently', 'Tracking small UPI spends'],
  },
];

export default function OnboardingScreen() {
  const {
    profile,
    backendUrl,
    onboardingDraft,
    saveOnboardingDraft,
    addManyTransactions,
    completeOnboarding,
  } = useApp();

  const savedAnswers = onboardingDraft?.answers || {};
  const [stepMode, setStepMode] = useState(onboardingDraft?.step === 1 ? 'review' : 'voice'); // 'voice' | 'review'
  const [qIndex, setQIndex] = useState(Math.min(onboardingDraft?.voiceIndex || 0, QUESTIONS.length - 1));
  const [currency, setCurrency] = useState(savedAnswers.currency || profile.currency || 'INR');
  const [answers, setAnswers] = useState({
    name: savedAnswers.name || profile.name || '',
    age: savedAnswers.age || profile.age || '',
    employment: savedAnswers.employment || profile.employment || 'Salaried',
    occupation: savedAnswers.occupation || profile.occupation || '',
    monthlyIncome: savedAnswers.monthlyIncome || (profile.monthlyIncome ? String(profile.monthlyIncome) : ''),
    payFrequency: savedAnswers.payFrequency || profile.payFrequency || 'Monthly',
    fixedExpenses: savedAnswers.fixedExpenses || (profile.fixedExpenses ? String(profile.fixedExpenses) : ''),
    currentSavings: savedAnswers.currentSavings || (profile.currentSavings ? String(profile.currentSavings) : ''),
    totalDebt: savedAnswers.totalDebt || (profile.totalDebt !== undefined ? String(profile.totalDebt) : ''),
    monthlyDebtRepayment: savedAnswers.monthlyDebtRepayment || (profile.monthlyDebtRepayment ? String(profile.monthlyDebtRepayment) : ''),
    commitments: savedAnswers.commitments || profile.commitments || '',
    selectedGoals: Array.isArray(savedAnswers.selectedGoals) ? savedAnswers.selectedGoals : (profile.selectedGoals || ['Build savings']),
    challenges: Array.isArray(savedAnswers.challenges) ? savedAnswers.challenges : (profile.challenges || ['Spending more than planned']),
    primaryGoal: savedAnswers.primaryGoal || profile.primaryGoal || 'Emergency Fund',
    financialChallenge: savedAnswers.financialChallenge || profile.financialChallenge || '',
  });
  const [draftInput, setDraftInput] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfResult, setPdfResult] = useState(null);

  const handleUploadStatementInOnboarding = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf'],
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets?.[0]) return;
      const file = picked.assets[0];
      setPdfLoading(true);
      const parsed = await parseStatementPDF({ file, currency, backendUrl });
      const rows = parsed.transactions || [];
      if (rows.length > 0) {
        addManyTransactions(rows, parsed.filename || file.name);
        const totalExp = rows.filter((r) => r.type === 'expense').reduce((s, r) => s + Number(r.amount || 0), 0);
        const totalInc = rows.filter((r) => r.type === 'income').reduce((s, r) => s + Number(r.amount || 0), 0);
        setPdfResult({ filename: parsed.filename || file.name, count: rows.length, totalInc, totalExp });
        notifySuccess();
      } else {
        Alert.alert('Could not extract rows', parsed.note || 'Please continue manually or try another PDF.');
      }
      setPdfLoading(false);
    } catch (err) {
      setPdfLoading(false);
      Alert.alert('PDF upload error', err.message || 'Could not process this document.');
    }
  };

  const sym = getCurrencySymbol(currency);
  const currentQ = QUESTIONS[qIndex];
  const progressPct = stepMode === 'review' ? 100 : Math.round(((qIndex + 1) / QUESTIONS.length) * 100);

  // Auto-speak current question aloud when stepping through voice onboarding
  useEffect(() => {
    if (stepMode !== 'voice' || !voiceOn) return;
    const prefix = qIndex === 0 ? `Hi ${answers.name || 'friend'}! ` : '';
    speakText(`${prefix}${currentQ.prompt}`, {
      onStart: () => setSpeaking(true),
      onDone: () => setSpeaking(false),
    });
    return () => stopSpeaking();
  }, [qIndex, stepMode, voiceOn]);

  // Pre-fill current input with existing saved answer when moving back/forward
  useEffect(() => {
    setDraftInput(answers[currentQ.key] || '');
  }, [qIndex]);

  const persistProgress = (nextAnswers, nextIdx, nextMode) => {
    saveOnboardingDraft({
      step: nextMode === 'review' ? 1 : 0,
      voiceIndex: nextIdx,
      answers: { ...nextAnswers, currency },
    });
  };

  const handleNextQuestion = (overrideValue) => {
    stopSpeaking();
    tapLight();
    const raw = overrideValue !== undefined ? overrideValue : draftInput;
    const extracted = parseOnboardingAnswer(currentQ.key, raw);
    const nextAnswers = { ...answers, [currentQ.key]: extracted || raw.trim() };
    setAnswers(nextAnswers);

    if (qIndex < QUESTIONS.length - 1) {
      const nextIdx = qIndex + 1;
      setQIndex(nextIdx);
      persistProgress(nextAnswers, nextIdx, 'voice');
    } else {
      setStepMode('review');
      persistProgress(nextAnswers, qIndex, 'review');
    }
  };

  const handlePrevQuestion = () => {
    stopSpeaking();
    if (qIndex > 0) {
      const nextIdx = qIndex - 1;
      setQIndex(nextIdx);
      persistProgress(answers, nextIdx, 'voice');
    }
  };

  const handleFinish = () => {
    stopSpeaking();
    const incomeNum = Number(answers.monthlyIncome) || 0;
    if (!(incomeNum > 0)) {
      Alert.alert('Monthly income needed', 'Enter your monthly income so Nemo can calculate accurate safe-to-spend limits.');
      return;
    }
    notifySuccess();
    completeOnboarding({
      name: (answers.name || profile.name || 'Friend').trim(),
      age: answers.age,
      employment: answers.employment,
      occupation: answers.occupation,
      currency,
      monthlyIncome: incomeNum,
      payFrequency: answers.payFrequency || 'Monthly',
      fixedExpenses: Number(answers.fixedExpenses) || 0,
      currentSavings: Number(answers.currentSavings) || 0,
      totalDebt: Number(answers.totalDebt) || 0,
      monthlyDebtRepayment: Number(answers.monthlyDebtRepayment) || 0,
      commitments: answers.commitments,
      selectedGoals: answers.selectedGoals || [],
      challenges: answers.challenges || [],
      primaryGoal: answers.primaryGoal || answers.selectedGoals?.[0] || 'Emergency Fund',
      financialChallenge: answers.financialChallenge || answers.challenges?.[0] || '',
    });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Top bar */}
          <View style={styles.topBar}>
            <View style={{ flex: 1 }}>
              <Text style={styles.kicker}>
                {stepMode === 'review' ? 'REVIEW & EDIT' : `VOICE ONBOARDING • ${qIndex + 1}/${QUESTIONS.length}`}
              </Text>
              <ProgressBar progress={progressPct} color={COLORS.teal} height={7} style={{ marginTop: 6 }} />
            </View>
            <TouchableOpacity
              style={styles.voiceToggle}
              onPress={() => {
                if (voiceOn) stopSpeaking();
                setVoiceOn((v) => !v);
              }}
            >
              <Ionicons name={voiceOn ? 'volume-high' : 'volume-mute'} size={18} color={COLORS.navy} />
            </TouchableOpacity>
          </View>

          {stepMode === 'voice' ? (
            <>
              <View style={styles.nemoStage}>
                <NemoMascot
                  size={104}
                  mood={speaking ? 'speaking' : 'listening'}
                  showMoodBadge
                  halo
                  float
                />
                <View style={styles.speechBubble}>
                  <Text style={styles.qTitle}>{currentQ.title}</Text>
                  <Text style={styles.qPrompt}>{currentQ.prompt}</Text>
                </View>
              </View>

              {/* Currency choice on first step */}
              {qIndex === 0 ? (
                <View style={styles.currRow}>
                  {['INR', 'USD'].map((code) => (
                    <TouchableOpacity
                      key={code}
                      style={[styles.currBtn, currency === code && styles.currActive]}
                      onPress={() => setCurrency(code)}
                    >
                      <Text style={[styles.currText, currency === code && { color: COLORS.navy }]}>
                        {code === 'INR' ? '₹ INR' : '$ USD'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : null}

              <FinancialCard style={styles.card}>
                <Text style={styles.micTip}>
                  <Ionicons name="mic" size={13} color={COLORS.tealDark} /> Tap inside & use your keyboard microphone, or type naturally:
                </Text>
                <TextInput
                  style={styles.voiceInput}
                  value={draftInput}
                  onChangeText={setDraftInput}
                  placeholder={currentQ.placeholder}
                  placeholderTextColor={COLORS.textMuted}
                  multiline
                  textAlignVertical="top"
                />

                <View style={styles.sampleWrap}>
                  {currentQ.samples.map((s) => (
                    <TouchableOpacity
                      key={s}
                      style={styles.sampleChip}
                      onPress={() => {
                        setDraftInput(s);
                      }}
                    >
                      <Text style={styles.sampleText}>{s}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.navBtns}>
                  {qIndex > 0 ? (
                    <TouchableOpacity style={styles.prevBtn} onPress={handlePrevQuestion}>
                      <Ionicons name="arrow-back" size={20} color={COLORS.navy} />
                    </TouchableOpacity>
                  ) : null}
                  <PrimaryButton
                    title={qIndex === QUESTIONS.length - 1 ? 'Review Answers' : 'Next Question'}
                    icon="arrow-forward"
                    onPress={() => handleNextQuestion()}
                    style={{ flex: 1 }}
                  />
                </View>
              </FinancialCard>

              <TouchableOpacity
                style={styles.skipReviewBtn}
                onPress={() => {
                  stopSpeaking();
                  setStepMode('review');
                  persistProgress(answers, qIndex, 'review');
                }}
              >
                <Text style={styles.skipReviewText}>Skip to full manual form / review →</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <View style={styles.reviewHeader}>
                <NemoMascot size={62} float={false} mood="happy" />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.reviewTitle}>Here's what Nemo understood</Text>
                  <Text style={styles.reviewSub}>Edit anything below — no bank statement required to start.</Text>
                </View>
              </View>

              <FinancialCard style={styles.card}>
                <Text style={styles.rLabel}>Currency</Text>
                <View style={styles.currRow}>
                  {['INR', 'USD'].map((code) => (
                    <TouchableOpacity
                      key={code}
                      style={[styles.currBtn, currency === code && styles.currActive]}
                      onPress={() => setCurrency(code)}
                    >
                      <Text style={[styles.currText, currency === code && { color: COLORS.navy }]}>
                        {code === 'INR' ? '₹ INR' : '$ USD'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <ReviewField label="Your Name" value={answers.name} onChangeText={(v) => setAnswers({ ...answers, name: v })} />
                <View style={styles.twoCol}>
                  <View style={{ flex: 1 }}>
                    <ReviewField
                      label={`Monthly Income (${sym})`}
                      value={answers.monthlyIncome}
                      onChangeText={(v) => setAnswers({ ...answers, monthlyIncome: v })}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={{ width: 10 }} />
                  <View style={{ flex: 1 }}>
                    <ReviewField
                      label={`Fixed Expenses (${sym})`}
                      value={answers.fixedExpenses}
                      onChangeText={(v) => setAnswers({ ...answers, fixedExpenses: v })}
                      keyboardType="numeric"
                    />
                  </View>
                </View>

                <View style={styles.twoCol}>
                  <View style={{ flex: 1 }}>
                    <ReviewField
                      label={`Current Savings (${sym})`}
                      value={answers.currentSavings}
                      onChangeText={(v) => setAnswers({ ...answers, currentSavings: v })}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={{ width: 10 }} />
                  <View style={{ flex: 1 }}>
                    <ReviewField
                      label={`Debts / EMIs (${sym})`}
                      value={answers.totalDebt}
                      onChangeText={(v) => setAnswers({ ...answers, totalDebt: v })}
                      keyboardType="numeric"
                    />
                  </View>
                </View>

                <ReviewField label="Monthly Debt Repayment (EMI)" value={answers.monthlyDebtRepayment} onChangeText={(v) => setAnswers({ ...answers, monthlyDebtRepayment: v })} keyboardType="numeric" />

                <Text style={[styles.rLabel, { marginTop: 12 }]}>Pay Frequency</Text>
                <View style={styles.sampleWrap}>
                  {PAY_FREQUENCIES.map((freq) => {
                    const active = answers.payFrequency === freq;
                    return (
                      <TouchableOpacity
                        key={freq}
                        style={[styles.sampleChip, active && { backgroundColor: COLORS.navy }]}
                        onPress={() => setAnswers({ ...answers, payFrequency: freq })}
                      >
                        <Text style={[styles.sampleText, active && { color: COLORS.white }]}>{freq}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.rLabel, { marginTop: 12 }]}>Financial Goals (select any)</Text>
                <View style={styles.sampleWrap}>
                  {FINANCIAL_GOALS_LIST.map((g) => {
                    const active = (answers.selectedGoals || []).includes(g);
                    return (
                      <TouchableOpacity
                        key={g}
                        style={[styles.sampleChip, { backgroundColor: active ? COLORS.tealDark : COLORS.cardMuted, borderWidth: 1, borderColor: active ? COLORS.tealDark : COLORS.border }]}
                        onPress={() => {
                          const curr = answers.selectedGoals || [];
                          const next = active ? curr.filter((x) => x !== g) : [...curr, g];
                          setAnswers({ ...answers, selectedGoals: next, primaryGoal: next[0] || answers.primaryGoal });
                        }}
                      >
                        <Text style={[styles.sampleText, { color: active ? COLORS.white : COLORS.textSecondary }]}>{g}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.rLabel, { marginTop: 12 }]}>Current Challenges</Text>
                <View style={styles.sampleWrap}>
                  {FINANCIAL_CHALLENGES_LIST.map((ch) => {
                    const active = (answers.challenges || []).includes(ch);
                    return (
                      <TouchableOpacity
                        key={ch}
                        style={[styles.sampleChip, { backgroundColor: active ? COLORS.coral : COLORS.cardMuted, borderWidth: 1, borderColor: active ? COLORS.coral : COLORS.border }]}
                        onPress={() => {
                          const curr = answers.challenges || [];
                          const next = active ? curr.filter((x) => x !== ch) : [...curr, ch];
                          setAnswers({ ...answers, challenges: next, financialChallenge: next[0] || answers.financialChallenge });
                        }}
                      >
                        <Text style={[styles.sampleText, { color: active ? COLORS.white : COLORS.textSecondary }]}>{ch}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <ReviewField label="Regular Commitments" value={answers.commitments} onChangeText={(v) => setAnswers({ ...answers, commitments: v })} />

                {/* Optional Direct Bank Statement PDF Upload Inside Onboarding */}
                <View style={styles.pdfBox}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Ionicons name="document-text" size={18} color={COLORS.tealDark} />
                    <Text style={styles.pdfBoxTitle}>Optional: Upload Bank Statement PDF</Text>
                  </View>
                  <Text style={styles.pdfBoxSub}>
                    Auto-extract income & expenses into your profile, or skip and continue with manual/voice answers.
                  </Text>
                  <TouchableOpacity
                    style={styles.pdfUploadBtn}
                    onPress={handleUploadStatementInOnboarding}
                    disabled={pdfLoading}
                  >
                    {pdfLoading ? (
                      <ActivityIndicator size="small" color={COLORS.white} />
                    ) : (
                      <>
                        <Ionicons name="cloud-upload-outline" size={16} color={COLORS.white} />
                        <Text style={styles.pdfUploadText}>
                          {pdfResult ? 'Upload Another PDF' : 'Choose PDF Statement'}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                  {pdfResult ? (
                    <Text style={styles.pdfDoneText}>
                      ✓ Imported {pdfResult.count} rows from {pdfResult.filename} (+{formatCurrency(pdfResult.totalInc, currency)} / -{formatCurrency(pdfResult.totalExp, currency)})
                    </Text>
                  ) : null}
                </View>

                <PrimaryButton
                  title="Launch My Nemo Dashboard"
                  variant="teal"
                  icon="rocket-outline"
                  onPress={handleFinish}
                  style={{ marginTop: 20 }}
                />
                <PrimaryButton
                  title="Back to Voice Questions"
                  variant="ghost"
                  icon="mic-outline"
                  onPress={() => setStepMode('voice')}
                  style={{ marginTop: 6 }}
                />
              </FinancialCard>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ReviewField({ label, value, onChangeText, keyboardType = 'default' }) {
  return (
    <View style={{ marginTop: 11 }}>
      <Text style={styles.rLabel}>{label}</Text>
      <TextInput
        style={styles.rInput}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        placeholderTextColor={COLORS.textMuted}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32 },
  topBar: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  kicker: { fontSize: 11, fontWeight: '800', color: COLORS.tealDark, letterSpacing: 1 },
  voiceToggle: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  nemoStage: { alignItems: 'center', marginBottom: 16 },
  speechBubble: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginTop: 14,
    width: '100%',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  qTitle: { fontSize: 12, fontWeight: '800', color: COLORS.coral, letterSpacing: 0.6, textTransform: 'uppercase' },
  qPrompt: { fontSize: 18, fontWeight: '700', color: COLORS.navy, marginTop: 4, lineHeight: 25 },
  currRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  currBtn: {
    flex: 1,
    height: 40,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  currActive: { borderColor: COLORS.teal, backgroundColor: COLORS.tealSoft },
  currText: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary },
  card: { padding: 18 },
  micTip: { fontSize: 12.5, fontWeight: '600', color: COLORS.tealDark, marginBottom: 10 },
  voiceInput: {
    minHeight: 88,
    backgroundColor: COLORS.cardMuted,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 13,
    fontSize: 15,
    color: COLORS.text,
  },
  sampleWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  sampleChip: {
    backgroundColor: COLORS.mint,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  sampleText: { fontSize: 12.5, fontWeight: '700', color: COLORS.navy },
  navBtns: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 18 },
  prevBtn: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.cardMuted,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipReviewBtn: { alignItems: 'center', paddingVertical: 14 },
  skipReviewText: { fontSize: 13, fontWeight: '700', color: COLORS.navyMuted },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  reviewTitle: { fontSize: 20, fontWeight: '800', color: COLORS.navy },
  reviewSub: { fontSize: 12.5, color: COLORS.textSecondary, marginTop: 2 },
  twoCol: { flexDirection: 'row' },
  rLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 5 },
  rInput: {
    height: 46,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.cardMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    fontSize: 14.5,
    color: COLORS.text,
  },
  pdfBox: {
    backgroundColor: COLORS.tealSoft,
    padding: 13,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: '#AEE1D5',
    marginTop: 14,
  },
  pdfBoxTitle: { fontSize: 13.5, fontWeight: '800', color: COLORS.navy },
  pdfBoxSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4, lineHeight: 17 },
  pdfUploadBtn: {
    marginTop: 10,
    height: 40,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.navy,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  pdfUploadText: { fontSize: 13, fontWeight: '700', color: COLORS.white },
  pdfDoneText: { fontSize: 11.5, fontWeight: '700', color: COLORS.income, marginTop: 8, lineHeight: 16 },
});
