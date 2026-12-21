import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { RADIUS, SHADOWS } from '../theme';

export default function ShimmerHeroCard({ children, style }) {
  const shimmerX = useRef(new Animated.Value(-260)).current;
  const glowScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const shimmerLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerX, {
          toValue: 460,
          duration: 2400,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.delay(2400),
      ])
    );
    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(glowScale, {
          toValue: 1.18,
          duration: 3200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(glowScale, {
          toValue: 1,
          duration: 3200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    shimmerLoop.start();
    glowLoop.start();
    return () => {
      shimmerLoop.stop();
      glowLoop.stop();
    };
  }, [shimmerX, glowScale]);

  return (
    <View style={[styles.outer, SHADOWS.lg, style]}>
      <LinearGradient
        colors={['#05222B', '#0F4C5C', '#167072']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.grad}
      >
        {/* Ambient drifting glow orbs */}
        <Animated.View
          pointerEvents="none"
          style={[styles.orbMint, { transform: [{ scale: glowScale }] }]}
        />
        <View pointerEvents="none" style={styles.orbCoral} />

        {/* Subtle diagonal glass shimmer sweep */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.shimmerWrap,
            { transform: [{ translateX: shimmerX }, { skewX: '-18deg' }] },
          ]}
        >
          <LinearGradient
            colors={['transparent', 'rgba(255,255,255,0.14)', 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.shimmerGrad}
          />
        </Animated.View>

        <View style={styles.content}>{children}</View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
  },
  grad: {
    padding: 20,
    position: 'relative',
    overflow: 'hidden',
  },
  orbMint: {
    position: 'absolute',
    top: -48,
    right: -36,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(94, 234, 212, 0.2)',
  },
  orbCoral: {
    position: 'absolute',
    bottom: -58,
    left: -38,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(224, 122, 95, 0.17)',
  },
  shimmerWrap: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 120,
  },
  shimmerGrad: {
    flex: 1,
  },
  content: {
    position: 'relative',
  },
});
