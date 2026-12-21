import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, GRADIENTS, RADIUS, SHADOWS } from '../theme';

export default function PrimaryButton({
  title,
  onPress,
  variant = 'coral', // 'coral' | 'navy' | 'outline' | 'ghost'
  icon,
  loading = false,
  disabled = false,
  style,
  textStyle,
}) {
  const isDisabled = disabled || loading;

  if (variant === 'outline' || variant === 'ghost') {
    return (
      <TouchableOpacity
        activeOpacity={0.78}
        onPress={onPress}
        disabled={isDisabled}
        style={[
          styles.base,
          variant === 'outline' ? styles.outline : styles.ghost,
          isDisabled && styles.disabled,
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={COLORS.navy} />
        ) : (
          <View style={styles.row}>
            {icon ? <Ionicons name={icon} size={18} color={COLORS.navy} style={styles.icon} /> : null}
            <Text style={[styles.text, styles.outlineText, textStyle]}>{title}</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  }

  const colors = variant === 'navy' ? GRADIENTS.navy : variant === 'teal' ? GRADIENTS.teal : GRADIENTS.coral;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={isDisabled}
      style={[variant === 'coral' ? SHADOWS.coral : SHADOWS.md, { borderRadius: RADIUS.md }, isDisabled && styles.disabled, style]}
    >
      <LinearGradient
        colors={colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.base, styles.gradient]}
      >
        {loading ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <View style={styles.row}>
            {icon ? <Ionicons name={icon} size={18} color={COLORS.white} style={styles.icon} /> : null}
            <Text style={[styles.text, styles.lightText, textStyle]}>{title}</Text>
          </View>
        )}
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 52,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  gradient: {
    width: '100%',
  },
  outline: {
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginRight: 8,
  },
  text: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  lightText: {
    color: COLORS.white,
  },
  outlineText: {
    color: COLORS.navy,
  },
  disabled: {
    opacity: 0.55,
  },
});
