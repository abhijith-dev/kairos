import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Typography } from '@/constants/theme';

// Derive the exact props type from expo-router's Tabs to ensure compatibility
type TabBarFnProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

interface TabConfig {
  iconActive: IoniconName;
  iconInactive: IoniconName;
  activeColor: string;
  label: string;
}

const TAB_CONFIG: Record<string, TabConfig> = {
  index:   { iconActive: 'home',          iconInactive: 'home-outline',          activeColor: Colors.primary,          label: 'Home'    },
  money:   { iconActive: 'wallet',        iconInactive: 'wallet-outline',        activeColor: Colors.modules.money,    label: 'Money'   },
  gym:     { iconActive: 'barbell',       iconInactive: 'barbell-outline',       activeColor: Colors.modules.gym,      label: 'Gym'     },
  food:    { iconActive: 'nutrition',     iconInactive: 'nutrition-outline',     activeColor: Colors.modules.food,     label: 'Food'    },
  notes:   { iconActive: 'document-text', iconInactive: 'document-text-outline', activeColor: Colors.modules.notes,    label: 'Notes'   },
  goals:   { iconActive: 'trophy',        iconInactive: 'trophy-outline',        activeColor: Colors.modules.goals,    label: 'Goals'   },
  routine: { iconActive: 'repeat',        iconInactive: 'repeat-outline',        activeColor: Colors.modules.routine,  label: 'Routine' },
};

interface AnimatedTabButtonProps {
  routeName: string;
  isFocused: boolean;
  onPress: () => void;
  onLongPress: () => void;
}

const AnimatedTabButton: React.FC<AnimatedTabButtonProps> = ({
  routeName,
  isFocused,
  onPress,
  onLongPress,
}) => {
  const scale = useSharedValue(1);
  const config = TAB_CONFIG[routeName];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    'worklet';
    scale.value = withSpring(0.82, { damping: 12, stiffness: 300 }, () => {
      'worklet';
      scale.value = withSpring(1, { damping: 12, stiffness: 300 });
    });
    onPress();
  };

  if (!config) return null;

  const iconName = isFocused ? config.iconActive : config.iconInactive;
  const iconColor = isFocused ? config.activeColor : Colors.text.tertiary;

  return (
    <TouchableOpacity
      onPress={handlePress}
      onLongPress={onLongPress}
      style={styles.tabButton}
      activeOpacity={1}
      accessibilityRole="button"
      accessibilityLabel={config.label}
    >
      <Animated.View style={[styles.tabButtonInner, animatedStyle]}>
        <Ionicons name={iconName} size={24} color={iconColor} />
        <Text style={[styles.tabLabel, { color: iconColor }]}>{config.label}</Text>
      </Animated.View>
    </TouchableOpacity>
  );
};

export default function CustomTabBar({
  state,
  navigation,
}: TabBarFnProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom + 4 }]}>
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        const onLongPress = () => {
          navigation.emit({ type: 'tabLongPress', target: route.key });
        };

        return (
          <AnimatedTabButton
            key={route.key}
            routeName={route.name}
            isFocused={isFocused}
            onPress={onPress}
            onLongPress={onLongPress}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
  },
  tabButtonInner: {
    alignItems: 'center',
    gap: 3,
  },
  tabLabel: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.medium,
  },
});
