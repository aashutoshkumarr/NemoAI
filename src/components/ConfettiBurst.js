import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, View } from 'react-native';

const COLORS = ['#2A9D8F', '#5EEAD4', '#E07A5F', '#F6C358', '#0F4C5C', '#818CF8'];
const { width: SCREEN_W } = Dimensions.get('window');

export default function ConfettiBurst({ triggerKey = 0 }) {
  const anim = useRef(new Animated.Value(0)).current;

  const particles = useMemo(() => {
    return Array.from({ length: 24 }).map((_, i) => {
      const angle = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.35;
      const dist = 75 + Math.random() * 115;
      return {
        id: i,
        color: COLORS[i % COLORS.length],
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist - 40,
        size: 6 + (i % 4) * 2,
        rot: `${(i % 2 === 0 ? 1 : -1) * (180 + Math.random() * 240)}deg`,
      };
    });
  }, [triggerKey]);

  useEffect(() => {
    if (!triggerKey) return;
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 920,
      useNativeDriver: true,
    }).start();
  }, [triggerKey, anim]);

  if (!triggerKey) return null;

  return (
    <View pointerEvents="none" style={styles.overlay}>
      {particles.map((p) => {
        const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [0, p.dx] });
        const translateY = anim.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0, p.dy, p.dy + 95] });
        const opacity = anim.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 0.9, 0] });
        const rotate = anim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', p.rot] });

        return (
          <Animated.View
            key={p.id}
            style={[
              styles.dot,
              {
                width: p.size,
                height: p.size,
                borderRadius: p.id % 3 === 0 ? p.size / 2 : 2,
                backgroundColor: p.color,
                left: SCREEN_W / 2 - p.size / 2,
                top: '46%',
                opacity,
                transform: [{ translateX }, { translateY }, { rotate }],
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
  },
  dot: {
    position: 'absolute',
  },
});
