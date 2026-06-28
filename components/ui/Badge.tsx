import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, BorderRadius, Typography, Spacing } from '@/constants/theme';

interface BadgeProps {
  label: string;
  color?: string;
  style?: object;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  color = Colors.primary,
  style,
}) => (
  <View
    style={[
      styles.container,
      { backgroundColor: `${color}22`, borderColor: `${color}55` },
      style,
    ]}
  >
    <Text style={[styles.label, { color }]}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.medium,
  },
});
