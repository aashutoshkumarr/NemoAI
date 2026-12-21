import React from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS, RADIUS, SHADOWS } from '../theme';

export default function FinancialCard({ children, style, muted = false }) {
  return (
    <View style={[styles.card, muted && styles.muted, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  muted: {
    backgroundColor: COLORS.cardMuted,
    shadowOpacity: 0,
    elevation: 0,
  },
});
