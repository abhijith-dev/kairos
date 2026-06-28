import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
  ListRenderItemInfo,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withTiming,
  withSequence,
  withRepeat,
  interpolate,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { format, startOfWeek, addDays, subDays, startOfDay } from 'date-fns';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';
import { useAppStore } from '@/store';
import { Habit, HabitLog } from '@/types';
import { ProgressBar } from '@/components/ui/ProgressBar';

const ACCENT = Colors.modules.routine;
const TODAY = format(new Date(), 'yyyy-MM-dd');
const WEEK_START = startOfWeek(new Date(), { weekStartsOn: 1 });
const WEEK_DAYS = Array.from({ length: 7 }, (_, i) => addDays(WEEK_START, i));
const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getStreak(habitId: string, logs: HabitLog[]): number {
  let streak = 0;
  let date = startOfDay(new Date());
  for (let i = 0; i < 365; i++) {
    const dateStr = format(date, 'yyyy-MM-dd');
    const isCompleted = logs.some(
      (l) => l.habitId === habitId && l.date === dateStr && l.completed,
    );
    if (isCompleted) {
      streak++;
      date = subDays(date, 1);
    } else {
      break;
    }
  }
  return streak;
}

// ─── SkeletonCard ─────────────────────────────────────────────────────────────

const SkeletonCard: React.FC<{ index: number }> = ({ index }) => {
  const pulse = useSharedValue(0.4);
  React.useEffect(() => {
    pulse.value = withDelay(
      index * 80,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 700 }),
          withTiming(0.4, { duration: 700 }),
        ),
        -1,
      ),
    );
  }, []);
  const style = useAnimatedStyle(() => ({ opacity: pulse.value }));
  return (
    <Animated.View style={[styles.habitCard, style]}>
      <View style={styles.skeletonIcon} />
      <View style={{ flex: 1, marginLeft: Spacing.sm, gap: 6 }}>
        <View style={[styles.skeletonLine, { width: '55%' }]} />
        <View style={[styles.skeletonLine, { width: '38%' }]} />
      </View>
      <View style={styles.skeletonCircle} />
    </Animated.View>
  );
};

// ─── HabitCard ────────────────────────────────────────────────────────────────

interface HabitCardProps {
  habit: Habit;
  isCompleted: boolean;
  streak: number;
  onToggle: () => void;
  index: number;
}

