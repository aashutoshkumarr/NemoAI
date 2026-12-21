import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import NemoMascot from '../components/NemoMascot';
import PrimaryButton from '../components/PrimaryButton';
import { useApp } from '../context/AppContext';
import { tapLight } from '../services/hapticService';
import { COLORS, GRADIENTS, RADIUS } from '../theme';

const HIGHLIGHTS = [
  { icon: 'mic', label: 'Voice-First' },
  { icon: 'flash', label: 'Nemo Actions' },
  { icon: 'shield-checkmark', label: 'Real Math' },
];

export default function SplashScreen({ navigation }) {
  const { enterDemoAccount } = useApp();
  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(18)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(slide, { toValue: 0, duration: 700, useNativeDriver: true }),
    ]).start();
  }, [fade, slide]);

  return (
    <LinearGradient colors={GRADIENTS.splash} style={styles.gradient}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.container}>
        <View style={styles.topTag}>
          <View style={styles.dot} />
          <Text style={styles.topTagText}>VOICE-FIRST AI FINANCE COMPANION</Text>
        </View>

        <Animated.View style={[styles.center, { opacity: fade, transform: [{ translateY: slide }] }]}>
          <NemoMascot size={170} halo float mood="happy" />

          <Text style={styles.brand}>
            Nemo <Text style={styles.brandAccent}>AI</Text>
          </Text>
          <Text style={styles.headline}>Your Money, Understood.</Text>
          <Text style={styles.tagline}>
            Talk naturally in English or Hinglish. Nemo understands your live numbers, gives calm guidance, and takes real actions with your permission.
          </Text>

          <View style={styles.pills}>
            {HIGHLIGHTS.map((item) => (
              <View key={item.label} style={styles.pill}>
                <Ionicons name={item.icon} size={14} color={COLORS.mint} />
                <Text style={styles.pillText}>{item.label}</Text>
              </View>
            ))}
          </View>
        </Animated.View>

        <View style={styles.footer}>
          <PrimaryButton
            title="Get Started"
            icon="arrow-forward"
            onPress={() => navigation.navigate('Signup')}
          />
          <TouchableOpacity
            style={styles.loginLink}
            onPress={() => {
              tapLight();
              navigation.navigate('Login');
            }}
            activeOpacity={0.7}
          >
            <Text style={styles.loginText}>
              Already have an account? <Text style={styles.loginBold}>Sign in</Text>
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.demoLink}
            onPress={() => {
              tapLight();
              enterDemoAccount();
            }}
            activeOpacity={0.7}
          >
            <Ionicons name="flash-outline" size={13} color={COLORS.mint} />
            <Text style={styles.demoText}>Explore Instant Demo</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 18,
    justifyContent: 'space-between',
  },
  topTag: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: 'rgba(209,240,231,0.28)',
    marginTop: 10,
  },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.mint, marginRight: 8 },
  topTagText: { color: 'rgba(255,255,255,0.92)', fontSize: 10.5, fontWeight: '700', letterSpacing: 1.1 },
  center: { alignItems: 'center', paddingHorizontal: 6 },
  brand: { fontSize: 42, fontWeight: '800', color: COLORS.white, marginTop: 26, letterSpacing: -0.6 },
  brandAccent: { color: COLORS.coral },
  headline: { fontSize: 18, fontWeight: '700', color: COLORS.mint, marginTop: 4, letterSpacing: 0.2 },
  tagline: {
    color: 'rgba(241, 247, 246, 0.88)',
    fontSize: 14.5,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 12,
    maxWidth: 325,
  },
  pills: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 22 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.11)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: 'rgba(209,240,231,0.26)',
  },
  pillText: { color: COLORS.white, fontSize: 12, fontWeight: '600' },
  footer: { paddingBottom: 8 },
  loginLink: { marginTop: 16, alignItems: 'center', paddingVertical: 6 },
  loginText: { color: 'rgba(241, 247, 246, 0.86)', fontSize: 14 },
  loginBold: { color: COLORS.mint, fontWeight: '700' },
  demoLink: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    gap: 5,
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.09)',
  },
  demoText: {
    color: 'rgba(241, 247, 246, 0.9)',
    fontSize: 12.5,
    fontWeight: '600',
  },
});
