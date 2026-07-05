import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
  ListRenderItemInfo,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withTiming,
  withRepeat,
  withSequence,
  interpolate,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { format, differenceInDays } from 'date-fns';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';
import { useAppStore } from '@/store';
import { Goal } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';

const ACCENT = Colors.modules.goals;

const CATEGORY_COLORS: Record<string, string> = {
  Tech: Colors.modules.goals,
  Fitness: Colors.modules.gym,
  Finance: Colors.modules.money,
  Learning: Colors.modules.notes,
  Travel: Colors.modules.food,
  Personal: Colors.modules.routine,
  Health: Colors.modules.gym,
};

function getDeadlineInfo(targetDate: string): { label: string; urgent: boolean } {
  const days = differenceInDays(new Date(targetDate), new Date());
  if (days < 0) return { label: 'Overdue', urgent: true };
  if (days === 0) return { label: 'Due today', urgent: true };
  if (days <= 14) return { label: `${days}d left`, urgent: true };
  return { label: format(new Date(targetDate), 'MMM d, yyyy'), urgent: false };
}

function formatDateInput(value: Date): string {
  return format(value, 'yyyy-MM-dd');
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
    <Animated.View style={[styles.goalCard, style, { gap: Spacing.sm }]}>
      <View style={[styles.skeletonLine, { width: '70%', height: 16 }]} />
      <View style={[styles.skeletonLine, { width: '28%', height: 12 }]} />
      <View style={[styles.skeletonLine, { width: '100%', height: 6, borderRadius: BorderRadius.full }]} />
    </Animated.View>
  );
};

// ─── GoalCard ─────────────────────────────────────────────────────────────────

interface GoalCardProps {
  goal: Goal;
  index: number;
  onComplete: () => void;
}

