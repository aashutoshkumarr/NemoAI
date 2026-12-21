import React, { useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';

/**
 * Smoothly animates numeric values (e.g. balance, safe-to-spend)
 * when data updates or currency switches INR <-> USD.
 */
export default function AnimatedNumber({ value = 0, format, style, duration = 550 }) {
  const numericTarget = Number.isFinite(Number(value)) ? Number(value) : 0;
  const [display, setDisplay] = useState(numericTarget);
  const fromRef = useRef(numericTarget);
  const rafRef = useRef(null);

  useEffect(() => {
    const startVal = fromRef.current;
    const endVal = numericTarget;
    if (startVal === endVal) {
      setDisplay(endVal);
      return;
    }

    const startTime = Date.now();
    const tick = () => {
      const elapsed = Date.now() - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startVal + (endVal - startVal) * eased;
      setDisplay(next);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        fromRef.current = endVal;
        setDisplay(endVal);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      fromRef.current = endVal;
    };
  }, [numericTarget, duration]);

  const text = format ? format(Math.round(display)) : String(Math.round(display));
  return <Text style={style}>{text}</Text>;
}
