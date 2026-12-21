import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import FinancialCard from '../components/FinancialCard';
import PrimaryButton from '../components/PrimaryButton';
import { useApp } from '../context/AppContext';
import { parseStatementPDF } from '../services/statementService';
import { buildSampleStatementTransactions } from '../data/demoData';
import { notifySuccess } from '../services/hapticService';
import { formatCurrency, getCategoryMeta } from '../utils/currency';
import { COLORS, RADIUS } from '../theme';

const CYCLE_CATEGORIES = ['Food', 'Groceries', 'Transport', 'Bills', 'Shopping', 'Subscriptions', 'Entertainment', 'Health', 'Other'];

export default function StatementScreen({ navigation }) {
  const { profile, backendUrl, statements, addManyTransactions } = useApp();
  const c = profile.currency || 'INR';

  const [loading, setLoading] = useState(false);
  const [filename, setFilename] = useState('');
  const [note, setNote] = useState('');
  const [rows, setRows] = useState([]);

  const handlePickPDF = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf'],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets?.[0]) return;
      const file = result.assets[0];

      setLoading(true);
      setNote('');
      const parsed = await parseStatementPDF({ file, currency: c, backendUrl });
      setFilename(parsed.filename);
      setNote(parsed.note);
      setRows(parsed.transactions || []);
      setLoading(false);
    } catch (err) {
      setLoading(false);
      Alert.alert('Upload failed', err.message || 'Could not pick PDF file.');
    }
  };

  const handleLoadSample = () => {
    setFilename('HDFC_Statement_Dec2026.pdf');
    setNote('Sample bank statement extracted for preview. Toggle rows or tap a category pill to edit before importing.');
    setRows(buildSampleStatementTransactions(c));
  };

  const toggleRow = (id) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, selected: !r.selected } : r)));
  };

  const cycleCategory = (id) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const idx = CYCLE_CATEGORIES.indexOf(r.category);
        const next = CYCLE_CATEGORIES[(idx + 1) % CYCLE_CATEGORIES.length];
        return { ...r, category: next };
      })
    );
  };

  const selectedRows = rows.filter((r) => r.selected);
  const extractedIncome = selectedRows.filter((r) => r.type === 'income').reduce((s, r) => s + Number(r.amount || 0), 0);
  const extractedExpense = selectedRows.filter((r) => r.type === 'expense').reduce((s, r) => s + Number(r.amount || 0), 0);
  const extractedNet = extractedIncome - extractedExpense;

  const handleImport = () => {
    if (selectedRows.length === 0) {
      Alert.alert('Nothing selected', 'Select at least one transaction to import.');
      return;
    }
    addManyTransactions(selectedRows, filename || 'statement.pdf');
    notifySuccess();
    Alert.alert(
      'Statement imported!',
      `Added ${selectedRows.length} transactions to your live ledger and updated your dashboard & budgets.`,
      [{ text: 'View Transactions', onPress: () => navigation.navigate('MainTabs', { screen: 'Transactions' }) }]
    );
    setRows([]);
    setFilename('');
    setNote('');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={20} color={COLORS.navy} />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.title}>Bank Statement PDF</Text>
            <Text style={styles.subtitle}>Extract, categorize & review before import</Text>
          </View>
        </View>

        <FinancialCard style={styles.uploadBox}>
          <View style={styles.iconCircle}>
            <Ionicons name="cloud-upload-outline" size={32} color={COLORS.coral} />
          </View>
          <Text style={styles.uploadTitle}>Upload PDF Statement</Text>
          <Text style={styles.uploadSub}>
            Select any bank statement PDF. Nemo extracts dates, merchants, amounts, and auto-categorizes each transaction.
          </Text>
          <PrimaryButton
            title="Choose PDF File"
            icon="document-attach-outline"
            onPress={handlePickPDF}
            style={{ width: '100%', marginTop: 16 }}
          />
          <PrimaryButton
            title="Load Sample Statement (Demo)"
            variant="outline"
            icon="sparkles-outline"
            onPress={handleLoadSample}
            style={{ width: '100%', marginTop: 10 }}
          />
        </FinancialCard>

        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={COLORS.coral} />
            <Text style={styles.loadingText}>Nemo is scanning transactions...</Text>
          </View>
        ) : null}

        {note ? (
          <View style={styles.noteBox}>
            <Ionicons name="information-circle" size={18} color={COLORS.info} />
            <Text style={styles.noteText}>{note}</Text>
          </View>
        ) : null}

        {rows.length > 0 ? (
          <>
            {/* Extracted Financial Summary Card */}
            <FinancialCard style={styles.summaryCard}>
              <Text style={styles.sumKicker}>EXTRACTED FINANCIAL SUMMARY • {filename || 'PDF'}</Text>
              <View style={styles.sumGrid}>
                <View style={styles.sumCol}>
                  <Text style={styles.sumLbl}>INCOME</Text>
                  <Text style={[styles.sumNum, { color: COLORS.income }]}>+{formatCurrency(extractedIncome, c)}</Text>
                </View>
                <View style={styles.sumCol}>
                  <Text style={styles.sumLbl}>EXPENSES</Text>
                  <Text style={[styles.sumNum, { color: COLORS.coralDark }]}>-{formatCurrency(extractedExpense, c)}</Text>
                </View>
                <View style={styles.sumCol}>
                  <Text style={styles.sumLbl}>NET</Text>
                  <Text style={[styles.sumNum, { color: COLORS.navy }]}>{formatCurrency(extractedNet, c)}</Text>
                </View>
              </View>
            </FinancialCard>

            <View style={styles.reviewHead}>
              <Text style={styles.sectionTitle}>Review Extracted Rows ({selectedRows.length}/{rows.length})</Text>
              <Text style={styles.hintText}>Tap category to change</Text>
            </View>

            {rows.map((r) => {
              const meta = getCategoryMeta(r.category);
              const isInc = r.type === 'income';
              return (
                <FinancialCard key={r.id} style={[styles.rowCard, !r.selected && styles.rowDim]}>
                  <TouchableOpacity onPress={() => toggleRow(r.id)} style={{ marginRight: 10 }}>
                    <Ionicons
                      name={r.selected ? 'checkbox' : 'square-outline'}
                      size={22}
                      color={r.selected ? COLORS.teal : COLORS.textMuted}
                    />
                  </TouchableOpacity>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.rowTitle} numberOfLines={1}>{r.title}</Text>
                    <View style={styles.rowMeta}>
                      <Text style={styles.rowDate}>{r.date}</Text>
                      <TouchableOpacity
                        style={[styles.catBadge, { backgroundColor: meta.bg }]}
                        onPress={() => cycleCategory(r.id)}
                      >
                        <Ionicons name={meta.icon} size={11} color={meta.color} />
                        <Text style={[styles.catBadgeText, { color: meta.color }]}>{r.category}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                  <Text style={[styles.rowAmount, { color: isInc ? COLORS.income : COLORS.navy }]}>
                    {isInc ? '+' : '-'}{formatCurrency(r.amount, c)}
                  </Text>
                </FinancialCard>
              );
            })}

            <PrimaryButton
              title={`Import ${selectedRows.length} Transactions`}
              variant="teal"
              icon="checkmark-done"
              onPress={handleImport}
              style={{ marginTop: 10, marginBottom: 24 }}
            />
          </>
        ) : null}

        {statements.length > 0 ? (
          <FinancialCard style={{ marginTop: 10, marginBottom: 24 }}>
            <Text style={styles.sectionTitle}>Previous Imports</Text>
            {statements.slice(0, 4).map((s) => (
              <View key={s.id} style={styles.histRow}>
                <Ionicons name="document-text" size={16} color={COLORS.tealDark} />
                <Text style={styles.histName} numberOfLines={1}>{s.filename}</Text>
                <Text style={styles.histCount}>{s.importedCount} rows</Text>
              </View>
            ))}
          </FinancialCard>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 24 },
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
  uploadBox: { alignItems: 'center', paddingVertical: 24, paddingHorizontal: 20, marginBottom: 14 },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.coralSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  uploadTitle: { fontSize: 18, fontWeight: '800', color: COLORS.navy },
  uploadSub: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  loadingWrap: { alignItems: 'center', paddingVertical: 20 },
  loadingText: { marginTop: 10, fontSize: 13.5, fontWeight: '600', color: COLORS.navyMuted },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.infoSoft,
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    marginBottom: 14,
  },
  noteText: { flex: 1, fontSize: 12.5, color: '#1E40AF', lineHeight: 18 },
  summaryCard: { marginBottom: 14, backgroundColor: COLORS.tealSoft, borderColor: '#AEE1D5' },
  sumKicker: { fontSize: 10, fontWeight: '800', color: COLORS.tealDark, letterSpacing: 0.7, marginBottom: 8 },
  sumGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  sumCol: { flex: 1, alignItems: 'center' },
  sumLbl: { fontSize: 9.5, fontWeight: '800', color: COLORS.textSecondary, letterSpacing: 0.6 },
  sumNum: { fontSize: 14.5, fontWeight: '800', marginTop: 2 },
  reviewHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.navy },
  hintText: { fontSize: 11.5, color: COLORS.textMuted, fontWeight: '600' },
  rowCard: { flexDirection: 'row', alignItems: 'center', padding: 12, marginBottom: 8 },
  rowDim: { opacity: 0.5 },
  rowTitle: { fontSize: 14, fontWeight: '700', color: COLORS.navy },
  rowMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  rowDate: { fontSize: 11.5, color: COLORS.textMuted },
  catBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.pill },
  catBadgeText: { fontSize: 11, fontWeight: '700' },
  rowAmount: { fontSize: 14.5, fontWeight: '800' },
  histRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 7 },
  histName: { flex: 1, fontSize: 13, color: COLORS.text, fontWeight: '600' },
  histCount: { fontSize: 12, color: COLORS.tealDark, fontWeight: '700' },
});