const GoalCard: React.FC<GoalCardProps> = ({ goal, index, onComplete }) => {
  const enterAnim = useSharedValue(0);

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

  const catColor = CATEGORY_COLORS[goal.category] ?? Colors.primary;
  const { label: deadlineLabel, urgent } = getDeadlineInfo(goal.targetDate);
  const completedMilestones = goal.milestones.filter((m) => m.completed).length;

  return (
    <Animated.View style={[styles.goalCard, containerStyle]}>
      {/* Title row */}
      <View style={styles.goalTopRow}>
        <Text style={styles.goalTitle} numberOfLines={1}>
          {goal.title}
        </Text>
        <Badge label={goal.category} color={catColor} />
      </View>

      {/* Progress meta */}
      <View style={styles.goalMeta}>
        <Text style={[styles.progressPct, { color: catColor }]}>{goal.progress}%</Text>
        <Text style={styles.milestonesText}>
          {completedMilestones}/{goal.milestones.length} milestones
        </Text>
      </View>

      <ProgressBar
        progress={goal.progress}
        color={catColor}
        springAnimation
        delay={index * 50 + 150}
        style={styles.progressBar}
      />

      {/* Footer row */}
      <View style={styles.goalFooter}>
        <View style={styles.deadlineRow}>
          <Ionicons
            name="calendar-outline"
            size={12}
            color={urgent ? Colors.modules.food : Colors.text.tertiary}
          />
          <Text
            style={[
              styles.deadlineText,
              { color: urgent ? Colors.modules.food : Colors.text.tertiary },
            ]}
          >
            {deadlineLabel}
          </Text>
        </View>
        <TouchableOpacity onPress={onComplete} activeOpacity={0.7} hitSlop={10}>
          <Ionicons name="checkmark-circle-outline" size={22} color={catColor} />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

// ─── CompletedSection ─────────────────────────────────────────────────────────

const COMPLETED_ITEM_H = 72;

interface CompletedSectionProps {
  goals: Goal[];
}

const CompletedSection: React.FC<CompletedSectionProps> = ({ goals }) => {
  const [expanded, setExpanded] = useState(false);
  const expandAnim = useSharedValue(0);

  const toggle = () => {
    const next = !expanded;
    setExpanded(next);
    expandAnim.value = withSpring(next ? 1 : 0, { damping: 18, stiffness: 150 });
  };

  const contentStyle = useAnimatedStyle(() => ({
    height: interpolate(
      expandAnim.value,
      [0, 1],
      [0, goals.length * COMPLETED_ITEM_H + Spacing.sm],
    ),
    opacity: expandAnim.value,
  }));

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${interpolate(expandAnim.value, [0, 1], [0, 180])}deg` },
    ],
  }));

  if (goals.length === 0) return null;

  return (
    <View style={styles.completedSection}>
      <TouchableOpacity style={styles.completedHeader} onPress={toggle} activeOpacity={0.7}>
        <Text style={styles.completedTitle}>Completed ({goals.length})</Text>
        <Animated.View style={chevronStyle}>
          <Ionicons name="chevron-down" size={16} color={Colors.text.secondary} />
        </Animated.View>
      </TouchableOpacity>

      <Animated.View style={[{ overflow: 'hidden' }, contentStyle]}>
        {goals.map((goal) => {
          const color = CATEGORY_COLORS[goal.category] ?? Colors.primary;
          return (
            <View key={goal.id} style={[styles.completedCard, { borderLeftColor: color }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.completedTitle} numberOfLines={1}>
                  {goal.title}
                </Text>
                <Badge label={goal.category} color={color} style={{ marginTop: 4 }} />
              </View>
              <Ionicons name="checkmark-circle" size={22} color={color} />
            </View>
          );
        })}
      </Animated.View>
    </View>
  );
};

// ─── EmptyState ───────────────────────────────────────────────────────────────

const EmptyState: React.FC = () => (
  <View style={styles.emptyState}>
    <Ionicons name="trophy-outline" size={64} color={Colors.text.tertiary} />
    <Text style={styles.emptyTitle}>No goals yet</Text>
    <Text style={styles.emptySub}>Tap + to add your first goal</Text>
  </View>
);

interface GoalComposerProps {
  visible: boolean;
  onClose: () => void;
  onCreate: (goal: Goal) => Promise<void>;
}

const GoalComposer: React.FC<GoalComposerProps> = ({ visible, onClose, onCreate }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Personal');
  const [targetDate, setTargetDate] = useState(formatDateInput(new Date(Date.now() + 1000 * 60 * 60 * 24 * 30)));
  const [progress, setProgress] = useState('0');

  const resetAndClose = () => {
    setTitle('');
    setDescription('');
    setCategory('Personal');
    setTargetDate(formatDateInput(new Date(Date.now() + 1000 * 60 * 60 * 24 * 30)));
    setProgress('0');
    onClose();
  };

  const handleCreate = async () => {
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    const trimmedCategory = category.trim();
    const trimmedTargetDate = targetDate.trim();
    const parsedProgress = Number(progress);

    if (!trimmedTitle || !trimmedDescription || !trimmedCategory || !trimmedTargetDate) {
      Alert.alert('Missing info', 'Title, description, category, and target date are required.');
      return;
    }

    if (Number.isNaN(parsedProgress) || parsedProgress < 0 || parsedProgress > 100) {
      Alert.alert('Invalid progress', 'Progress must be between 0 and 100.');
      return;
    }

    await onCreate({
      id: `g_${Date.now()}`,
      title: trimmedTitle,
      description: trimmedDescription,
      targetDate: trimmedTargetDate,
      progress: parsedProgress,
      category: trimmedCategory,
      completed: parsedProgress >= 100,
      milestones: [],
    });

    resetAndClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={resetAndClose}>
      <View style={styles.modalOverlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalShell}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>New Goal</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="Title"
              placeholderTextColor={Colors.text.tertiary}
            />
            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder="Description"
              placeholderTextColor={Colors.text.tertiary}
              multiline
            />
            <TextInput
              style={styles.input}
              value={category}
              onChangeText={setCategory}
              placeholder="Category"
              placeholderTextColor={Colors.text.tertiary}
            />
            <TextInput
              style={styles.input}
              value={targetDate}
              onChangeText={setTargetDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={Colors.text.tertiary}
            />
            <TextInput
              style={styles.input}
              value={progress}
              onChangeText={setProgress}
              placeholder="Progress 0-100"
              placeholderTextColor={Colors.text.tertiary}
              keyboardType="number-pad"
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.secondaryBtn} onPress={resetAndClose}>
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.primaryBtn} onPress={handleCreate}>
                <Text style={styles.primaryBtnText}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function GoalsScreen() {
  const { goals, toggleGoalComplete, addGoal } = useAppStore();
  const [refreshing, setRefreshing] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [showComposer, setShowComposer] = useState(false);

  const activeGoals = goals.filter((g) => !g.completed);
  const completedGoals = goals.filter((g) => g.completed);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setShowSkeleton(true);
    setTimeout(() => {
      setRefreshing(false);
      setShowSkeleton(false);
    }, 1000);
  }, []);

  const renderItem = useCallback(
    ({ item, index }: ListRenderItemInfo<Goal>) => (
      <GoalCard
        goal={item}
        index={index}
        onComplete={() => toggleGoalComplete(item.id)}
      />
    ),
    [toggleGoalComplete],
  );

  const getItemLayout = useCallback(
    (_: ArrayLike<Goal> | null | undefined, index: number) => ({
      length: 126,
      offset: (126 + 12) * index,
      index,
    }),
    [],
  );

  const isEmpty = activeGoals.length === 0 && completedGoals.length === 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <GoalComposer
        visible={showComposer}
        onClose={() => setShowComposer(false)}
        onCreate={addGoal}
      />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Goals</Text>
        <View style={[styles.activeBadge, { backgroundColor: `${ACCENT}22` }]}>
          <Text style={[styles.activeBadgeText, { color: ACCENT }]}>
            {activeGoals.length} active
          </Text>
        </View>
      </View>

      {showSkeleton ? (
        <View style={styles.listContent}>
          {[0, 1, 2, 3].map((i) => (
            <SkeletonCard key={i} index={i} />
          ))}
        </View>
      ) : isEmpty ? (
        <EmptyState />
      ) : (
        <FlatList<Goal>
          data={activeGoals}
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
          ListEmptyComponent={completedGoals.length > 0 ? null : <EmptyState />}
          ListFooterComponent={<CompletedSection goals={completedGoals} />}
        />
      )}

      {/* FAB */}
      <TouchableOpacity style={styles.fab} activeOpacity={0.85} onPress={() => setShowComposer(true)}>
        <Ionicons name="add" size={28} color={Colors.text.primary} />
      </TouchableOpacity>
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
  activeBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  activeBadgeText: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.semibold },
  listContent: { paddingHorizontal: Spacing.md, paddingBottom: 120 },
  goalCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    height: 126,
    justifyContent: 'space-between',
    ...Shadows.sm,
  },
  goalTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  goalTitle: {
    flex: 1,
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.text.primary,
  },
  goalMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressPct: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.bold },
  milestonesText: { fontSize: Typography.sizes.xs, color: Colors.text.tertiary },
  progressBar: {},
  goalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  deadlineRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  deadlineText: { fontSize: Typography.sizes.xs },
  // Completed section
  completedSection: {
    marginTop: Spacing.sm,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    marginBottom: Spacing.md,
  },
  completedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
  },
  completedTitle: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.text.secondary,
  },
  completedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderLeftWidth: 3,
    height: COMPLETED_ITEM_H,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.sm,
  },
  // Empty state
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.sm },
  emptyTitle: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.semibold,
    color: Colors.text.secondary,
  },
  emptySub: { fontSize: Typography.sizes.md, color: Colors.text.tertiary },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(7, 10, 20, 0.62)',
    justifyContent: 'center',
    padding: Spacing.md,
  },
  modalShell: { width: '100%' },
  modalCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
    ...Shadows.lg,
  },
  modalTitle: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
  },
  input: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    color: Colors.text.primary,
  },
  textArea: {
    minHeight: 88,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  secondaryBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  secondaryBtnText: {
    color: Colors.text.secondary,
    fontWeight: Typography.weights.semibold,
  },
  primaryBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primary,
  },
  primaryBtnText: {
    color: Colors.text.primary,
    fontWeight: Typography.weights.semibold,
  },
  // FAB
  fab: {
    position: 'absolute',
    bottom: 100,
    right: Spacing.lg,
    width: 56,
    height: 56,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.lg,
  },
  // Skeleton
  skeletonLine: {
    height: 12,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.border,
  },
});

