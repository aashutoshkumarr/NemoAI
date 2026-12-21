import React, { useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import FinancialCard from '../components/FinancialCard';
import ProgressBar from '../components/ProgressBar';
import PrimaryButton from '../components/PrimaryButton';
import { useApp } from '../context/AppContext';
import { notifySuccess } from '../services/hapticService';
import { formatCurrency, getCurrencySymbol } from '../utils/currency';
import { COLORS, GRADIENTS, RADIUS } from '../theme';

const GOAL_COLORS = ['#2A9D8F', '#E07A5F', '#2C6E91', '#D99B26', '#6B7A8F'];

export default function GoalsScreen({ navigation }) {
  const {
    profile,
    goals,
    reminders,
    summary,
    addGoal,
    contributeToGoal,
    deleteGoal,
    addReminder,
    toggleReminder,
    deleteReminder,
  } = useApp();
  const c = profile.currency || 'INR';
  const sym = getCurrencySymbol(c);

  const [goalModal, setGoalModal] = useState(false);
  const [gTitle, setGTitle] = useState('');
  const [gTarget, setGTarget] = useState('');
  const [gDeadline, setGDeadline] = useState('Dec 2027');

  const [contribGoal, setContribGoal] = useState(null);
  const [contribAmount, setContribAmount] = useState('');

  const [remModal, setRemModal] = useState(false);
  const [rTitle, setRTitle] = useState('');
  const [rDue, setRDue] = useState('28 Dec');
  const [rAmount, setRAmount] = useState('');

  const handleAddGoal = () => {
    const t = Number(gTarget);
    if (!gTitle.trim() || !(t > 0)) {
      Alert.alert('Missing details', 'Enter a goal name and a valid target amount.');
      return;
    }
    addGoal({
      title: gTitle.trim(),
      target: t,
      current: 0,
      deadline: gDeadline.trim() || 'Dec 2027',
      color: GOAL_COLORS[goals.length % GOAL_COLORS.length],
    });
    setGTitle('');
    setGTarget('');
    setGoalModal(false);
  };

  const handleContribute = () => {
    const val = Number(contribAmount);
    if (!contribGoal || !(val > 0)) return;
    contributeToGoal(contribGoal.id, val);
    notifySuccess();
    setContribGoal(null);
    setContribAmount('');
  };

  const handleAddReminder = () => {
    if (!rTitle.trim()) return;
    addReminder({ title: rTitle.trim(), dueDate: rDue.trim() || 'Upcoming', amount: Number(rAmount) || 0 });
    setRTitle('');
    setRAmount('');
    setRemModal(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={20} color={COLORS.navy} />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.title}>Goals & Reminders</Text>
            <Text style={styles.subtitle}>Build wealth & never miss a bill</Text>
          </View>
          <TouchableOpacity style={styles.addBtn} onPress={() => setGoalModal(true)}>
            <Ionicons name="add" size={22} color={COLORS.white} />
          </TouchableOpacity>
        </View>

        <LinearGradient colors={GRADIENTS.navyTeal} style={styles.hero}>
          <Text style={styles.heroLabel}>Total Goal Savings</Text>
          <Text style={styles.heroBig}>{formatCurrency(summary.totalGoalCurrent, c)}</Text>
          <Text style={styles.heroSub}>
            of {formatCurrency(summary.totalGoalTarget, c)} target ({summary.goalsProgress}%)
          </Text>
          <ProgressBar
            progress={summary.goalsProgress}
            color={COLORS.teal}
            height={9}
            trackColor="rgba(255,255,255,0.2)"
            style={{ marginTop: 12 }}
          />
        </LinearGradient>

        <Text style={styles.sectionTitle}>Active Savings Goals</Text>
        {goals.map((g) => {
          const pct = g.target > 0 ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0;
          return (
            <FinancialCard key={g.id} style={styles.goalCard}>
              <View style={styles.goalTop}>
                <View style={[styles.goalIcon, { backgroundColor: `${g.color}18` }]}>
                  <Ionicons name={g.icon || 'flag'} size={20} color={g.color || COLORS.teal} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.goalTitle}>{g.title}</Text>
                  <Text style={styles.goalMeta}>Target by {g.deadline}</Text>
                </View>
                <TouchableOpacity
                  onPress={() =>
                    Alert.alert('Delete goal?', `Remove "${g.title}"?`, [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Delete', style: 'destructive', onPress: () => deleteGoal(g.id) },
                    ])
                  }
                >
                  <Ionicons name="trash-outline" size={18} color={COLORS.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={styles.goalNumbers}>
                <Text style={styles.goalCurrent}>{formatCurrency(g.current, c)}</Text>
                <Text style={styles.goalTarget}>of {formatCurrency(g.target, c)} ({pct}%)</Text>
              </View>
              <ProgressBar progress={pct} color={g.color || COLORS.teal} height={8} style={{ marginTop: 8 }} />

              <TouchableOpacity
                style={[styles.contribBtn, { backgroundColor: `${g.color || COLORS.teal}15` }]}
                onPress={() => {
                  setContribGoal(g);
                  setContribAmount('');
                }}
              >
                <Ionicons name="add-circle" size={16} color={g.color || COLORS.teal} />
                <Text style={[styles.contribText, { color: g.color || COLORS.teal }]}>Add Money to Goal</Text>
              </TouchableOpacity>
            </FinancialCard>
          );
        })}

        {/* Reminders */}
        <View style={[styles.sectionHeadRow, { marginTop: 12 }]}>
          <Text style={styles.sectionTitle}>Bill & SIP Reminders</Text>
          <TouchableOpacity onPress={() => setRemModal(true)}>
            <Text style={styles.linkText}>+ Add</Text>
          </TouchableOpacity>
        </View>
        {reminders.map((r) => (
          <FinancialCard key={r.id} style={styles.remCard}>
            <TouchableOpacity style={styles.remRow} onPress={() => toggleReminder(r.id)}>
              <Ionicons
                name={r.completed ? 'checkmark-circle' : 'ellipse-outline'}
                size={24}
                color={r.completed ? COLORS.teal : COLORS.textMuted}
              />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={[styles.remTitle, r.completed && styles.remDone]}>{r.title}</Text>
                <Text style={styles.remMeta}>Due {r.dueDate}</Text>
              </View>
              {r.amount > 0 ? (
                <Text style={styles.remAmount}>{formatCurrency(r.amount, c)}</Text>
              ) : null}
              <TouchableOpacity onPress={() => deleteReminder(r.id)} style={{ marginLeft: 10 }}>
                <Ionicons name="close-circle-outline" size={19} color={COLORS.textMuted} />
              </TouchableOpacity>
            </TouchableOpacity>
          </FinancialCard>
        ))}
      </ScrollView>

      {/* New Goal Modal */}
      <Modal visible={goalModal} transparent animationType="fade" onRequestClose={() => setGoalModal(false)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Create Savings Goal</Text>
            <Text style={styles.mLabel}>Goal Name</Text>
            <TextInput style={styles.mInput} placeholder="e.g. New Laptop" placeholderTextColor={COLORS.textMuted} value={gTitle} onChangeText={setGTitle} />
            <Text style={styles.mLabel}>Target Amount ({sym})</Text>
            <TextInput style={styles.mInput} placeholder="50000" placeholderTextColor={COLORS.textMuted} value={gTarget} onChangeText={setGTarget} keyboardType="numeric" />
            <Text style={styles.mLabel}>Target Date</Text>
            <TextInput style={styles.mInput} placeholder="Dec 2027" placeholderTextColor={COLORS.textMuted} value={gDeadline} onChangeText={setGDeadline} />
            <PrimaryButton title="Save Goal" onPress={handleAddGoal} style={{ marginTop: 16 }} />
            <PrimaryButton title="Cancel" variant="ghost" onPress={() => setGoalModal(false)} style={{ marginTop: 6 }} />
          </View>
        </View>
      </Modal>

      {/* Contribute Modal */}
      <Modal visible={Boolean(contribGoal)} transparent animationType="fade" onRequestClose={() => setContribGoal(null)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add to {contribGoal?.title}</Text>
            <Text style={styles.mLabel}>Amount ({sym})</Text>
            <TextInput style={styles.mInput} placeholder="2000" placeholderTextColor={COLORS.textMuted} value={contribAmount} onChangeText={setContribAmount} keyboardType="numeric" autoFocus />
            <PrimaryButton title="Contribute" variant="teal" onPress={handleContribute} style={{ marginTop: 16 }} />
            <PrimaryButton title="Cancel" variant="ghost" onPress={() => setContribGoal(null)} style={{ marginTop: 6 }} />
          </View>
        </View>
      </Modal>

      {/* New Reminder Modal */}
      <Modal visible={remModal} transparent animationType="fade" onRequestClose={() => setRemModal(false)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>New Reminder</Text>
            <Text style={styles.mLabel}>Title</Text>
            <TextInput style={styles.mInput} placeholder="e.g. Wi-Fi Bill" placeholderTextColor={COLORS.textMuted} value={rTitle} onChangeText={setRTitle} />
            <Text style={styles.mLabel}>Due Date</Text>
            <TextInput style={styles.mInput} placeholder="28 Dec" placeholderTextColor={COLORS.textMuted} value={rDue} onChangeText={setRDue} />
            <Text style={styles.mLabel}>Amount ({sym}, optional)</Text>
            <TextInput style={styles.mInput} placeholder="999" placeholderTextColor={COLORS.textMuted} value={rAmount} onChangeText={setRAmount} keyboardType="numeric" />
            <PrimaryButton title="Add Reminder" onPress={handleAddReminder} style={{ marginTop: 16 }} />
            <PrimaryButton title="Cancel" variant="ghost" onPress={() => setRemModal(false)} style={{ marginTop: 6 }} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 32 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.navy },
  subtitle: { fontSize: 12, color: COLORS.textMuted },
  addBtn: { width: 40, height: 40, borderRadius: RADIUS.md, backgroundColor: COLORS.coral, alignItems: 'center', justifyContent: 'center' },
  hero: { borderRadius: RADIUS.xl, padding: 20, marginBottom: 18 },
  heroLabel: { color: 'rgba(226,232,240,0.8)', fontSize: 12.5, fontWeight: '600' },
  heroBig: { color: COLORS.white, fontSize: 30, fontWeight: '800', marginTop: 4 },
  heroSub: { color: 'rgba(226,232,240,0.85)', fontSize: 13, marginTop: 2 },
  sectionHeadRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.navy, marginBottom: 10 },
  linkText: { fontSize: 14, fontWeight: '700', color: COLORS.coral, marginBottom: 8 },
  goalCard: { marginBottom: 12 },
  goalTop: { flexDirection: 'row', alignItems: 'center' },
  goalIcon: { width: 42, height: 42, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  goalTitle: { fontSize: 15.5, fontWeight: '700', color: COLORS.navy },
  goalMeta: { fontSize: 12, color: COLORS.textMuted, marginTop: 1 },
  goalNumbers: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 12 },
  goalCurrent: { fontSize: 18, fontWeight: '800', color: COLORS.navy },
  goalTarget: { fontSize: 12.5, color: COLORS.textSecondary, fontWeight: '600' },
  contribBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 38,
    borderRadius: RADIUS.md,
    marginTop: 12,
  },
  contribText: { fontSize: 13, fontWeight: '700' },
  remCard: { marginBottom: 9, paddingVertical: 12 },
  remRow: { flexDirection: 'row', alignItems: 'center' },
  remTitle: { fontSize: 14.5, fontWeight: '700', color: COLORS.navy },
  remDone: { textDecorationLine: 'line-through', color: COLORS.textMuted },
  remMeta: { fontSize: 12, color: COLORS.textMuted },
  remAmount: { fontSize: 13.5, fontWeight: '800', color: COLORS.navy },
  backdrop: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.navy, marginBottom: 8 },
  mLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, marginTop: 10, marginBottom: 5 },
  mInput: {
    height: 46,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.cardMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    fontSize: 15,
    color: COLORS.text,
  },
});
