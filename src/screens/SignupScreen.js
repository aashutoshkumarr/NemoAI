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

const EMPLOYMENT_OPTIONS = ['Salaried', 'Student', 'Self-Employed', 'Freelancer'];

export default function SignupScreen({ navigation }) {
  const { signUp, enterDemoAccount } = useApp();
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [employment, setEmployment] = useState('Salaried');
  const [occupation, setOccupation] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignup = async () => {
    if (!name.trim() || !email.trim() || password.length < 4) {
      Alert.alert('Check your details', 'Enter your name, valid email, and password (min 4 chars).');
      return;
    }
    setLoading(true);
    const res = await signUp({
      name: name.trim(),
      age: age.trim(),
      employment,
      occupation: occupation.trim(),
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (!res.ok) {
      Alert.alert('Signup failed', res.error || 'Could not create account.');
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
            <NemoMascot size={78} float={false} mood="happy" />
            <Text style={styles.title}>Quick Profile</Text>
            <Text style={styles.subtitle}>
              Just a few basics so Nemo can personalize your voice onboarding. Progress saves automatically.
            </Text>
          </View>

          <FinancialCard style={styles.card}>
            <View style={styles.twoCol}>
              <View style={{ flex: 1.8 }}>
                <Text style={styles.label}>Full name</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ashutosh"
                  placeholderTextColor={COLORS.textMuted}
                  value={name}
                  onChangeText={setName}
                />
              </View>
              <View style={{ width: 10 }} />
              <View style={{ flex: 0.9 }}>
                <Text style={styles.label}>Age</Text>
                <TextInput
                  style={styles.input}
                  placeholder="24"
                  placeholderTextColor={COLORS.textMuted}
                  value={age}
                  onChangeText={setAge}
                  keyboardType="numeric"
                  maxLength={2}
                />
              </View>
            </View>

            <Text style={[styles.label, { marginTop: 14 }]}>Employment</Text>
            <View style={styles.chipWrap}>
              {EMPLOYMENT_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt}
                  style={[styles.chip, employment === opt && styles.chipActive]}
                  onPress={() => setEmployment(opt)}
                >
                  <Text style={[styles.chipText, employment === opt && styles.chipTextActive]}>{opt}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.label, { marginTop: 14 }]}>Occupation (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Designer, Software Engineer, Student"
              placeholderTextColor={COLORS.textMuted}
              value={occupation}
              onChangeText={setOccupation}
            />

            <Text style={[styles.label, { marginTop: 14 }]}>Email address</Text>
            <TextInput
              style={styles.input}
              placeholder="you@example.com"
              placeholderTextColor={COLORS.textMuted}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Text style={[styles.label, { marginTop: 14 }]}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="Min 4 characters"
              placeholderTextColor={COLORS.textMuted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <PrimaryButton
              title="Start Voice Onboarding"
              icon="mic-outline"
              onPress={handleSignup}
              loading={loading}
              style={{ marginTop: 22 }}
            />

            <PrimaryButton
              title="Skip & Try Instant Demo"
              variant="ghost"
              icon="flash-outline"
              onPress={enterDemoAccount}
              style={{ marginTop: 6 }}
            />
          </FinancialCard>

          <TouchableOpacity style={styles.switchLink} onPress={() => navigation.replace('Login')}>
            <Text style={styles.switchText}>
              Already have an account? <Text style={styles.switchBold}>Sign in</Text>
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
  header: { alignItems: 'center', marginTop: 10, marginBottom: 16 },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.navy, marginTop: 10 },
  subtitle: { fontSize: 13.5, color: COLORS.textSecondary, textAlign: 'center', marginTop: 5, maxWidth: 300, lineHeight: 19 },
  card: { padding: 18 },
  twoCol: { flexDirection: 'row' },
  label: { fontSize: 12.5, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 6 },
  input: {
    backgroundColor: COLORS.cardMuted,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 13,
    height: 48,
    fontSize: 14.5,
    color: COLORS.text,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.cardMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  chipText: { fontSize: 12.5, fontWeight: '600', color: COLORS.textSecondary },
  chipTextActive: { color: COLORS.white },
  switchLink: { marginTop: 18, alignItems: 'center' },
  switchText: { color: COLORS.textSecondary, fontSize: 14 },
  switchBold: { color: COLORS.tealDark, fontWeight: '700' },
});
