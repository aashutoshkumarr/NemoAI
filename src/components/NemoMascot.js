import React, { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, Text, TouchableWithoutFeedback, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { tapLight } from '../services/hapticService';
import { COLORS, RADIUS, SHADOWS } from '../theme';

// Official Nemo mascot asset.
// To use the organizer-provided character file, simply replace assets/mascot/nemo.png
// and it automatically updates everywhere in the app.
const MASCOT_IMG = require('../../assets/mascot/nemo.png');

const MOOD_META = {
  happy: { ring: '#2A9D8F', icon: 'happy', label: 'Happy', bg: '#E3F5F1', color: '#1E7A6F' },
  thoughtful: { ring: '#2C6E91', icon: 'bulb', label: 'Analyzing', bg: '#E8F2F7', color: '#2C6E91' },
  encouraging: { ring: '#E07A5F', icon: 'heart', label: 'Here to help', bg: '#FDEEE9', color: '#C96146' },
  listening: { ring: '#2A9D8F', icon: 'mic', label: 'Listening', bg: '#D1F0E7', color: '#0F4C5C' },
  speaking: { ring: '#1B6B7A', icon: 'volume-high', label: 'Speaking', bg: '#E3F5F1', color: '#0F4C5C' },
};

export default function NemoMascot({
  size = 120,
  float = true,
  halo = false,
  mood = null, // 'happy' | 'thoughtful' | 'encouraging' | 'listening' | 'speaking'
  showMoodBadge = false,
  style,
}) {
  const bob = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const tapScale = useRef(new Animated.Value(1)).current;

  const handleTap = () => {
    tapLight();
    Animated.sequence([
      Animated.timing(tapScale, { toValue: 0.9, duration: 90, useNativeDriver: true }),
      Animated.spring(tapScale, { toValue: 1.08, friction: 3, tension: 180, useNativeDriver: true }),
      Animated.spring(tapScale, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
  };

  useEffect(() => {
    if (!float) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: -6, duration: 1900, useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 1900, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [float, bob]);

  useEffect(() => {
    if (mood !== 'listening' && mood !== 'speaking') {
      pulse.setValue(1);
      return;
    }
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.12, duration: 650, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 650, useNativeDriver: true }),
      ])
    );
    pulseLoop.start();
    return () => pulseLoop.stop();
  }, [mood, pulse]);

  const meta = mood ? MOOD_META[mood] : null;
  const ringColor = meta?.ring || 'rgba(209, 240, 231, 0.55)';

  return (
    <TouchableWithoutFeedback onPress={handleTap}>
      <View style={[styles.outer, style]}>
        <Animated.View
          style={[
            styles.wrapper,
            { transform: [{ translateY: float ? bob : 0 }, { scale: tapScale }] },
          ]}
        >
        {(halo || mood === 'listening' || mood === 'speaking') ? (
          <Animated.View
            style={[
              styles.halo,
              {
                width: size + 22,
                height: size + 22,
                borderRadius: (size + 22) / 2,
                borderColor: ringColor,
                transform: [{ scale: pulse }],
              },
            ]}
          />
        ) : null}

        <View
          style={[
            styles.imgBox,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              borderColor: meta ? ringColor : COLORS.border,
              borderWidth: meta ? 2 : 1,
            },
          ]}
        >
          <Image
            source={MASCOT_IMG}
            style={{ width: size * 0.94, height: size * 0.94 }}
            resizeMode="contain"
          />
        </View>
      </Animated.View>

      {showMoodBadge && meta ? (
        <View style={[styles.moodPill, { backgroundColor: meta.bg }]}>
          <Ionicons name={meta.icon} size={11} color={meta.color} />
          <Text style={[styles.moodText, { color: meta.color }]}>{meta.label}</Text>
        </View>
      ) : null}
      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  outer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
    backgroundColor: 'rgba(209, 240, 231, 0.2)',
    borderWidth: 2,
  },
  imgBox: {
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    ...SHADOWS.sm,
  },
  moodPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    marginTop: 6,
  },
  moodText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
});
