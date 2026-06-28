import React, { useEffect, useMemo, useState } from 'react';
import {
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Reanimated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { format } from 'date-fns';

import { Colors, Spacing, BorderRadius, Typography, Shadows } from '@/constants/theme';
import { useAppStore } from '@/store';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';

const { width: SW } = Dimensions.get('window');

// ─── Constants ────────────────────────────────────────────────────────────────

const CALORIE_GOAL = 2200;
const TODAY = format(new Date(), 'yyyy-MM-dd');

const SPLIT_NAMES = [
  'Push Day A', 'Pull Day A', 'Leg Day',
  'Push Day B', 'Pull Day B', 'Full Body', 'Rest Day',
];

const QUOTES = [
  { text: 'You have power over your mind — not outside events. Realise this, and you will find strength.', author: 'Marcus Aurelius' },
  { text: 'Waste no more time arguing what a good man should be. Be one.', author: 'Marcus Aurelius' },
  { text: 'The impediment to action advances action. What stands in the way becomes the way.', author: 'Marcus Aurelius' },
  { text: 'We suffer more in imagination than in reality.', author: 'Seneca' },
  { text: 'Luck is what happens when preparation meets opportunity.', author: 'Seneca' },
  { text: 'He who fears death will never do anything worthy of a man who lives.', author: 'Seneca' },
  { text: 'First say to yourself what you would be; and then do what you have to do.', author: 'Epictetus' },
  { text: 'Men are disturbed not by the things which happen, but by their opinions about things.', author: 'Epictetus' },
  { text: 'The successful warrior is the average man with laser-like focus.', author: 'Bruce Lee' },
  { text: 'Discipline is the bridge between goals and accomplishment.', author: 'Jim Rohn' },
  { text: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.', author: 'Aristotle' },
  { text: 'It does not matter how slowly you go as long as you do not stop.', author: 'Confucius' },
  { text: 'Success is the sum of small efforts repeated day in and day out.', author: 'Robert Collier' },
  { text: 'Hard choices, easy life. Easy choices, hard life.', author: 'Jerzy Gregorek' },
  { text: 'The only way out is through.', author: 'Robert Frost' },
  { text: 'Pain is temporary. Quitting lasts forever.', author: 'Lance Armstrong' },
  { text: 'Motivation gets you going, but discipline keeps you growing.', author: 'John C. Maxwell' },
  { text: 'Do the hard jobs first. The easy jobs will take care of themselves.', author: 'Dale Carnegie' },
  { text: 'What you get by achieving your goals is not as important as what you become.', author: 'Henry David Thoreau' },
  { text: 'Suffer the pain of discipline or suffer the pain of regret.', author: 'Jim Rohn' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function fmtINR(n: number): string {
  return `₹${n.toLocaleString('en-IN')}`;
}

// ─── HomeSkeleton ──────────────────────────────────────────────────────────────

const HomeSkeleton: React.FC = () => (
  <View style={{ flex: 1, paddingHorizontal: Spacing.md }}>
    {/* Header */}
    <View style={{ marginTop: Spacing.md, gap: 8 }}>
      <Skeleton width={220} height={30} />
      <Skeleton width={160} height={16} />
    </View>
    {/* Snapshot row */}
    <View style={{ flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.lg }}>
      {[...Array(4)].map((_, i) => (
        <Skeleton key={i} width={90} height={90} borderRadius={BorderRadius.xl} />
      ))}
    </View>
    {/* Habit strip */}
    <View style={{ marginTop: Spacing.lg, gap: Spacing.sm }}>
      <Skeleton width={140} height={18} />
      <View style={{ flexDirection: 'row', gap: Spacing.md, marginTop: 4 }}>
        {[...Array(4)].map((_, i) => (
          <View key={i} style={{ alignItems: 'center', gap: 6 }}>
            <Skeleton width={56} height={56} borderRadius={28} />
            <Skeleton width={50} height={10} />
          </View>
        ))}
      </View>
    </View>
    {/* Goal cards */}
    <View style={{ marginTop: Spacing.lg, gap: Spacing.sm }}>
      <Skeleton width={140} height={18} />
      <Skeleton height={80} borderRadius={BorderRadius.xl} style={{ marginTop: 4 }} />
      <Skeleton height={80} borderRadius={BorderRadius.xl} />
    </View>
    {/* Transactions */}
    <View style={{ marginTop: Spacing.lg, gap: Spacing.sm }}>
      <Skeleton width={120} height={18} />
      {[...Array(3)].map((_, i) => (
        <Skeleton key={i} height={52} borderRadius={BorderRadius.md} />
      ))}
    </View>
  </View>
);

// ─── SnapshotCard ─────────────────────────────────────────────────────────────

interface SnapshotCardProps {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  color: string;
  stat: string;
  label: string;
  route: string;
  index: number;
}

const SnapshotCard: React.FC<SnapshotCardProps> = ({ icon, color, stat, label, route, index }) => {
  const router = useRouter();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Reanimated.View entering={FadeInDown.delay(120 + index * 60).duration(400)}>
      <TouchableOpacity
        onPressIn={() => { scale.value = withSpring(0.93, { damping: 12 }); }}
        onPressOut={() => { scale.value = withSpring(1, { damping: 12 }); }}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.navigate(route as any);
        }}
        activeOpacity={1}
      >
        <Reanimated.View style={[styles.snapshotCard, animStyle]}>
          <View style={[styles.snapshotIconWrap, { backgroundColor: `${color}22` }]}>
            <Ionicons name={icon} size={20} color={color} />
          </View>
          <Text style={styles.snapshotStat} numberOfLines={1}>{stat}</Text>
          <Text style={styles.snapshotLabel} numberOfLines={1}>{label}</Text>
        </Reanimated.View>
      </TouchableOpacity>
    </Reanimated.View>
  );
};

// ─── HabitCircle ──────────────────────────────────────────────────────────────

interface HabitCircleProps {
  name: string;
  icon: string;
  color: string;
  done: boolean;
  onToggle: () => void;
  index: number;
}

const HabitCircle: React.FC<HabitCircleProps> = ({ name, icon, color, done, onToggle, index }) => {
  const scale = useSharedValue(1);

  const handlePress = () => {
    scale.value = withSequence(
      withSpring(0.82, { damping: 8, stiffness: 300 }),
      withSpring(1, { damping: 12 }),
    );
    Haptics.impactAsync(done ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium);
    onToggle();
  };

  const circleStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Reanimated.View
      entering={FadeInDown.delay(300 + index * 60).duration(400)}
      style={{ alignItems: 'center', gap: 6 }}
    >
      <TouchableOpacity onPress={handlePress} activeOpacity={1}>
        <Reanimated.View style={[
          styles.habitCircle,
          { backgroundColor: done ? color : 'transparent', borderColor: color },
          circleStyle,
        ]}>
          <Ionicons
            name={icon as React.ComponentProps<typeof Ionicons>['name']}
            size={20}
            color={done ? '#FFF' : color}
          />
        </Reanimated.View>
      </TouchableOpacity>
      <Text style={styles.habitCircleName} numberOfLines={1}>{name}</Text>
    </Reanimated.View>
  );
};

