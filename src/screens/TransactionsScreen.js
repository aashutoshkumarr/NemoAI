import React, { useEffect, useMemo, useState } from 'react';
import {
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
import FinancialCard from '../components/FinancialCard';
import TransactionRow from '../components/TransactionRow';
import PrimaryButton from '../components/PrimaryButton';
import EmptyState from '../components/EmptyState';
import { useApp } from '../context/AppContext';
import { shareTransactionsCSV } from '../services/exportService';
import { tapLight } from '../services/hapticService';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAY_FREQUENCIES,
  formatCurrency,
  getCurrencySymbol,
  todayISO,
} from '../utils/currency';
import { COLORS, RADIUS, SHADOWS } from '../theme';

export default function TransactionsScreen({ route, navigation }) {
  const { profile, transactions, addTransaction, updateTransaction, deleteTransaction } = useApp();
  const c = profile.currency || 'INR';
  const sym = getCurrencySymbol(c);

  const [filter, setFilter] = useState('all'); // 'all' | 'income' | 'expense'
  const [period, setPeriod] = useState('all'); // 'all' | 'week' | 'month'
  const [search, setSearch] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(null);

  // Modal fields
  const [type, setType] = useState('expense');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [frequency, setFrequency] = useState('Monthly');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (route?.params?.openAdd) {
      openAddModal();
      navigation.setParams({ openAdd: undefined });
    }
  }, [route?.params?.openAdd, navigation]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = Date.now();
    return transactions.filter((t) => {
      if (filter !== 'all' && t.type !== filter) return false;
      if (period !== 'all' && t.date) {
        const dt = new Date(t.date).getTime();
        const ageDays = (now - dt) / 86400000;
        if (period === 'week' && ageDays > 7) return false;
        if (period === 'month' && ageDays > 31) return false;
      }
      if (q && !t.title.toLowerCase().includes(q) && !t.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [transactions, filter, period, search]);

  const totals = useMemo(() => {
    const inc = filtered.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
    const exp = filtered.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
    return { inc, exp };
  }, [filtered]);

  const openAddModal = () => {
    setEditing(null);
    setType('expense');
    setTitle('');
    setAmount('');
    setCategory('Food');
    setFrequency('Monthly');
    setNotes('');
    setModalVisible(true);
  };

  const openEditModal = (tx) => {
    setEditing(tx);
    setType(tx.type);
    setTitle(tx.title);
    setAmount(String(tx.amount));
    setCategory(tx.category);
    setFrequency(tx.frequency || 'Monthly');
    setNotes(tx.notes || '');
    setModalVisible(true);
  };

  const handleSave = () => {
    const num = Number(amount);
    if (!title.trim() || !(num > 0)) {
      Alert.alert('Missing details', 'Please enter a title and an amount greater than 0.');
      return;
    }
    if (editing) {
      updateTransaction(editing.id, {
        title: title.trim(),
        amount: num,
        type,
        category,
        frequency: type === 'income' ? frequency : undefined,
        notes,
      });
    } else {
      addTransaction({
        title: title.trim(),
        amount: num,
        type,
        category,
        frequency: type === 'income' ? frequency : undefined,
        date: todayISO(),
        notes,
      });
    }
    setModalVisible(false);
  };

  const handleDelete = () => {
    if (!editing) return;
    Alert.alert('Delete transaction?', `Remove "${editing.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteTransaction(editing.id);
          setModalVisible(false);
        },
      },
    ]);
  };

  const catOptions = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Transactions</Text>
          <Text style={styles.subtitle}>{transactions.length} recorded entries</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.pdfBtn}
            onPress={() => {
              tapLight();
              shareTransactionsCSV(filtered).catch(() =>
                Alert.alert('Export failed', 'Could not open the share sheet on this device.')
              );
            }}
          >
            <Ionicons name="share-outline" size={18} color={COLORS.navy} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.pdfBtn} onPress={() => navigation.navigate('Statement')}>
            <Ionicons name="document-text-outline" size={18} color={COLORS.navy} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.addBtn} onPress={openAddModal}>
            <Ionicons name="add" size={22} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search + Filters */}
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={COLORS.textMuted} style={{ marginRight: 8 }} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search title or category..."
          placeholderTextColor={COLORS.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.filterRow}>
        {[
          { id: 'all', label: 'All' },
          { id: 'expense', label: 'Expenses' },
          { id: 'income', label: 'Income' },
        ].map((f) => (
          <TouchableOpacity
            key={f.id}
            style={[styles.chip, filter === f.id && styles.chipActive]}
            onPress={() => setFilter(f.id)}
          >
            <Text style={[styles.chipText, filter === f.id && styles.chipTextActive]}>{f.label}</Text>
          </TouchableOpacity>
        ))}
        <View style={{ flex: 1 }} />
        {[
          { id: 'week', label: '7D' },
          { id: 'month', label: '30D' },
          { id: 'all', label: 'All' },
        ].map((p) => (
          <TouchableOpacity
            key={p.id}
            style={[styles.pChip, period === p.id && styles.pChipActive]}
            onPress={() => setPeriod(p.id)}
          >
            <Text style={[styles.pChipText, period === p.id && styles.pChipTextActive]}>{p.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.summaryStrip}>
        <View style={styles.sumItem}>
          <Text style={styles.sumLabel}>INFLOW</Text>
          <Text style={[styles.sumVal, { color: COLORS.income }]}>+{formatCurrency(totals.inc, c)}</Text>
        </View>
        <View style={styles.sumDivider} />
        <View style={styles.sumItem}>
          <Text style={styles.sumLabel}>OUTFLOW</Text>
          <Text style={[styles.sumVal, { color: COLORS.coralDark }]}>-{formatCurrency(totals.exp, c)}</Text>
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item, index }) => (
          <FinancialCard style={[styles.txCard, index === filtered.length - 1 && { marginBottom: 24 }]}>
            <TransactionRow item={item} currency={c} onPress={() => openEditModal(item)} />
          </FinancialCard>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="receipt-outline"
            title="No matching transactions"
            subtitle="Tap + to record an expense/income or import a PDF bank statement."
          />
        }
      />

      {/* Add / Edit Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editing ? 'Edit Transaction' : 'New Transaction'}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled">
              <View style={styles.typeToggle}>
                {['expense', 'income'].map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[
                      styles.typeBtn,
                      type === t && (t === 'income' ? { backgroundColor: COLORS.income } : { backgroundColor: COLORS.coral }),
                    ]}
                    onPress={() => {
                      setType(t);
                      setCategory(t === 'income' ? 'Salary' : 'Food');
                    }}
                  >
                    <Text style={[styles.typeText, type === t && { color: COLORS.white }]}>
                      {t === 'income' ? 'Income (+)' : 'Expense (-)'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.mLabel}>Title</Text>
              <TextInput
                style={styles.mInput}
                placeholder="e.g. Coffee, Salary, Uber ride"
                placeholderTextColor={COLORS.textMuted}
                value={title}
                onChangeText={setTitle}
              />

              <Text style={styles.mLabel}>Amount ({sym})</Text>
              <TextInput
                style={styles.mInput}
                placeholder="0"
                placeholderTextColor={COLORS.textMuted}
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
              />

              <Text style={styles.mLabel}>Category</Text>
              <View style={styles.catGrid}>
                {catOptions.map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    style={[styles.catChip, category === cat.id && { backgroundColor: COLORS.navy, borderColor: COLORS.navy }]}
                    onPress={() => setCategory(cat.id)}
                  >
                    <Ionicons name={cat.icon} size={13} color={category === cat.id ? COLORS.white : cat.color} />
                    <Text style={[styles.catChipText, category === cat.id && { color: COLORS.white }]}>{cat.id}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {type === 'income' ? (
                <>
                  <Text style={styles.mLabel}>Payment Frequency</Text>
                  <View style={styles.catGrid}>
                    {PAY_FREQUENCIES.map((freq) => (
                      <TouchableOpacity
                        key={freq}
                        style={[styles.catChip, frequency === freq && { backgroundColor: COLORS.tealDark, borderColor: COLORS.tealDark }]}
                        onPress={() => setFrequency(freq)}
                      >
                        <Text style={[styles.catChipText, frequency === freq && { color: COLORS.white }]}>{freq}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              ) : null}

              <Text style={styles.mLabel}>Notes (optional)</Text>
              <TextInput
                style={styles.mInput}
                placeholder="Add a short note..."
                placeholderTextColor={COLORS.textMuted}
                value={notes}
                onChangeText={setNotes}
              />

              <PrimaryButton title={editing ? 'Save Changes' : 'Add Transaction'} onPress={handleSave} style={{ marginTop: 18 }} />

              {editing ? (
                <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
                  <Ionicons name="trash-outline" size={16} color={COLORS.expense} />
                  <Text style={styles.deleteText}>Delete transaction</Text>
                </TouchableOpacity>
              ) : null}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
  },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.navy },
  subtitle: { fontSize: 12.5, color: COLORS.textMuted, marginTop: 1 },
  headerActions: { flexDirection: 'row', gap: 10 },
  pdfBtn: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  addBtn: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.coral,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.coral,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    marginHorizontal: 18,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.text },
  filterRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 18, marginTop: 12 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  chipText: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary },
  chipTextActive: { color: COLORS.white },
  pChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.cardMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pChipActive: { backgroundColor: COLORS.tealSoft, borderColor: COLORS.teal },
  pChipText: { fontSize: 11.5, fontWeight: '700', color: COLORS.textMuted },
  pChipTextActive: { color: COLORS.tealDark },
  summaryStrip: {
    flexDirection: 'row',
    marginHorizontal: 18,
    marginTop: 12,
    marginBottom: 10,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sumItem: { flex: 1, alignItems: 'center' },
  sumDivider: { width: 1, backgroundColor: COLORS.border },
  sumLabel: { fontSize: 10, fontWeight: '700', color: COLORS.textMuted, letterSpacing: 0.7 },
  sumVal: { fontSize: 15, fontWeight: '800', marginTop: 2 },
  listContent: { paddingHorizontal: 18, paddingTop: 4 },
  txCard: { paddingVertical: 4, paddingHorizontal: 14, marginBottom: 9 },
  modalBackdrop: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: 20,
    maxHeight: '88%',
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  modalTitle: { fontSize: 19, fontWeight: '800', color: COLORS.navy },
  typeToggle: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  typeBtn: {
    flex: 1,
    height: 42,
    borderRadius: RADIUS.md,
    backgroundColor: '#EDF1F8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeText: { fontSize: 14, fontWeight: '700', color: COLORS.navy },
  mLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, marginTop: 12, marginBottom: 6 },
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
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.cardMuted,
  },
  catChipText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    marginTop: 6,
  },
  deleteText: { fontSize: 14, fontWeight: '700', color: COLORS.expense },
});
