import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import { Colors, BorderRadius, Typography } from '@/constants/theme';

interface ProgressBarProps {
  progress: number; // 0–100
  color?: string;
  showLabel?: boolean;
  springAnimation?: boolean;
  delay?: number; // ms before animation starts
  style?: object;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  color = Colors.primary,
  showLabel = false,
  springAnimation = false,
  delay = 0,
  style,
}) => {
  const animatedWidth = useSharedValue(0);

  useEffect(() => {
    const clamped = Math.min(Math.max(progress, 0), 100);
    const animation = springAnimation
      ? withSpring(clamped, { damping: 16, stiffness: 90 })
      : withTiming(clamped, { duration: 600, easing: Easing.out(Easing.quad) });
    animatedWidth.value = delay > 0 ? withDelay(delay, animation) : animation;
  }, [progress, animatedWidth, springAnimation, delay]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${animatedWidth.value}%`,
  }));

  return (
    <View style={[styles.container, style]}>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, { backgroundColor: color }, fillStyle]} />
      </View>
      {showLabel && (
        <Text style={[styles.label, { color }]}>{Math.round(progress)}%</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  track: {
    flex: 1,
    height: 6,
    backgroundColor: Colors.border,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: BorderRadius.full,
  },
  label: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semibold,
    minWidth: 32,
    textAlign: 'right',
  },
});
