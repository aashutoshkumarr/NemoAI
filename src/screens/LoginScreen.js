import React, { useState } from 'react';
import {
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
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import NemoMascot from '../components/NemoMascot';
import PrimaryButton from '../components/PrimaryButton';
import FinancialCard from '../components/FinancialCard';
import { useApp } from '../context/AppContext';
import { COLORS, RADIUS } from '../theme';

export default function LoginScreen({ navigation }) {
  const { signIn, enterDemoAccount, isSupabaseConfigured } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing details', 'Please enter both your email and password.');
      return;
    }
    setLoading(true);
    const res = await signIn({ email, password });
    setLoading(false);
    if (!res.ok) {
      Alert.alert('Sign in failed', res.error || 'Could not sign in.');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={22} color={COLORS.navy} />
          </TouchableOpacity>

          <View style={styles.header}>
            <NemoMascot size={82} float={false} mood="happy" style={styles.mascotShadow} />
            <Text style={styles.title}>Welcome back</Text>
            <Text style={styles.subtitle}>Sign in to view your live budget, goals & Nemo AI chat.</Text>

            <View style={styles.modeBadge}>
              <Ionicons
                name={isSupabaseConfigured ? 'cloud-done' : 'phone-portrait'}
                size={13}
                color={isSupabaseConfigured ? COLORS.tealDark : COLORS.navyMuted}
              />
              <Text style={styles.modeText}>
                {isSupabaseConfigured ? 'Supabase Auth Connected' : 'Local Demo Mode (no keys needed)'}
              </Text>
            </View>
          </View>

          <FinancialCard style={styles.card}>
            <Text style={styles.label}>Email address</Text>
            <View style={styles.inputRow}>
              <Ionicons name="mail-outline" size={18} color={COLORS.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="you@example.com"
                placeholderTextColor={COLORS.textMuted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <Text style={[styles.label, { marginTop: 14 }]}>Password</Text>
            <View style={styles.inputRow}>
              <Ionicons name="lock-closed-outline" size={18} color={COLORS.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter your password"
                placeholderTextColor={COLORS.textMuted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPwd}
              />
              <TouchableOpacity onPress={() => setShowPwd((v) => !v)}>
                <Ionicons name={showPwd ? 'eye-off-outline' : 'eye-outline'} size={18} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>

            <PrimaryButton
              title="Sign In"
              onPress={handleLogin}
              loading={loading}
              style={{ marginTop: 22 }}
            />

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            <PrimaryButton
              title="Try Instant Demo Account"
              variant="outline"
              icon="flash-outline"
              onPress={enterDemoAccount}
            />
          </FinancialCard>

          <TouchableOpacity style={styles.switchLink} onPress={() => navigation.replace('Signup')}>
            <Text style={styles.switchText}>
              New to Nemo AI? <Text style={styles.switchBold}>Create account</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 28 },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  header: { alignItems: 'center', marginTop: 18, marginBottom: 22 },
  mascotShadow: {
    borderRadius: 50,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  title: { fontSize: 28, fontWeight: '800', color: COLORS.navy, marginTop: 14 },
  subtitle: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', marginTop: 6, maxWidth: 290 },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EDF2F9',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    marginTop: 12,
  },
  modeText: { fontSize: 11, fontWeight: '600', color: COLORS.navyMuted },
  card: { padding: 20 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 7 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardMuted,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    height: 50,
  },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, fontSize: 15, color: COLORS.text },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 16 },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.border },
  dividerText: { marginHorizontal: 12, fontSize: 11, fontWeight: '700', color: COLORS.textMuted },
  switchLink: { marginTop: 20, alignItems: 'center' },
  switchText: { color: COLORS.textSecondary, fontSize: 14 },
  switchBold: { color: COLORS.coral, fontWeight: '700' },
});
