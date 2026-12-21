import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

/**
 * Pure React Native animated radial progress ring (zero SVG/native dependencies).
 * Works smoothly in Expo Go, standalone Android APK, iOS, and Web.
 */
export default function HealthScoreRing({
  score = 90,
  size = 64,
  strokeWidth = 6,
  onPress,
}) {
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const progress = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: clamped / 100,
      duration: 950,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [clamped, progress]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.07, duration: 2200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const activeColor = clamped >= 75 ? '#5EEAD4' : clamped >= 50 ? '#F6C358' : '#FCA5A5';
  const trackColor = 'rgba(255,255,255,0.16)';
  const innerBg = '#0C4350';
  const half = size / 2;

  // Right half handles 0% -> 50% (rotates -135deg..45deg)
  const rightRotate = progress.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ['-135deg', '45deg', '45deg'],
  });
  // Left half handles 50% -> 100% (stays hidden until > 50%, rotates 45deg..225deg)
  const leftRotate = progress.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ['-135deg', '-135deg', '45deg'],
  });
  const leftOpacity = progress.interpolate({
    inputRange: [0, 0.499, 0.5, 1],
    outputRange: [0, 0, 1, 1],
  });

  const ring = (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {/* Soft pulsing aura */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.aura,
          {
            width: size + 8,
            height: size + 8,
            borderRadius: (size + 8) / 2,
            borderColor: activeColor,
            transform: [{ scale: pulse }],
          },
        ]}
      />

      {/* Base track circle */}
      <View
        style={{
          width: size,
          height: size,
          borderRadius: half,
          borderWidth: strokeWidth,
          borderColor: trackColor,
          position: 'absolute',
        }}
      />

      {/* Right clipped half */}
      <View style={[styles.halfClip, { width: half, height: size, left: half }]}>
        <Animated.View
          style={{
            width: size,
            height: size,
            borderRadius: half,
            borderWidth: strokeWidth,
            borderLeftColor: 'transparent',
            borderBottomColor: 'transparent',
            borderTopColor: activeColor,
            borderRightColor: activeColor,
            position: 'absolute',
            left: -half,
            transform: [{ rotate: rightRotate }],
          }}
        />
      </View>

      {/* Left clipped half */}
      <Animated.View style={[styles.halfClip, { width: half, height: size, left: 0, opacity: leftOpacity }]}>
        <Animated.View
          style={{
            width: size,
            height: size,
            borderRadius: half,
            borderWidth: strokeWidth,
            borderTopColor: 'transparent',
            borderRightColor: 'transparent',
            borderBottomColor: activeColor,
            borderLeftColor: activeColor,
            position: 'absolute',
            left: 0,
            transform: [{ rotate: leftRotate }],
          }}
        />
      </Animated.View>

      {/* Inner label disc */}
      <View
        style={[
          styles.centerDisc,
          {
            width: size - strokeWidth * 2.2,
            height: size - strokeWidth * 2.2,
            borderRadius: (size - strokeWidth * 2.2) / 2,
            backgroundColor: innerBg,
          },
        ]}
      >
        <Text style={styles.scoreText}>{clamped}</Text>
        <Text style={styles.labelText}>HEALTH</Text>
      </View>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.8} onPress={onPress}>
        {ring}
      </TouchableOpacity>
    );
  }
  return ring;
}

const styles = StyleSheet.create({
  aura: {
    position: 'absolute',
    borderWidth: 1.5,
    opacity: 0.25,
  },
  halfClip: {
    position: 'absolute',
    top: 0,
    overflow: 'hidden',
  },
  centerDisc: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreText: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 19,
  },
  labelText: {
    fontSize: 7,
    fontWeight: '800',
    color: '#99F6E4',
    letterSpacing: 0.7,
    marginTop: 1,
  },
});
