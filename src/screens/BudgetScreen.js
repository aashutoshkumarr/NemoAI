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
import ConfettiBurst from '../components/ConfettiBurst';
import { useApp } from '../context/AppContext';
import { evaluateAffordability } from '../services/financeService';
import { notifySuccess, notifyWarning, tapLight } from '../services/hapticService';
import { EXPENSE_CATEGORIES, formatCurrency, getCategoryMeta, getCurrencySymbol, todayISO } from '../utils/currency';
import { COLORS, GRADIENTS, RADIUS } from '../theme';

export default function BudgetScreen({ navigation }) {
  const { profile, goals, summary, upsertBudget, addGoal, addTransaction, contributeToGoal } = useApp();
  const c = profile.currency || 'INR';
  const sym = getCurrencySymbol(c);

  const [modalVisible, setModalVisible] = useState(false);
  const [selectedCat, setSelectedCat] = useState('Food');
  const [limitInput, setLimitInput] = useState('');

  // Smart Savings Coach calculator state
  const [coachTarget, setCoachTarget] = useState(c === 'INR' ? '20000' : '500');
  const [coachMonths, setCoachMonths] = useState('4');

  // "Can I Afford This?" Impulse-Buy Guard state
  const [buyItem, setBuyItem] = useState('');
  const [buyPrice, setBuyPrice] = useState(c === 'INR' ? '4500' : '60');
  const [confettiKey, setConfettiKey] = useState(0);

  // Interactive "What-If" Savings Simulator state
  const cutOptions = c === 'INR' ? [500, 1500, 3000, 5000] : [10, 25, 50, 100];
  const [monthlyCut, setMonthlyCut] = useState(cutOptions[1]);
  const safeMonthlyCut = cutOptions.includes(monthlyCut) ? monthlyCut : cutOptions[1];
  const annualBoost = safeMonthlyCut * 12;
  const newSavingsRate = summary.monthlyIncome > 0
    ? Math.min(95, Math.round(((summary.monthlyIncome - Math.max(0, summary.recordedExpenses - safeMonthlyCut)) / summary.monthlyIncome) * 100))
    : summary.savingsRate;
  const primaryGoal = goals[0];
  const remainingForGoal = primaryGoal ? Math.max(0, primaryGoal.target - primaryGoal.current) : 0;
  const baseMonthlySave = Math.max(1, Math.round(summary.targetSavings || summary.monthlyIncome * 0.2 || 5000));
  const monthsBase = primaryGoal ? Math.ceil(remainingForGoal / baseMonthlySave) : 0;
  const monthsBoosted = primaryGoal ? Math.ceil(remainingForGoal / (baseMonthlySave + safeMonthlyCut)) : 0;
  const monthsEarlier = Math.max(0, monthsBase - monthsBoosted);

  const afford = evaluateAffordability(buyPrice, summary, primaryGoal);
  const affordMeta =
    afford.verdict === 'yes'
      ? { bg: COLORS.incomeSoft, color: COLORS.income, icon: 'checkmark-circle', border: '#B4E4D1' }
      : afford.verdict === 'caution'
      ? { bg: COLORS.warningSoft, color: '#B57B14', icon: 'alert-circle', border: '#EED49B' }
      : afford.verdict === 'wait'
      ? { bg: COLORS.coralSoft, color: COLORS.coralDark, icon: 'hand-left', border: '#F2CBC0' }
      : { bg: COLORS.cardMuted, color: COLORS.textMuted, icon: 'help-circle', border: COLORS.border };

  const handleSkipAndSave = () => {
    if (!(afford.amount > 0)) return;
    if (primaryGoal) {
      contributeToGoal(primaryGoal.id, afford.amount);
      notifySuccess();
      setConfettiKey((k) => k + 1);
      Alert.alert(
        'Smart move!',
        `Added ${formatCurrency(afford.amount, c)} straight toward "${primaryGoal.title}" instead of spending it.`
      );
      setBuyItem('');
    } else {
      addGoal({ title: buyItem.trim() || 'Savings Cushion', target: afford.amount, current: afford.amount });
      notifySuccess();
      setConfettiKey((k) => k + 1);
    }
  };

  const handleBuyAndLog = () => {
    if (!(afford.amount > 0)) return;
    addTransaction({
      title: buyItem.trim() || 'Planned Purchase',
      amount: afford.amount,
      type: 'expense',
      category: 'Shopping',
      date: todayISO(),
      source: 'afford-check',
      notes: `Checked via Can I Afford This (${afford.label})`,
    });
    notifyWarning();
    Alert.alert('Expense logged', `Added "${buyItem.trim() || 'Planned Purchase'}" (${formatCurrency(afford.amount, c)}) to Activity.`);
    setBuyItem('');
  };

  const totalSpentInBudgets = summary.budgetStatuses.reduce((s, b) => s + b.spent, 0);
  const totalLimit = summary.budgetStatuses.reduce((s, b) => s + b.limit, 0);
  const overallPct = totalLimit > 0 ? Math.round((totalSpentInBudgets / totalLimit) * 100) : 0;

  const targetNum = Math.max(0, Number(coachTarget) || 0);
  const monthsNum = Math.max(1, Number(coachMonths) || 1);
  const monthlyPlan = Math.round(targetNum / monthsNum);
  const coachFeasible = monthlyPlan <= summary.safeToSpend + summary.targetSavings;

  const openEdit = (category, currentLimit) => {
    setSelectedCat(category);
    setLimitInput(currentLimit ? String(currentLimit) : '');
    setModalVisible(true);
  };

  const handleSave = () => {
    const val = Number(limitInput);
    if (!(val > 0)) {
      Alert.alert('Enter a valid amount', 'Monthly budget limit must be greater than 0.');
      return;
    }
    upsertBudget(selectedCat, val);
    notifySuccess();
    setModalVisible(false);
  };

  const handleCreateCoachGoal = () => {
    if (!(targetNum > 0)) return;
    addGoal({
      title: `Save ${formatCurrency(targetNum, c)}`,
      target: targetNum,
      current: 0,
      deadline: `${monthsNum} months`,
      icon: 'sparkles',
      color: COLORS.teal,
    });
    notifySuccess();
    Alert.alert('Plan created!', `Added savings plan: ${formatCurrency(monthlyPlan, c)}/month for ${monthsNum} months.`, [
      { text: 'Open Goals', onPress: () => navigation.navigate('Goals') },
      { text: 'OK' },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Plans & Budgets</Text>
            <Text style={styles.subtitle}>Monthly caps, savings coach & milestones</Text>
          </View>
          <TouchableOpacity style={styles.addBtn} onPress={() => openEdit('Health', 2000)}>
            <Ionicons name="add" size={22} color={COLORS.white} />
          </TouchableOpacity>
        </View>

        <LinearGradient colors={GRADIENTS.navy} style={styles.hero}>
          <View style={styles.heroTop}>
            <View>
              <Text style={styles.heroLabel}>Total Budget Used</Text>
              <Text style={styles.heroValue}>
                {formatCurrency(totalSpentInBudgets, c)}{' '}
                <Text style={styles.heroSub}>/ {formatCurrency(totalLimit, c)}</Text>
              </Text>
            </View>
            <View style={[styles.pctPill, overallPct >= 90 && { backgroundColor: 'rgba(224,122,95,0.35)' }]}>
              <Text style={styles.pctText}>{overallPct}%</Text>
            </View>
          </View>
          <ProgressBar
            progress={overallPct}
            color={overallPct >= 100 ? COLORS.coral : overallPct >= 80 ? COLORS.gold : COLORS.mint}
            height={10}
            trackColor="rgba(255,255,255,0.18)"
            style={{ marginTop: 14 }}
          />
          <Text style={styles.heroHint}>
            {totalLimit - totalSpentInBudgets >= 0
              ? `${formatCurrency(totalLimit - totalSpentInBudgets, c)} remaining across all categories.`
              : `Over budget by ${formatCurrency(totalSpentInBudgets - totalLimit, c)} this month.`}
          </Text>
        </LinearGradient>

        {/* Interactive "Can I Afford This?" Impulse-Buy Guard */}
        <FinancialCard style={styles.affordCard}>
          <View style={styles.coachHead}>
            <View style={[styles.coachIcon, { backgroundColor: COLORS.infoSoft }]}>
              <Ionicons name="bag-check" size={18} color={COLORS.info} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.coachKicker, { color: COLORS.info }]}>CAN I AFFORD THIS?</Text>
              <Text style={styles.coachTitle}>Test a purchase before you spend</Text>
            </View>
          </View>

          <View style={styles.coachInputs}>
            <View style={{ flex: 1.4 }}>
              <Text style={styles.cLabel}>Item</Text>
              <TextInput
                style={styles.cInput}
                value={buyItem}
                onChangeText={setBuyItem}
                placeholder="e.g. Headphones"
                placeholderTextColor={COLORS.textMuted}
              />
            </View>
            <View style={{ width: 10 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cLabel}>Price ({sym})</Text>
              <TextInput
                style={styles.cInput}
                value={buyPrice}
                onChangeText={setBuyPrice}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={COLORS.textMuted}
              />
            </View>
          </View>

          {afford.amount > 0 ? (
            <>
              <View style={[styles.verdictBox, { backgroundColor: affordMeta.bg, borderColor: affordMeta.border }]}>
                <View style={styles.verdictHead}>
                  <Ionicons name={affordMeta.icon} size={18} color={affordMeta.color} />
                  <Text style={[styles.verdictTitle, { color: affordMeta.color }]}>{afford.label}</Text>
                  <Text style={styles.verdictShare}>
                    {afford.shareOfSafe > 100 ? '>100%' : `${afford.shareOfSafe}%`} of safe spend
                  </Text>
                </View>
                <Text style={styles.verdictDetail}>
                  Safe-to-spend: {formatCurrency(afford.safeBefore, c)} → {formatCurrency(afford.safeAfter, c)} ({formatCurrency(afford.dailyAfter, c)}/day)
                </Text>
                {afford.goalTitle && afford.goalDelayDays > 0 ? (
                  <Text style={styles.verdictGoal}>
                    Delays "{afford.goalTitle}" by ~{afford.goalDelayDays} {afford.goalDelayDays === 1 ? 'day' : 'days'} if bought.
                  </Text>
                ) : null}
              </View>

              <View style={styles.affordBtns}>
                <TouchableOpacity style={styles.skipSaveBtn} onPress={handleSkipAndSave} activeOpacity={0.85}>
                  <Ionicons name="sparkles" size={14} color={COLORS.white} />
                  <Text style={styles.skipSaveText}>Skip & Save</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.buyLogBtn} onPress={handleBuyAndLog} activeOpacity={0.85}>
                  <Text style={styles.buyLogText}>Buy & Log</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : null}
        </FinancialCard>

        {/* Smart Savings Coach */}
        <FinancialCard style={styles.coachCard}>
          <View style={styles.coachHead}>
            <View style={styles.coachIcon}>
              <Ionicons name="sparkles" size={18} color={COLORS.tealDark} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.coachKicker}>SMART SAVINGS COACH</Text>
              <Text style={styles.coachTitle}>Plan any savings target</Text>
            </View>
          </View>

          <View style={styles.coachInputs}>
            <View style={{ flex: 1.5 }}>
              <Text style={styles.cLabel}>Target ({sym})</Text>
              <TextInput
                style={styles.cInput}
                value={coachTarget}
                onChangeText={setCoachTarget}
                keyboardType="numeric"
              />
            </View>
            <View style={{ width: 10 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cLabel}>Months</Text>
              <TextInput
                style={styles.cInput}
                value={coachMonths}
                onChangeText={setCoachMonths}
                keyboardType="numeric"
              />
            </View>
          </View>

          <View style={[styles.coachResult, { backgroundColor: coachFeasible ? COLORS.tealSoft : COLORS.warningSoft }]}>
            <Text style={styles.coachResultBig}>
              {formatCurrency(monthlyPlan, c)} <Text style={{ fontSize: 13, fontWeight: '600' }}>/ month</Text>
            </Text>
            <Text style={styles.coachResultNote}>
              {coachFeasible
                ? `Realistic! Fits within your monthly cash flow (~${formatCurrency(Math.round(monthlyPlan / 30), c)}/day).`
                : `Ambitious — consider extending to ${Math.max(monthsNum + 2, 6)} months for comfort.`}
            </Text>
          </View>

          <PrimaryButton
            title="Turn into Savings Goal"
            variant="teal"
            icon="flag-outline"
            onPress={handleCreateCoachGoal}
            style={{ marginTop: 12, height: 46 }}
          />
        </FinancialCard>

        {/* Interactive What-If Savings Simulator */}
        <FinancialCard style={styles.simCard}>
          <View style={styles.coachHead}>
            <View style={[styles.coachIcon, { backgroundColor: COLORS.coralSoft }]}>
              <Ionicons name="flask" size={18} color={COLORS.coralDark} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.coachKicker, { color: COLORS.coralDark }]}>WHAT-IF SIMULATOR</Text>
              <Text style={styles.coachTitle}>If you trim monthly spending by</Text>
            </View>
          </View>

          <View style={styles.cutRow}>
            {cutOptions.map((amt) => {
              const active = safeMonthlyCut === amt;
              return (
                <TouchableOpacity
                  key={amt}
                  style={[styles.cutChip, active && styles.cutChipActive]}
                  onPress={() => {
                    tapLight();
                    setMonthlyCut(amt);
                  }}
                >
                  <Text style={[styles.cutChipText, active && styles.cutChipTextActive]}>
                    {formatCurrency(amt, c)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.simStats}>
            <View style={styles.simBox}>
              <Text style={styles.simLabel}>EXTRA / YEAR</Text>
              <Text style={[styles.simVal, { color: COLORS.tealDark }]}>+{formatCurrency(annualBoost, c)}</Text>
            </View>
            <View style={styles.simDivider} />
            <View style={styles.simBox}>
              <Text style={styles.simLabel}>SAVINGS RATE</Text>
              <Text style={[styles.simVal, { color: COLORS.navy }]}>{newSavingsRate}%</Text>
            </View>
          </View>

          {primaryGoal && remainingForGoal > 0 ? (
            <View style={styles.simGoalNote}>
              <Ionicons name="rocket-outline" size={15} color={COLORS.tealDark} />
              <Text style={styles.simGoalText}>
                {monthsEarlier > 0
                  ? `${primaryGoal.title} finishes ~${monthsEarlier} ${monthsEarlier === 1 ? 'month' : 'months'} earlier!`
                  : `${primaryGoal.title} moves ahead even faster every month!`}
              </Text>
            </View>
          ) : null}
        </FinancialCard>

        {/* Link to Goals & Reminders */}
        <TouchableOpacity style={styles.goalsLink} onPress={() => navigation.navigate('Goals')}>
          <View style={styles.goalsLinkIcon}>
            <Ionicons name="trophy" size={18} color={COLORS.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.goalsLinkTitle}>Active Goals & Bill Reminders</Text>
            <Text style={styles.goalsLinkSub}>Track progress, add money & check due dates</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>Category Budgets</Text>
        {summary.budgetStatuses.map((b) => {
          const meta = getCategoryMeta(b.category);
          const barColor = b.status === 'over' ? COLORS.expense : b.status === 'warning' ? COLORS.gold : COLORS.teal;
          return (
            <TouchableOpacity key={b.category} activeOpacity={0.8} onPress={() => openEdit(b.category, b.limit)}>
              <FinancialCard style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={[styles.catIcon, { backgroundColor: meta.bg }]}>
                    <Ionicons name={meta.icon} size={20} color={meta.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.catName}>{b.category}</Text>
                    <Text style={styles.catMeta}>
                      {formatCurrency(b.spent, c)} spent of {formatCurrency(b.limit, c)}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.pctNum, { color: barColor }]}>{b.percent}%</Text>
                    <Text style={styles.editHint}>Edit</Text>
                  </View>
                </View>
                <ProgressBar progress={b.percent} color={barColor} height={8} style={{ marginTop: 12 }} />
                {b.status === 'over' ? (
                  <Text style={styles.alertText}>Over limit by {formatCurrency(b.spent - b.limit, c)}</Text>
                ) : b.status === 'warning' ? (
                  <Text style={[styles.alertText, { color: '#B57B14' }]}>
                    Only {formatCurrency(b.remaining, c)} left this month
                  </Text>
                ) : null}
              </FinancialCard>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Modal visible={modalVisible} animationType="fade" transparent onRequestClose={() => setModalVisible(false)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Set Category Budget</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.mLabel}>Category</Text>
            <View style={styles.catChips}>
              {EXPENSE_CATEGORIES.slice(0, 8).map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.catChip, selectedCat === cat.id && styles.catChipActive]}
                  onPress={() => setSelectedCat(cat.id)}
                >
                  <Text style={[styles.catChipText, selectedCat === cat.id && { color: COLORS.white }]}>
                    {cat.id}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.mLabel}>Monthly Limit ({sym})</Text>
            <TextInput
              style={styles.mInput}
              value={limitInput}
              onChangeText={setLimitInput}
              placeholder="e.g. 4000"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="numeric"
            />
            <PrimaryButton title="Save Budget Limit" onPress={handleSave} style={{ marginTop: 18 }} />
          </View>
        </View>
      </Modal>
      <ConfettiBurst triggerKey={confettiKey} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 28 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.navy },
  subtitle: { fontSize: 12.5, color: COLORS.textMuted, marginTop: 1 },
  addBtn: { width: 42, height: 42, borderRadius: RADIUS.md, backgroundColor: COLORS.coral, alignItems: 'center', justifyContent: 'center' },
  hero: { borderRadius: RADIUS.xl, padding: 20, marginBottom: 14 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroLabel: { color: 'rgba(241,247,246,0.82)', fontSize: 12.5, fontWeight: '600' },
  heroValue: { color: COLORS.white, fontSize: 24, fontWeight: '800', marginTop: 4 },
  heroSub: { fontSize: 14, fontWeight: '600', color: 'rgba(241,247,246,0.72)' },
  pctPill: { backgroundColor: 'rgba(209,240,231,0.22)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.pill },
  pctText: { color: COLORS.white, fontSize: 14, fontWeight: '800' },
  heroHint: { color: 'rgba(241,247,246,0.82)', fontSize: 12.5, marginTop: 10 },
  affordCard: { marginBottom: 14 },
  verdictBox: { padding: 12, borderRadius: RADIUS.md, borderWidth: 1, marginTop: 12 },
  verdictHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  verdictTitle: { fontSize: 14.5, fontWeight: '800', flex: 1 },
  verdictShare: { fontSize: 11.5, fontWeight: '700', color: COLORS.textSecondary },
  verdictDetail: { fontSize: 12.5, fontWeight: '600', color: COLORS.navy, marginTop: 5 },
  verdictGoal: { fontSize: 11.5, color: COLORS.textSecondary, marginTop: 3 },
  affordBtns: { flexDirection: 'row', gap: 10, marginTop: 12 },
  skipSaveBtn: {
    flex: 1.4,
    height: 42,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.tealDark,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  skipSaveText: { fontSize: 13, fontWeight: '800', color: COLORS.white },
  buyLogBtn: {
    flex: 1,
    height: 42,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buyLogText: { fontSize: 13, fontWeight: '700', color: COLORS.navy },
  coachCard: { marginBottom: 14 },
  coachHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  coachIcon: { width: 38, height: 38, borderRadius: RADIUS.md, backgroundColor: COLORS.tealSoft, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  coachKicker: { fontSize: 9.5, fontWeight: '800', color: COLORS.tealDark, letterSpacing: 0.8 },
  coachTitle: { fontSize: 15.5, fontWeight: '800', color: COLORS.navy },
  coachInputs: { flexDirection: 'row' },
  cLabel: { fontSize: 11.5, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 5 },
  cInput: { height: 44, borderRadius: RADIUS.md, backgroundColor: COLORS.cardMuted, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 12, fontSize: 15, fontWeight: '700', color: COLORS.navy },
  coachResult: { padding: 12, borderRadius: RADIUS.md, marginTop: 12 },
  coachResultBig: { fontSize: 21, fontWeight: '800', color: COLORS.navy },
  coachResultNote: { fontSize: 12, color: COLORS.textSecondary, marginTop: 3, lineHeight: 17 },
  simCard: { marginBottom: 14 },
  cutRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  cutChip: {
    flex: 1,
    height: 38,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.cardMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cutChipActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  cutChipText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  cutChipTextActive: { color: COLORS.white },
  simStats: {
    flexDirection: 'row',
    backgroundColor: COLORS.tealSoft,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    marginTop: 12,
  },
  simBox: { flex: 1, alignItems: 'center' },
  simDivider: { width: 1, backgroundColor: '#BBE6D9' },
  simLabel: { fontSize: 9.5, fontWeight: '800', color: COLORS.tealDark, letterSpacing: 0.7 },
  simVal: { fontSize: 19, fontWeight: '800', marginTop: 2 },
  simGoalNote: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 10 },
  simGoalText: { flex: 1, fontSize: 12.5, fontWeight: '700', color: COLORS.navy },
  goalsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  goalsLinkIcon: { width: 40, height: 40, borderRadius: RADIUS.md, backgroundColor: COLORS.goldSoft, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  goalsLinkTitle: { fontSize: 14, fontWeight: '700', color: COLORS.navy },
  goalsLinkSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.navy, marginBottom: 10 },
  card: { marginBottom: 11 },
  cardTop: { flexDirection: 'row', alignItems: 'center' },
  catIcon: { width: 42, height: 42, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  catName: { fontSize: 15, fontWeight: '700', color: COLORS.navy },
  catMeta: { fontSize: 12.5, color: COLORS.textSecondary, marginTop: 2 },
  pctNum: { fontSize: 15, fontWeight: '800' },
  editHint: { fontSize: 11, color: COLORS.textMuted, fontWeight: '600' },
  alertText: { fontSize: 12, fontWeight: '700', color: COLORS.expense, marginTop: 8 },
  backdrop: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 20 },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.navy },
  mLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, marginTop: 12, marginBottom: 6 },
  catChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  catChip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: RADIUS.pill, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.cardMuted },
  catChipActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  catChipText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  mInput: { height: 48, borderRadius: RADIUS.md, backgroundColor: COLORS.cardMuted, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 14, fontSize: 15, color: COLORS.text },
});
