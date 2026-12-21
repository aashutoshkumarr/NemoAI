import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS } from '../theme';
import { formatCompactCurrency } from '../utils/currency';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Displays actual last-7-days spending bars derived strictly from recorded transactions.
 */
export default function WeeklySpendingChart({ transactions = [], currency = 'INR' }) {
  const { bars, maxVal, totalWeek, peakDay } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const list = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().split('T')[0];
      const amount = transactions
        .filter((t) => t.type === 'expense' && t.date === iso)
        .reduce((s, t) => s + (Number(t.amount) || 0), 0);
      list.push({
        iso,
        label: i === 0 ? 'Today' : DAY_LABELS[d.getDay()],
        short: DAY_LABELS[d.getDay()].slice(0, 1),
        amount: Math.round(amount),
        isToday: i === 0,
      });
    }

    const max = Math.max(...list.map((b) => b.amount), 1);
    const total = list.reduce((s, b) => s + b.amount, 0);
    const peak = list.reduce((best, cur) => (cur.amount > best.amount ? cur : best), list[0]);

    return { bars: list, maxVal: max, totalWeek: total, peakDay: peak };
  }, [transactions]);

  return (
    <View>
      <View style={styles.metaRow}>
        <Text style={styles.weekTotal}>
          {formatCompactCurrency(totalWeek, currency)} <Text style={styles.weekSub}>spent in 7 days</Text>
        </Text>
        {peakDay && peakDay.amount > 0 ? (
          <View style={styles.peakPill}>
            <Text style={styles.peakText}>Peak: {peakDay.label}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.barsRow}>
        {bars.map((b) => {
          const pct = b.amount > 0 ? Math.max(10, Math.round((b.amount / maxVal) * 100)) : 4;
          const isPeak = peakDay && b.iso === peakDay.iso && b.amount > 0;
          return (
            <View key={b.iso} style={styles.col}>
              <Text style={styles.valLabel}>
                {b.amount > 0 ? formatCompactCurrency(b.amount, currency).replace(/[₹$]/, '') : ''}
              </Text>
              <View style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    {
                      height: `${pct}%`,
                      backgroundColor: b.isToday
                        ? COLORS.teal
                        : isPeak
                        ? COLORS.coral
                        : b.amount > 0
                        ? COLORS.navyMuted
                        : '#E6E1D5',
                    },
                  ]}
                />
              </View>
              <Text style={[styles.dayLabel, b.isToday && styles.dayToday]}>
                {b.isToday ? 'Now' : b.short}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  weekTotal: { fontSize: 16, fontWeight: '800', color: COLORS.navy },
  weekSub: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted },
  peakPill: {
    backgroundColor: COLORS.coralSoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  peakText: { fontSize: 11, fontWeight: '700', color: COLORS.coralDark },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 112,
    paddingTop: 4,
  },
  col: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
  },
  valLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginBottom: 4,
    height: 13,
  },
  track: {
    width: 18,
    height: 70,
    borderRadius: RADIUS.pill,
    backgroundColor: '#F1ECE2',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  fill: {
    width: '100%',
    borderRadius: RADIUS.pill,
  },
  dayLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginTop: 6,
  },
  dayToday: {
    color: COLORS.tealDark,
    fontWeight: '800',
  },
});