// ─── GoalCard ─────────────────────────────────────────────────────────────────

const CATEGORY_COLORS: Record<string, string> = {
  Tech: Colors.modules.goals,
  Finance: Colors.modules.money,
  Fitness: Colors.modules.gym,
  Health: Colors.modules.food,
  Personal: Colors.modules.routine,
  Travel: Colors.modules.notes,
};

interface GoalCardProps {
  title: string;
  category: string;
  progress: number;
  targetDate: string;
  index: number;
}

const GoalCard: React.FC<GoalCardProps> = ({ title, category, progress, targetDate, index }) => {
  const color = CATEGORY_COLORS[category] ?? Colors.primary;
  const daysLeft = Math.max(0, Math.ceil(
    (new Date(targetDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  ));

  return (
    <Reanimated.View
      entering={FadeInDown.delay(400 + index * 80).duration(400)}
      style={[styles.goalCard, { borderLeftColor: color }]}
    >
      <View style={styles.goalCardTop}>
        <Text style={styles.goalTitle} numberOfLines={1}>{title}</Text>
        <View style={[styles.goalCatBadge, { backgroundColor: `${color}22` }]}>
          <Text style={[styles.goalCatText, { color }]}>{category}</Text>
        </View>
      </View>
      <ProgressBar progress={progress} color={color} showLabel delay={500 + index * 80} style={{ marginTop: Spacing.xs }} />
      <Text style={styles.goalDays}>{daysLeft} days left · {progress}% done</Text>
    </Reanimated.View>
  );
};

// ─── TransactionRow ───────────────────────────────────────────────────────────

interface TxnRowProps {
  description: string;
  category: string;
  amount: number;
  type: 'income' | 'expense';
  date: string;
  index: number;
}

const TransactionRow: React.FC<TxnRowProps> = ({ description, category, amount, type, date, index }) => {
  const isIncome = type === 'income';
  const color = isIncome ? Colors.modules.money : '#EF4444';

  return (
    <Reanimated.View
      entering={FadeInDown.delay(550 + index * 60).duration(400)}
      style={styles.txnRow}
    >
      <View style={[styles.txnIcon, { backgroundColor: isIncome ? `${Colors.modules.money}22` : '#EF444422' }]}>
        <Ionicons name={isIncome ? 'arrow-down' : 'arrow-up'} size={14} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.txnDesc} numberOfLines={1}>{description}</Text>
        <Text style={styles.txnCat}>{category} · {date}</Text>
      </View>
      <Text style={[styles.txnAmount, { color }]}>
        {isIncome ? '+' : '-'}{fmtINR(amount)}
      </Text>
    </Reanimated.View>
  );
};

// ─── QuoteCard ────────────────────────────────────────────────────────────────

const QuoteCard: React.FC = () => {
  const q = QUOTES[new Date().getDate() % QUOTES.length];
  return (
    <Reanimated.View entering={FadeInDown.delay(700).duration(500)} style={styles.quoteCard}>
      <View style={[styles.quoteAccent, { backgroundColor: Colors.primary }]} />
      <View style={{ flex: 1 }}>
        <Text style={styles.quoteLabel}>DAILY WISDOM</Text>
        <Text style={styles.quoteText}>"{q.text}"</Text>
        <Text style={styles.quoteAuthor}>— {q.author}</Text>
      </View>
    </Reanimated.View>
  );
};

// ─── SectionHeader ────────────────────────────────────────────────────────────

const SectionHeader: React.FC<{ title: string; linkLabel?: string; onLink?: () => void }> = ({
  title, linkLabel, onLink,
}) => (
  <View style={styles.sectionHeader}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {linkLabel && (
      <TouchableOpacity onPress={onLink} hitSlop={8}>
        <Text style={styles.sectionLink}>{linkLabel}</Text>
      </TouchableOpacity>
    )}
  </View>
);

// ─── HomeScreen ───────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const router = useRouter();
  const {
    transactions, meals, notes, goals, habits, habitLogs,
    toggleHabitLog, workoutHistory, currentWorkout,
  } = useAppStore();

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 800);
    return () => clearTimeout(t);
  }, []);

  // ── Derived stats ────────────────────────────────────────────────────────────
  const todayExpenses = useMemo(
    () => transactions.filter((t) => t.date === TODAY && t.type === 'expense').reduce((s, t) => s + t.amount, 0),
    [transactions],
  );
  const todayCalories = useMemo(
    () => meals.filter((m) => m.date === TODAY).reduce((s, m) => s + m.calories, 0),
    [meals],
  );
  const dailyHabits = useMemo(() => habits.filter((h) => h.frequency === 'daily'), [habits]);
  const todayLogs = useMemo(() => habitLogs.filter((l) => l.date === TODAY), [habitLogs]);
  const doneCount = todayLogs.filter((l) => l.completed).length;
  const activeGoals = useMemo(() => goals.filter((g) => !g.completed).slice(0, 3), [goals]);
  const recentTxns = useMemo(
    () => [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3),
    [transactions],
  );

  const todaySplit = SPLIT_NAMES[new Date().getDay() % SPLIT_NAMES.length];
  const gymStat = useMemo(() => {
    if (currentWorkout?.isActive) {
      const sets = currentWorkout.exercises.reduce(
        (sum, ex) => sum + ex.sets.filter((s) => s.completed).length, 0,
      );
      return `${currentWorkout.name} · ${sets} sets`;
    }
    const wh = workoutHistory.find((w) => w.date === TODAY);
    if (wh) {
      const sets = wh.exercises.reduce(
        (sum, ex) => sum + ex.sets.filter((s) => s.completed).length, 0,
      );
      return `${wh.name} · ${sets} sets`;
    }
    return `${todaySplit} · Not started`;
  }, [currentWorkout, workoutHistory, todaySplit]);

  const SNAPSHOT = [
    { icon: 'wallet'         as const, color: Colors.modules.money,   stat: `${fmtINR(todayExpenses)} spent`,       label: 'Money',   route: '/money'   },
    { icon: 'barbell'        as const, color: Colors.modules.gym,     stat: gymStat,                                label: 'Gym',     route: '/gym'     },
    { icon: 'nutrition'      as const, color: Colors.modules.food,    stat: `${todayCalories} / ${CALORIE_GOAL}`,   label: 'Food',    route: '/food'    },
    { icon: 'document-text'  as const, color: Colors.modules.notes,   stat: `${notes.length} notes`,               label: 'Notes',   route: '/notes'   },
    { icon: 'trophy'         as const, color: Colors.modules.goals,   stat: `${activeGoals.length} active`,        label: 'Goals',   route: '/goals'   },
    { icon: 'repeat'         as const, color: Colors.modules.routine, stat: `${doneCount}/${dailyHabits.length} done`, label: 'Routine', route: '/routine' },
  ];

  const isHabitDone = (habitId: string) =>
    todayLogs.find((l) => l.habitId === habitId)?.completed ?? false;

  const handleHabitToggle = (habitId: string) => {
    const wasDone = isHabitDone(habitId);
    toggleHabitLog(habitId, TODAY);
    // Success haptic when all habits complete
    const newDone = doneCount + (wasDone ? -1 : 1);
    if (!wasDone && newDone === dailyHabits.length) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <HomeSkeleton />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* ── Header ──────────────────────────────────────────────────────── */}
        <Reanimated.View entering={FadeInDown.delay(0).duration(400)} style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>{getGreeting()}, Abhijith</Text>
            <Text style={styles.dateLabel}>
              {format(new Date(), 'EEEE, MMMM d')}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.bellBtn}
            onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
          >
            <Ionicons name="notifications-outline" size={24} color={Colors.text.secondary} />
          </TouchableOpacity>
        </Reanimated.View>

        {/* ── Today's Snapshot ─────────────────────────────────────────────── */}
        <Reanimated.View entering={FadeInDown.delay(80).duration(400)}>
          <SectionHeader title="Today's Snapshot" />
        </Reanimated.View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.snapshotRow}
        >
          {SNAPSHOT.map((card, i) => (
            <SnapshotCard key={card.label} {...card} index={i} />
          ))}
        </ScrollView>

        {/* ── Habits Strip ─────────────────────────────────────────────────── */}
        <Reanimated.View entering={FadeInDown.delay(250).duration(400)}>
          <SectionHeader
            title="Today's Habits"
            linkLabel="See all →"
            onLink={() => router.navigate('/routine' as any)}
          />
        </Reanimated.View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.habitRow}
        >
          {dailyHabits.length === 0 ? (
            <View style={styles.habitEmpty}>
              <Ionicons name="checkmark-circle-outline" size={32} color={Colors.text.tertiary} />
              <Text style={styles.habitEmptyText}>No daily habits yet</Text>
            </View>
          ) : (
            dailyHabits.map((h, i) => (
              <HabitCircle
                key={h.id}
                name={h.name}
                icon={h.icon}
                color={h.color}
                done={isHabitDone(h.id)}
                onToggle={() => handleHabitToggle(h.id)}
                index={i}
              />
            ))
          )}
        </ScrollView>

        {/* ── Active Goals ─────────────────────────────────────────────────── */}
        <Reanimated.View entering={FadeInDown.delay(380).duration(400)}>
          <SectionHeader
            title="Goals in Progress"
            linkLabel="See all →"
            onLink={() => router.navigate('/goals' as any)}
          />
        </Reanimated.View>
        {activeGoals.length === 0 ? (
          <Reanimated.View entering={FadeInDown.delay(420).duration(400)} style={styles.emptyCard}>
            <Ionicons name="trophy-outline" size={32} color={Colors.text.tertiary} />
            <Text style={styles.emptyCardText}>No active goals</Text>
            <TouchableOpacity onPress={() => router.navigate('/goals' as any)}>
              <Text style={styles.emptyCardCta}>Set your first goal →</Text>
            </TouchableOpacity>
          </Reanimated.View>
        ) : (
          activeGoals.map((g, i) => (
            <GoalCard
              key={g.id}
              title={g.title}
              category={g.category}
              progress={g.progress}
              targetDate={g.targetDate}
              index={i}
            />
          ))
        )}

        {/* ── Recent Transactions ───────────────────────────────────────────── */}
        <Reanimated.View entering={FadeInDown.delay(520).duration(400)}>
          <SectionHeader
            title="Money · Recent"
            linkLabel="See all →"
            onLink={() => router.navigate('/money' as any)}
          />
        </Reanimated.View>
        {recentTxns.length === 0 ? (
          <Reanimated.View entering={FadeInDown.delay(560).duration(400)} style={styles.emptyCard}>
            <Ionicons name="wallet-outline" size={32} color={Colors.text.tertiary} />
            <Text style={styles.emptyCardText}>No transactions yet</Text>
          </Reanimated.View>
        ) : (
          <View style={styles.txnList}>
            {recentTxns.map((t, i) => (
              <TransactionRow
                key={t.id}
                description={t.description}
                category={t.category}
                amount={t.amount}
                type={t.type}
                date={format(new Date(t.date + 'T00:00:00'), 'MMM d')}
                index={i}
              />
            ))}
          </View>
        )}

        {/* ── Daily Quote ───────────────────────────────────────────────────── */}
        <QuoteCard />

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { paddingBottom: 24 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.md,
  },
  greeting: {
    fontSize: Typography.sizes.xxl,
    fontWeight: Typography.weights.heavy,
    color: Colors.text.primary,
    letterSpacing: -0.5,
  },
  dateLabel: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },

  // Section header
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
    marginTop: Spacing.md,
  },
  sectionTitle: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.text.primary,
  },
  sectionLink: {
    fontSize: Typography.sizes.sm,
    color: Colors.primary,
    fontWeight: Typography.weights.medium,
  },

  // Snapshot row
  snapshotRow: {
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  snapshotCard: {
    width: 100,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.sm,
    alignItems: 'flex-start',
    gap: 6,
    ...Shadows.sm,
  },
  snapshotIconWrap: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  snapshotStat: {
    fontSize: 11,
    fontWeight: Typography.weights.semibold,
    color: Colors.text.primary,
    lineHeight: 14,
  },
  snapshotLabel: {
    fontSize: 10,
    color: Colors.text.tertiary,
    fontWeight: Typography.weights.medium,
  },

  // Habit strip
  habitRow: {
    paddingHorizontal: Spacing.md,
    gap: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  habitCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitCircleName: {
    fontSize: 10,
    color: Colors.text.secondary,
    fontWeight: Typography.weights.medium,
    maxWidth: 60,
    textAlign: 'center',
  },
  habitEmpty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  habitEmptyText: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.tertiary,
  },

  // Goal cards
  goalCard: {
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 3,
    padding: Spacing.md,
    ...Shadows.sm,
  },
  goalCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  goalTitle: {
    flex: 1,
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.text.primary,
  },
  goalCatBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
  },
  goalCatText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.medium,
  },
  goalDays: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.tertiary,
    marginTop: 6,
  },

  // Empty state card
  emptyCard: {
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  emptyCardText: {
    fontSize: Typography.sizes.md,
    color: Colors.text.secondary,
  },
  emptyCardCta: {
    fontSize: Typography.sizes.sm,
    color: Colors.primary,
    fontWeight: Typography.weights.medium,
  },

  // Transaction list
  txnList: {
    marginHorizontal: Spacing.md,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    marginBottom: Spacing.sm,
    ...Shadows.sm,
  },
  txnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    gap: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  txnIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txnDesc: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.medium,
    color: Colors.text.primary,
  },
  txnCat: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.tertiary,
    marginTop: 1,
  },
  txnAmount: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
  },

  // Quote card
  quoteCard: {
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    flexDirection: 'row',
    gap: Spacing.md,
    ...Shadows.sm,
  },
  quoteAccent: {
    width: 3,
    borderRadius: 2,
    alignSelf: 'stretch',
  },
  quoteLabel: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semibold,
    color: Colors.primary,
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  quoteText: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.primary,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  quoteAuthor: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.tertiary,
    marginTop: 6,
    fontWeight: Typography.weights.medium,
  },
});

