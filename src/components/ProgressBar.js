import React from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS, RADIUS } from '../theme';

export default function ProgressBar({ progress = 0, color = COLORS.teal, height = 8, trackColor = '#E9EEF6', style }) {
  const clamped = Math.max(0, Math.min(100, Number(progress) || 0));
  return (
    <View style={[styles.track, { height, backgroundColor: trackColor }, style]}>
      <View
        style={[
          styles.fill,
          {
            width: `${clamped}%`,
            backgroundColor: color,
            height,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
  },
  fill: {
    borderRadius: RADIUS.pill,
  },
});
