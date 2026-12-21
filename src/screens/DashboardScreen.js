import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import FinancialCard from '../components/FinancialCard';
import NemoMascot from '../components/NemoMascot';
import ProgressBar from '../components/ProgressBar';
import TransactionRow from '../components/TransactionRow';
import ShimmerHeroCard from '../components/ShimmerHeroCard';
import AnimatedNumber from '../components/AnimatedNumber';
import WeeklySpendingChart from '../components/WeeklySpendingChart';
import HealthScoreRing from '../components/HealthScoreRing';
import PrimaryButton from '../components/PrimaryButton';
import { useApp } from '../context/AppContext';
import { tapLight } from '../services/hapticService';
import { buildDailyMoneyPulse, buildTopInsight } from '../services/financeService';
import { formatCompactCurrency, formatCurrency, getCategoryMeta } from '../utils/currency';
import { COLORS, RADIUS, SHADOWS } from '../theme';

export default function DashboardScreen({ navigation }) {
  const { profile, transactions, goals, reminders, summary, budgetAlertsEnabled } = useApp();
  const [healthOpen, setHealthOpen] = useState(false);
  const c = profile.currency || 'INR';
  const fmt = (val) => formatCurrency(val, c);
  const insight = buildTopInsight(summary, fmt);
  const pulse = buildDailyMoneyPulse(summary, fmt);

  const recentTx = transactions.slice(0, 5);
  const topCats = summary.topCategories.slice(0, 4);
  const maxCat = topCats[0]?.amount || 1;
  const totalBudgetLimit = summary.budgetStatuses.reduce((s, b) => s + b.limit, 0);
  const totalBudgetSpent = summary.budgetStatuses.reduce((s, b) => s + b.spent, 0);
  const budgetPct = totalBudgetLimit > 0 ? Math.min(100, Math.round((totalBudgetSpent / totalBudgetLimit) * 100)) : 0;
  const recurringSubs = transactions.filter(
    (t) => t.type === 'expense' && (t.category === 'Subscriptions' || /netflix|spotify|prime|youtube|icloud/i.test(t.title || ''))
  );
  const subsMonthlyTotal = recurringSubs.reduce((s, t) => s + Number(t.amount || 0), 0);
  const nextReminder = (reminders || []).find((r) => !r.completed);

  const toneStyle =
    insight.tone === 'warning'
      ? { bg: COLORS.warningSoft, border: '#EED49B', icon: 'alert-circle', color: '#B57B14' }
      : insight.tone === 'good'
      ? { bg: COLORS.tealSoft, border: '#AEE1D5', icon: 'sparkles', color: COLORS.tealDark }
      : { bg: COLORS.infoSoft, border: '#BDD7E7', icon: 'bulb', color: COLORS.info };

  const pulseTone =
    pulse?.tone === 'good'
      ? { bg: COLORS.incomeSoft, color: COLORS.income, border: '#B4E4D1' }
      : pulse?.tone === 'warning'
      ? { bg: COLORS.coralSoft, color: COLORS.coralDark, border: '#F2CBC0' }
      : { bg: COLORS.infoSoft, color: COLORS.info, border: '#BDD7E7' };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header with Nemo Mood Personality */}
        <View style={styles.topRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>Hi, {profile.name || 'Friend'}</Text>
            <Text style={styles.subGreeting}>
              {profile.occupation ? `${profile.occupation} • ` : ''}Your money, understood.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.moodChip}
            onPress={() => navigation.navigate('Chat')}
            activeOpacity={0.82}
          >
            <NemoMascot size={38} float={false} mood={summary.nemoMood} />
            <View style={{ marginLeft: 8 }}>
              <Text style={styles.scoreLabel}>HEALTH</Text>
              <Text style={styles.scoreValue}>{summary.healthScore}/100</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Hero Deep Teal Shimmer Card */}
        <ShimmerHeroCard style={{ marginBottom: 14 }}>
          <View style={styles.heroTopRow}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <View style={styles.labelBadgeRow}>
                <Text style={styles.heroLabel}>Available Balance</Text>
                <View style={styles.calcBadge}>
                  <Text style={styles.calcBadgeText}>CALCULATED</Text>
                </View>
              </View>
              <AnimatedNumber value={summary.netBalance} format={fmt} style={styles.heroBalance} />
              <Text style={styles.tapRingHint}>{c} • Tap ring for score breakdown</Text>
            </View>
            <HealthScoreRing
              score={summary.healthScore}
              size={64}
              strokeWidth={6}
              onPress={() => {
                tapLight();
                setHealthOpen(true);
              }}
            />
          </View>

          <View style={styles.safeBox}>
            <View style={{ flex: 1 }}>
              <Text style={styles.safeLabel}>SAFE TO SPEND • EST. ({summary.daysRemaining}d left)</Text>
              <AnimatedNumber value={summary.safeToSpend} format={fmt} style={styles.safeValue} />
            </View>
            <View style={styles.dailyPill}>
              <Ionicons name="shield-checkmark" size={14} color={COLORS.mint} />
              <Text style={styles.dailyText}>{fmt(summary.safeDailySpend)}/day</Text>
            </View>
          </View>

          <View style={styles.heroStats}>
            <View style={styles.statBox}>
              <View style={[styles.statDot, { backgroundColor: '#6CE0BA' }]} />
              <View>
                <Text style={styles.statLabel}>Income (Actual)</Text>
                <Text style={styles.statValue}>{formatCompactCurrency(summary.monthlyIncome, c)}</Text>
              </View>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <View style={[styles.statDot, { backgroundColor: COLORS.coral }]} />
              <View>
                <Text style={styles.statLabel}>Spent (Actual)</Text>
                <Text style={styles.statValue}>{formatCompactCurrency(summary.recordedExpenses, c)}</Text>
              </View>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <View style={[styles.statDot, { backgroundColor: COLORS.mint }]} />
              <View>
                <Text style={styles.statLabel}>Savings (Est.)</Text>
                <Text style={styles.statValue}>{summary.savingsRate}%</Text>
              </View>
            </View>
          </View>
        </ShimmerHeroCard>

        {/* Daily Money Pulse (real data comparison only) */}
        {pulse ? (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Chat', { prefill: 'Show my spending breakdown this week' })}
            style={[styles.pulseCard, { backgroundColor: pulseTone.bg, borderColor: pulseTone.border }]}
          >
            <View style={[styles.pulseIcon, { backgroundColor: COLORS.white }]}>
              <Ionicons name={pulse.icon} size={19} color={pulseTone.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.pulseKicker, { color: pulseTone.color }]}>{pulse.kicker}</Text>
              <Text style={styles.pulseTitle}>{pulse.title}</Text>
              <Text style={styles.pulseBody}>{pulse.body}</Text>
            </View>
          </TouchableOpacity>
        ) : null}

        {/* Quick Actions */}
        <View style={styles.actionsRow}>
          <QuickAction icon="add-circle" label="Add Entry" color={COLORS.coral} bg={COLORS.coralSoft} onPress={() => navigation.navigate('Transactions', { openAdd: true })} />
          <QuickAction icon="document-text" label="PDF Sync" color={COLORS.info} bg={COLORS.infoSoft} onPress={() => navigation.navigate('Statement')} />
          <QuickAction icon="mic" label="Talk to Nemo" color={COLORS.tealDark} bg={COLORS.tealSoft} onPress={() => navigation.navigate('Chat')} />
          <QuickAction icon="trophy" label="Goals" color={COLORS.gold} bg={COLORS.goldSoft} onPress={() => navigation.navigate('Goals')} />
        </View>

        {/* Contextual AI Insight */}
        {budgetAlertsEnabled ? (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Chat')}
            style={[styles.insightCard, { backgroundColor: toneStyle.bg, borderColor: toneStyle.border }]}
          >
            <View style={[styles.insightIcon, { backgroundColor: COLORS.white }]}>
              <Ionicons name={toneStyle.icon} size={19} color={toneStyle.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.insightKicker, { color: toneStyle.color }]}>NEMO COACHING INSIGHT</Text>
              <Text style={styles.insightTitle}>{insight.title}</Text>
              <Text style={styles.insightBody}>{insight.body}</Text>
            </View>
          </TouchableOpacity>
        ) : null}

        {/* Cash Flow & Net Worth Ratio Card (pure deterministic math) */}
        <FinancialCard style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Monthly Cash Flow</Text>
            <Text style={styles.flowMeta}>
              {summary.monthlyIncome > 0
                ? `${Math.min(100, Math.round((summary.recordedExpenses / summary.monthlyIncome) * 100))}% spent`
                : '0% spent'}
            </Text>
          </View>
          <View style={styles.ratioTrack}>
            <View
              style={[
                styles.ratioExp,
                {
                  flex: Math.max(0.06, summary.recordedExpenses),
                },
              ]}
            />
            <View
              style={[
                styles.ratioSave,
                {
                  flex: Math.max(0.06, Math.max(0, summary.netBalance)),
                },
              ]}
            />
          </View>
          <View style={styles.snapshotRow}>
            <View style={styles.snapBox}>
              <Text style={styles.snapLabel}>SAVINGS</Text>
              <Text style={[styles.snapVal, { color: COLORS.income }]}>
                {formatCompactCurrency(summary.currentSavings, c)}
              </Text>
            </View>
            <View style={styles.snapDivider} />
            <View style={styles.snapBox}>
              <Text style={styles.snapLabel}>DEBT</Text>
              <Text style={[styles.snapVal, { color: summary.totalDebt > 0 ? COLORS.coralDark : COLORS.textSecondary }]}>
                {formatCompactCurrency(summary.totalDebt, c)}
              </Text>
            </View>
            <View style={styles.snapDivider} />
            <View style={styles.snapBox}>
              <Text style={styles.snapLabel}>NET WORTH</Text>
              <Text style={[styles.snapVal, { color: COLORS.navy }]}>
                {formatCompactCurrency(summary.currentSavings - summary.totalDebt, c)}
              </Text>
            </View>
          </View>
        </FinancialCard>

        {/* 7-Day Real Spending Trend */}
        <FinancialCard style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>7-Day Spending Trend</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Transactions')}>
              <Text style={styles.linkText}>Activity →</Text>
            </TouchableOpacity>
          </View>
          <WeeklySpendingChart transactions={transactions} currency={c} />
        </FinancialCard>

        {/* Top Spending */}
        <FinancialCard style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Spending Breakdown</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Budgets')}>
              <Text style={styles.linkText}>Plans →</Text>
            </TouchableOpacity>
          </View>
          {topCats.length === 0 ? (
            <Text style={styles.emptySmall}>Record an expense or upload a PDF statement to see breakdowns.</Text>
          ) : (
            topCats.map((item) => {
              const meta = getCategoryMeta(item.category);
              const pct = Math.round((item.amount / maxCat) * 100);
              return (
                <View key={item.category} style={styles.catRow}>
                  <View style={styles.catTop}>
                    <View style={styles.catLabelRow}>
                      <Ionicons name={meta.icon} size={15} color={meta.color} />
                      <Text style={styles.catName}>{item.category}</Text>
                    </View>
                    <Text style={styles.catAmount}>
                      {fmt(item.amount)} <Text style={styles.catShare}>({item.share}%)</Text>
                    </Text>
                  </View>
                  <ProgressBar progress={pct} color={meta.color} height={7} style={{ marginTop: 6 }} />
                </View>
              );
            })
          )}
        </FinancialCard>

        {/* Savings Snapshot */}
        <FinancialCard style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Savings Goals</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Goals')}>
              <Text style={styles.linkText}>Manage →</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.savingsRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.savingsBig}>{fmt(summary.totalGoalCurrent)}</Text>
              <Text style={styles.savingsSub}>
                saved of {fmt(summary.totalGoalTarget)} across {goals.length} goals
              </Text>
            </View>
            <View style={styles.pctBadge}>
              <Text style={styles.pctBadgeText}>{summary.goalsProgress}%</Text>
            </View>
          </View>
          <ProgressBar progress={summary.goalsProgress} color={COLORS.teal} height={9} style={{ marginTop: 12 }} />
        </FinancialCard>

        {/* Monthly Budget Snapshot */}
        <FinancialCard style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.labelBadgeRow}>
              <Text style={styles.sectionTitle}>Monthly Budget</Text>
              <View style={styles.estMiniBadge}>
                <Text style={styles.estMiniText}>{budgetPct}%</Text>
              </View>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('Budgets')}>
              <Text style={styles.linkText}>Adjust →</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.budgetSub}>
            {fmt(totalBudgetSpent)} spent of {fmt(totalBudgetLimit)} • {fmt(Math.max(0, totalBudgetLimit - totalBudgetSpent))} remaining
          </Text>
          <ProgressBar
            progress={budgetPct}
            color={budgetPct >= 100 ? COLORS.expense : budgetPct >= 80 ? COLORS.gold : COLORS.navy}
            height={9}
            style={{ marginTop: 10 }}
          />
        </FinancialCard>

        {/* Subscriptions & Upcoming Bill Reminder */}
        <View style={styles.dualRow}>
          <TouchableOpacity
            style={styles.dualCard}
            activeOpacity={0.82}
            onPress={() => navigation.navigate('Chat', { prefill: 'How much am I spending on subscriptions?' })}
          >
            <Ionicons name="repeat" size={18} color={COLORS.info} />
            <Text style={styles.dualKicker}>SUBSCRIPTIONS</Text>
            <Text style={styles.dualVal}>{fmt(subsMonthlyTotal)}/mo</Text>
            <Text style={styles.dualSub}>{recurringSubs.length} recurring</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.dualCard}
            activeOpacity={0.82}
            onPress={() => navigation.navigate('Goals')}
          >
            <Ionicons name="notifications-outline" size={18} color={COLORS.coralDark} />
            <Text style={styles.dualKicker}>NEXT REMINDER</Text>
            <Text style={styles.dualVal} numberOfLines={1}>{nextReminder ? nextReminder.title : 'All caught up'}</Text>
            <Text style={styles.dualSub}>
              {nextReminder ? `${nextReminder.dueDate} • ${fmt(nextReminder.amount)}` : 'Tap to add bill'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Recent Activity */}
        <FinancialCard style={[styles.sectionCard, { marginBottom: 88 }]}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Transactions')}>
              <Text style={styles.linkText}>See all →</Text>
            </TouchableOpacity>
          </View>
          {recentTx.length === 0 ? (
            <Text style={styles.emptySmall}>No transactions yet.</Text>
          ) : (
            recentTx.map((tx, idx) => (
              <View key={tx.id}>
                <TransactionRow item={tx} currency={c} onPress={() => navigation.navigate('Transactions')} />
                {idx < recentTx.length - 1 ? <View style={styles.rowDivider} /> : null}
              </View>
            ))
          )}
        </FinancialCard>
      </ScrollView>

      {/* Talk to Nemo Anywhere — floating voice pill */}
      <TouchableOpacity
        style={styles.talkFab}
        activeOpacity={0.9}
        onPress={() => navigation.navigate('Chat')}
      >
        <Ionicons name="mic" size={18} color={COLORS.white} />
        <Text style={styles.talkFabText}>Talk to Nemo</Text>
      </TouchableOpacity>

      {/* Explainable Financial Health Breakdown Modal */}
      <Modal visible={healthOpen} transparent animationType="slide" onRequestClose={() => setHealthOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHead}>
              <View>
                <Text style={styles.modalKicker}>EXPLAINABLE SCORE</Text>
                <Text style={styles.modalTitle}>Financial Health: {summary.healthScore}/100</Text>
              </View>
              <TouchableOpacity onPress={() => setHealthOpen(false)}>
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.runwayBanner}>
              <Ionicons name="shield-checkmark" size={20} color={COLORS.tealDark} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.runwayTitle}>
                  Emergency Runway: {summary.runwayMonths} months
                </Text>
                <Text style={styles.runwaySub}>
                  Based on {fmt(summary.currentSavings)} savings vs. fixed monthly needs.
                </Text>
              </View>
            </View>

            {(summary.healthBreakdown || []).map((item) => {
              const badgeColor =
                item.status === 'good' ? COLORS.income : item.status === 'warning' ? COLORS.gold : COLORS.expense;
              const badgeBg =
                item.status === 'good' ? COLORS.incomeSoft : item.status === 'warning' ? COLORS.warningSoft : COLORS.expenseSoft;
              return (
                <View key={item.key} style={styles.pillarRow}>
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={styles.pillarLabel}>{item.label}</Text>
                    <Text style={styles.pillarTip}>{item.tip}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.pillarVal}>{item.value}</Text>
                    <View style={[styles.ptBadge, { backgroundColor: badgeBg }]}>
                      <Text style={[styles.ptText, { color: badgeColor }]}>
                        {item.points >= 0 ? `+${item.points}` : item.points} pts
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}

            <PrimaryButton
              title="Ask Nemo How to Improve →"
              variant="teal"
              icon="sparkles"
              onPress={() => {
                setHealthOpen(false);
                navigation.navigate('Chat', {
                  prefill: 'How can I reduce my monthly expenses?',
                });
              }}
              style={{ marginTop: 16 }}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function QuickAction({ icon, label, color, bg, onPress }) {
  return (
    <TouchableOpacity style={styles.qaItem} onPress={onPress} activeOpacity={0.78}>
      <View style={[styles.qaCircle, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={styles.qaLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 16 },
  topRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  greeting: { fontSize: 24, fontWeight: '800', color: COLORS.navy },
  subGreeting: { fontSize: 12.5, color: COLORS.textSecondary, marginTop: 2 },
  moodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  scoreLabel: { fontSize: 9, fontWeight: '700', color: COLORS.textMuted, letterSpacing: 0.6 },
  scoreValue: { fontSize: 13, fontWeight: '800', color: COLORS.tealDark },
  heroTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heroLabel: { color: 'rgba(241,247,246,0.8)', fontSize: 13, fontWeight: '600' },
  labelBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  calcBadge: { backgroundColor: 'rgba(209,240,231,0.18)', paddingHorizontal: 7, paddingVertical: 2, borderRadius: RADIUS.pill },
  calcBadgeText: { fontSize: 8.5, fontWeight: '800', color: COLORS.mint, letterSpacing: 0.6 },
  heroBalance: { color: COLORS.white, fontSize: 34, fontWeight: '800', marginTop: 4, letterSpacing: -0.5 },
  tapRingHint: { color: 'rgba(209,240,231,0.72)', fontSize: 10.5, fontWeight: '600', marginTop: 2 },
  currencyPill: { backgroundColor: 'rgba(255,255,255,0.16)', paddingHorizontal: 11, paddingVertical: 4, borderRadius: RADIUS.pill },
  currencyPillText: { color: COLORS.white, fontSize: 11, fontWeight: '800' },
  safeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: RADIUS.md,
    padding: 12,
    marginTop: 16,
    borderWidth: 1,
    borderColor: 'rgba(209,240,231,0.2)',
  },
  safeLabel: { fontSize: 10, fontWeight: '700', color: 'rgba(209,240,231,0.85)', letterSpacing: 0.7 },
  safeValue: { fontSize: 20, fontWeight: '800', color: COLORS.white, marginTop: 2 },
  dailyPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(42, 157, 143, 0.3)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADIUS.pill },
  dailyText: { color: COLORS.mint, fontSize: 12, fontWeight: '700' },
  heroStats: { flexDirection: 'row', alignItems: 'center', marginTop: 18 },
  statBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  statDot: { width: 8, height: 8, borderRadius: 4 },
  statLabel: { color: 'rgba(241,247,246,0.72)', fontSize: 11 },
  statValue: { color: COLORS.white, fontSize: 14, fontWeight: '700', marginTop: 1 },
  statDivider: { width: 1, height: 26, backgroundColor: 'rgba(255,255,255,0.18)', marginHorizontal: 6 },
  pulseCard: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    marginBottom: 14,
    alignItems: 'flex-start',
  },
  pulseIcon: { width: 36, height: 36, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  pulseKicker: { fontSize: 9.5, fontWeight: '800', letterSpacing: 0.8 },
  pulseTitle: { fontSize: 14, fontWeight: '800', color: COLORS.navy, marginTop: 2 },
  pulseBody: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2, lineHeight: 17 },
  actionsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
  qaItem: { alignItems: 'center', width: '23%' },
  qaCircle: {
    width: 54,
    height: 54,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(15,76,92,0.06)',
    ...SHADOWS.sm,
  },
  qaLabel: { fontSize: 11.5, fontWeight: '700', color: COLORS.navy, marginTop: 6, textAlign: 'center' },
  insightCard: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    marginBottom: 14,
    alignItems: 'flex-start',
  },
  insightIcon: { width: 36, height: 36, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  insightKicker: { fontSize: 9.5, fontWeight: '800', letterSpacing: 0.7 },
  insightTitle: { fontSize: 14, fontWeight: '800', color: COLORS.navy, marginTop: 2 },
  insightBody: { fontSize: 12.5, color: COLORS.textSecondary, marginTop: 2, lineHeight: 18 },
  sectionCard: { marginBottom: 14 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.navy },
  linkText: { fontSize: 13, fontWeight: '700', color: COLORS.tealDark },
  emptySmall: { fontSize: 13, color: COLORS.textMuted, paddingVertical: 8 },
  catRow: { marginBottom: 12 },
  catTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  catLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  catName: { fontSize: 13.5, fontWeight: '600', color: COLORS.text },
  catAmount: { fontSize: 13.5, fontWeight: '700', color: COLORS.navy },
  catShare: { fontSize: 12, color: COLORS.textMuted, fontWeight: '500' },
  savingsRow: { flexDirection: 'row', alignItems: 'center' },
  savingsBig: { fontSize: 22, fontWeight: '800', color: COLORS.navy },
  savingsSub: { fontSize: 12.5, color: COLORS.textSecondary, marginTop: 2 },
  pctBadge: { backgroundColor: COLORS.tealSoft, paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.pill },
  pctBadgeText: { fontSize: 14, fontWeight: '800', color: COLORS.tealDark },
  estMiniBadge: { backgroundColor: COLORS.tealSoft, paddingHorizontal: 8, paddingVertical: 2, borderRadius: RADIUS.pill },
  estMiniText: { fontSize: 11, fontWeight: '800', color: COLORS.tealDark },
  budgetSub: { fontSize: 12.5, color: COLORS.textSecondary, fontWeight: '600' },
  dualRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  dualCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  dualKicker: { fontSize: 9.5, fontWeight: '800', color: COLORS.textMuted, letterSpacing: 0.7, marginTop: 7 },
  dualVal: { fontSize: 14.5, fontWeight: '800', color: COLORS.navy, marginTop: 2 },
  dualSub: { fontSize: 11.5, color: COLORS.textSecondary, marginTop: 2 },
  rowDivider: { height: 1, backgroundColor: '#F0ECE2' },
  flowMeta: { fontSize: 12, fontWeight: '700', color: COLORS.coralDark },
  ratioTrack: {
    flexDirection: 'row',
    height: 11,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
    backgroundColor: '#ECE7DC',
    gap: 3,
  },
  ratioExp: { backgroundColor: COLORS.coral, borderRadius: RADIUS.pill },
  ratioSave: { backgroundColor: COLORS.teal, borderRadius: RADIUS.pill },
  snapshotRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14 },
  snapBox: { flex: 1, alignItems: 'center' },
  snapDivider: { width: 1, height: 28, backgroundColor: COLORS.border },
  snapLabel: { fontSize: 9.5, fontWeight: '800', color: COLORS.textMuted, letterSpacing: 0.7 },
  snapVal: { fontSize: 16, fontWeight: '800', marginTop: 2 },
  talkFab: {
    position: 'absolute',
    right: 18,
    bottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.coral,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: RADIUS.pill,
    ...SHADOWS.coral,
  },
  talkFabText: { color: COLORS.white, fontSize: 14, fontWeight: '800' },
  modalBackdrop: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: 20,
    paddingBottom: 28,
  },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  modalKicker: { fontSize: 10, fontWeight: '800', color: COLORS.tealDark, letterSpacing: 0.8 },
  modalTitle: { fontSize: 20, fontWeight: '800', color: COLORS.navy, marginTop: 2 },
  runwayBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.tealSoft,
    borderRadius: RADIUS.md,
    padding: 12,
    borderWidth: 1,
    borderColor: '#AEE1D5',
    marginBottom: 14,
  },
  runwayTitle: { fontSize: 14, fontWeight: '800', color: COLORS.navy },
  runwaySub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  pillarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0ECE2',
  },
  pillarLabel: { fontSize: 14.5, fontWeight: '700', color: COLORS.navy },
  pillarTip: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  pillarVal: { fontSize: 13.5, fontWeight: '800', color: COLORS.navy },
  ptBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: RADIUS.pill, marginTop: 4 },
  ptText: { fontSize: 11, fontWeight: '800' },
});