const HabitCard: React.FC<HabitCardProps> = ({
  habit,
  isCompleted,
  streak,
  onToggle,
  index,
}) => {
  const enterAnim = useSharedValue(0);
  const checkScale = useSharedValue(isCompleted ? 1 : 0);
  const streakBump = useSharedValue(1);

  React.useEffect(() => {
    enterAnim.value = withDelay(
      index * 50,
      withSpring(1, { damping: 14, stiffness: 100 }),
    );
  }, []);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: enterAnim.value,
    transform: [{ translateY: interpolate(enterAnim.value, [0, 1], [24, 0]) }],
  }));

  const checkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
    opacity: checkScale.value,
  }));

  const streakStyle = useAnimatedStyle(() => ({
    transform: [{ scale: streakBump.value }],
  }));

  const handleToggle = () => {
    const willBeCompleted = !isCompleted;
    if (willBeCompleted) {
      checkScale.value = withSpring(1, { damping: 10, stiffness: 300 });
      streakBump.value = withSequence(
        withSpring(1.35, { damping: 8, stiffness: 300 }),
        withSpring(1, { damping: 12, stiffness: 200 }),
      );
    } else {
      checkScale.value = withTiming(0, { duration: 180 });
    }
    onToggle();
  };

  const iconName = habit.icon as React.ComponentProps<typeof Ionicons>['name'];

  return (
    <Animated.View style={[styles.habitCard, containerStyle]}>
      <View style={[styles.habitIconWrap, { backgroundColor: `${habit.color}22` }]}>
        <Ionicons name={iconName} size={20} color={habit.color} />
      </View>
      <View style={styles.habitInfo}>
        <Text
          style={[
            styles.habitName,
            isCompleted && { color: Colors.text.tertiary, textDecorationLine: 'line-through' },
          ]}
          numberOfLines={1}
        >
          {habit.name}
        </Text>
        <Text style={styles.habitDesc} numberOfLines={1}>
          {habit.description}
        </Text>
      </View>
      <Animated.View style={[styles.streakBadge, streakStyle]}>
        <Text style={styles.streakText}>🔥 {streak}</Text>
      </Animated.View>
      <TouchableOpacity onPress={handleToggle} activeOpacity={0.7} hitSlop={12}>
        <View
          style={[
            styles.checkCircle,
            isCompleted && { borderColor: ACCENT, backgroundColor: `${ACCENT}22` },
          ]}
        >
          <Animated.View style={checkStyle}>
            <Ionicons name="checkmark" size={16} color={ACCENT} />
          </Animated.View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

// ─── WeeklyStrip ──────────────────────────────────────────────────────────────

interface WeeklyStripProps {
  habits: Habit[];
  logs: HabitLog[];
}

const WeeklyStrip: React.FC<WeeklyStripProps> = ({ habits, logs }) => {
  const dailyHabits = habits.filter((h) => h.frequency === 'daily');
  const now = new Date();

  return (
    <View style={styles.weeklyStrip}>
      <Text style={styles.sectionLabel}>This Week</Text>
      <View style={styles.weekRow}>
        {WEEK_DAYS.map((day, i) => {
          const dateStr = format(day, 'yyyy-MM-dd');
          const isToday = dateStr === TODAY;
          const isFuture = day > now;
          const completed = dailyHabits.filter((h) =>
            logs.some((l) => l.habitId === h.id && l.date === dateStr && l.completed),
          ).length;
          const ratio = dailyHabits.length > 0 ? completed / dailyHabits.length : 0;

          let dotBg: string = Colors.border;
          if (!isFuture && ratio >= 1) dotBg = ACCENT;
          else if (!isFuture && ratio > 0) dotBg = `${ACCENT}66`;

          return (
            <View key={dateStr} style={styles.weekDayCol}>
              <Text
                style={[
                  styles.dayLabel,
                  isToday && { color: ACCENT, fontWeight: Typography.weights.bold },
                ]}
              >
                {DAY_LABELS[i]}
              </Text>
              <View
                style={[
                  styles.dayDot,
                  { backgroundColor: dotBg },
                  isToday && { borderWidth: 2, borderColor: ACCENT },
                ]}
              />
            </View>
          );
        })}
      </View>
    </View>
  );
};

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function RoutineScreen() {
  const { habits, habitLogs, toggleHabitLog } = useAppStore();
  const [refreshing, setRefreshing] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(false);

  const dailyHabits = habits.filter((h) => h.frequency === 'daily');
  const todayLogs = habitLogs.filter((l) => l.date === TODAY);
  const completedCount = dailyHabits.filter((h) =>
    todayLogs.some((l) => l.habitId === h.id && l.completed),
  ).length;
  const progressPct =
    dailyHabits.length > 0 ? (completedCount / dailyHabits.length) * 100 : 0;

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setShowSkeleton(true);
    setTimeout(() => {
      setRefreshing(false);
      setShowSkeleton(false);
    }, 1000);
  }, []);

  const renderItem = useCallback(
    ({ item, index }: ListRenderItemInfo<Habit>) => {
      const isCompleted = todayLogs.some((l) => l.habitId === item.id && l.completed);
      const streak = getStreak(item.id, habitLogs);
      return (
        <HabitCard
          habit={item}
          isCompleted={isCompleted}
          streak={streak}
          onToggle={() => toggleHabitLog(item.id, TODAY)}
          index={index}
        />
      );
    },
    [todayLogs, habitLogs, toggleHabitLog],
  );

  const getItemLayout = useCallback(
    (_: ArrayLike<Habit> | null | undefined, index: number) => ({
      length: 76,
      offset: (76 + 12) * index,
      index,
    }),
    [],
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Today's Habits</Text>
          <Text style={styles.headerSub}>{format(new Date(), 'EEEE, MMMM d')}</Text>
        </View>
        <View style={[styles.countBadge, { backgroundColor: `${ACCENT}22` }]}>
          <Text style={[styles.countBadgeText, { color: ACCENT }]}>
            {completedCount}/{dailyHabits.length}
          </Text>
        </View>
      </View>

      {showSkeleton ? (
        <View style={styles.listContent}>
          {[0, 1, 2, 3, 4].map((i) => (
            <SkeletonCard key={i} index={i} />
          ))}
        </View>
      ) : (
        <FlatList<Habit>
          data={habits}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          getItemLayout={getItemLayout}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={ACCENT}
            />
          }
          ListFooterComponent={
            <>
              <WeeklyStrip habits={habits} logs={habitLogs} />
              <View style={styles.summaryCard}>
                <Text style={styles.summaryText}>
                  <Text style={{ color: ACCENT, fontWeight: Typography.weights.bold }}>
                    {completedCount}
                  </Text>
                  <Text style={{ color: Colors.text.secondary }}>
                    /{dailyHabits.length} habits done today
                  </Text>
                </Text>
                <ProgressBar
                  progress={progressPct}
                  color={ACCENT}
                  showLabel
                  style={styles.progressBarGap}
                />
              </View>
            </>
          }
        />
      )}
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.md,
  },
  headerTitle: {
    fontSize: Typography.sizes.xxl,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
  },
  headerSub: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  countBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  countBadgeText: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.bold,
  },
  listContent: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 120,
  },
  habitCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
    height: 76,
    ...Shadows.sm,
  },
  habitIconWrap: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitInfo: { flex: 1 },
  habitName: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.text.primary,
  },
  habitDesc: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  streakBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.sm,
  },
  streakText: { fontSize: Typography.sizes.sm, color: Colors.text.secondary },
  checkCircle: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.full,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Weekly strip
  weeklyStrip: {
    marginTop: Spacing.md,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.sm,
  },
  sectionLabel: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semibold,
    color: Colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: Spacing.sm,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  weekDayCol: { alignItems: 'center', gap: Spacing.xs },
  dayLabel: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.tertiary,
    fontWeight: Typography.weights.medium,
  },
  dayDot: {
    width: 28,
    height: 28,
    borderRadius: BorderRadius.full,
  },
  summaryCard: {
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.sm,
  },
  summaryText: { fontSize: Typography.sizes.md },
  progressBarGap: { marginTop: Spacing.sm },
  // Skeleton
  skeletonIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.border,
  },
  skeletonLine: {
    height: 12,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.border,
  },
  skeletonCircle: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.border,
  },
});

