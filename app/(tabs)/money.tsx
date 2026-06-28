import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  RefreshControl,
  SectionList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  interpolate,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { BarChart } from 'react-native-gifted-charts';
import { barDataItem } from 'gifted-charts-core';
import { Controller, useForm } from 'react-hook-form';
import { format, subDays } from 'date-fns';

import { Colors, Spacing, BorderRadius, Typography, Shadows } from '@/constants/theme';
import { useAppStore } from '@/store';
import { Transaction } from '@/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_WIDTH = SCREEN_WIDTH - 64;
const ACCENT = Colors.modules.money;
const REVEAL_WIDTH = 76;

// ─── Category config ──────────────────────────────────────────────────────────

const CATEGORY_EMOJI: Record<string, string> = {
  Salary: '💼',
  Groceries: '🛒',
  Transport: '🚕',
  Freelance: '💻',
  Shopping: '🛍️',
  Entertainment: '🎬',
  Subscriptions: '📱',
  Dining: '🍽️',
  Fitness: '💪',
  Savings: '🏦',
  Utilities: '⚡',
  Health: '💊',
  Other: '📦',
};

const FORM_CATEGORIES = [
  { label: 'Food', emoji: '🛒', value: 'Groceries' },
  { label: 'Transport', emoji: '🚕', value: 'Transport' },
  { label: 'Shopping', emoji: '🛍️', value: 'Shopping' },
  { label: 'Health', emoji: '💊', value: 'Health' },
  { label: 'Entertainment', emoji: '🎬', value: 'Entertainment' },
  { label: 'Salary', emoji: '💼', value: 'Salary' },
  { label: 'Fitness', emoji: '💪', value: 'Fitness' },
  { label: 'Utilities', emoji: '⚡', value: 'Utilities' },
  { label: 'Other', emoji: '📦', value: 'Other' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getDateHeader(dateStr: string): string {
  const today = format(new Date(), 'yyyy-MM-dd');
  const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');
  if (dateStr === today) return 'Today';
  if (dateStr === yesterday) return 'Yesterday';
  return format(new Date(dateStr + 'T00:00:00'), 'MMMM d');
}

// ─── AnimatedBalance ──────────────────────────────────────────────────────────

interface AnimatedBalanceProps {
  value: number;
  style?: object;
  prefix?: string;
}

const AnimatedBalance: React.FC<AnimatedBalanceProps> = ({ value, style, prefix = '$' }) => {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let current = 0;
    const step = value / 60;
    const timer = setInterval(() => {
      current = Math.min(current + step, value);
      setDisplay(Math.round(current));
      if (current >= value) clearInterval(timer);
    }, 16);
    return () => clearInterval(timer);
  }, [value]);

  return <Text style={style}>{prefix}{display.toLocaleString()}</Text>;
};

// ─── StatPill ─────────────────────────────────────────────────────────────────

interface StatPillProps {
  label: string;
  value: number;
  color: string;
  suffix?: string;
}

const StatPill: React.FC<StatPillProps> = ({ label, value, color, suffix = '' }) => (
  <View style={[styles.statPill, { borderColor: `${color}44` }]}>
    <Text style={[styles.statValue, { color }]}>
      {suffix ? `${value}${suffix}` : `$${value.toLocaleString()}`}
    </Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

// ─── SummaryCard ──────────────────────────────────────────────────────────────

interface SummaryCardProps {
  income: number;
  expenses: number;
  balance: number;
  savingsRate: number;
}

const SummaryCard: React.FC<SummaryCardProps> = ({ income, expenses, balance, savingsRate }) => {
  const enterAnim = useSharedValue(0);
  useEffect(() => {
    enterAnim.value = withSpring(1, { damping: 14, stiffness: 100 });
  }, []);
  const animStyle = useAnimatedStyle(() => ({
    opacity: enterAnim.value,
    transform: [{ translateY: interpolate(enterAnim.value, [0, 1], [24, 0]) }],
  }));

  return (
    <Reanimated.View style={[styles.summaryCard, animStyle]}>
      <Text style={styles.monthLabel}>{format(new Date(), 'MMMM yyyy')}</Text>
      <AnimatedBalance value={balance} style={styles.balanceAmount} />
      <Text style={styles.balanceLabel}>Net Balance</Text>
      <View style={styles.statsRow}>
        <StatPill label="Income" value={income} color={ACCENT} />
        <StatPill label="Expenses" value={expenses} color={Colors.modules.food} />
        <StatPill label="Savings" value={savingsRate} color={Colors.modules.goals} suffix="%" />
      </View>
    </Reanimated.View>
  );
};

// ─── SpendingChart ────────────────────────────────────────────────────────────

interface SpendingChartProps {
  transactions: Transaction[];
}

const SpendingChart: React.FC<SpendingChartProps> = ({ transactions }) => {
  const [selectedBar, setSelectedBar] = useState<number | null>(null);

  const { chartData, maxVal } = useMemo(() => {
    const data: barDataItem[] = Array.from({ length: 7 }, (_, i) => {
      const date = format(subDays(new Date(), 6 - i), 'yyyy-MM-dd');
      const dayTotal = transactions
        .filter((t) => t.date === date && t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
      const isSelected = selectedBar === i;
      return {
        value: dayTotal,
        label: format(new Date(date + 'T00:00:00'), 'EEE'),
        frontColor: isSelected ? '#FFFFFF' : ACCENT,
        topLabelComponent: isSelected && dayTotal > 0
          ? () => (
              <Text style={{ color: '#FFF', fontSize: 9, marginBottom: 2 }}>
                ${Math.round(dayTotal)}
              </Text>
            )
          : undefined,
      };
    });
    const maxVal = Math.max(...data.map((d) => d.value ?? 0), 50);
    return { chartData: data, maxVal };
  }, [transactions, selectedBar]);

  return (
    <View style={styles.chartCard}>
      <Text style={styles.sectionTitle}>7-Day Spending</Text>
      <View style={{ marginTop: Spacing.sm }}>
        <BarChart
          data={chartData}
          barWidth={32}
          spacing={12}
          roundedTop
          noOfSections={3}
          maxValue={Math.ceil(maxVal / 50) * 50}
          frontColor={ACCENT}
          xAxisColor={Colors.border}
          yAxisColor='transparent'
          xAxisLabelTextStyle={{ color: Colors.text.secondary, fontSize: 10 }}
          yAxisTextStyle={{ color: Colors.text.secondary, fontSize: 10 }}
          hideRules={false}
          rulesColor={Colors.border}
          width={CHART_WIDTH}
          xAxisThickness={1}
          yAxisThickness={0}
          backgroundColor={Colors.card}
          onPress={(item: barDataItem, index: number) => {
            setSelectedBar((prev) => (prev === index ? null : index));
          }}
        />
      </View>
    </View>
  );
};

// ─── CategoryFilter ───────────────────────────────────────────────────────────

interface CategoryFilterProps {
  categoryTotals: { category: string; total: number }[];
  selected: string | null;
  onSelect: (cat: string | null) => void;
}

const CategoryFilter: React.FC<CategoryFilterProps> = ({ categoryTotals, selected, onSelect }) => (
  <View style={styles.filterSection}>
    <Text style={styles.sectionTitle}>By Category</Text>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.filterContent}
    >
      <TouchableOpacity
        style={[styles.filterChip, !selected && styles.filterChipActive]}
        onPress={() => onSelect(null)}
      >
        <Text style={[styles.filterChipText, !selected && styles.filterChipTextActive]}>
          All
        </Text>
      </TouchableOpacity>
      {categoryTotals.map(({ category, total }) => {
        const isActive = selected === category;
        return (
          <TouchableOpacity
            key={category}
            style={[styles.filterChip, isActive && styles.filterChipActive]}
            onPress={() => onSelect(isActive ? null : category)}
          >
            <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
              {CATEGORY_EMOJI[category] ?? '📦'} {category}
            </Text>
            <Text style={[styles.filterChipAmount, isActive && styles.filterChipTextActive]}>
              ${total.toFixed(0)}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  </View>
);

// ─── SwipeableRow ─────────────────────────────────────────────────────────────

interface SwipeableRowProps {
  children: React.ReactNode;
  onDelete: () => void;
}

const SwipeableRow: React.FC<SwipeableRowProps> = ({ children, onDelete }) => {
  const translateX = useRef(new Animated.Value(0)).current;
  const revealed = useRef(false);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, { dx, dy }) =>
        Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy),
      onPanResponderMove: (_, { dx }) => {
        const base = revealed.current ? -REVEAL_WIDTH : 0;
        translateX.setValue(Math.max(-REVEAL_WIDTH, Math.min(0, base + dx)));
      },
      onPanResponderRelease: (_, { dx, vx }) => {
        const base = revealed.current ? -REVEAL_WIDTH : 0;
        const net = base + dx;
        const shouldReveal = net < -REVEAL_WIDTH / 2 || vx < -0.5;
        revealed.current = shouldReveal;
        Animated.spring(translateX, {
          toValue: shouldReveal ? -REVEAL_WIDTH : 0,
          useNativeDriver: true,
          friction: 8,
          tension: 80,
        }).start();
      },
    }),
  ).current;

  const handleDelete = useCallback(() => {
    Animated.timing(translateX, {
      toValue: -SCREEN_WIDTH,
      duration: 220,
      useNativeDriver: true,
    }).start(() => onDelete());
  }, [translateX, onDelete]);

  return (
    <View style={{ overflow: 'hidden' }}>
      <View style={styles.deleteAction}>
        <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn}>
          <Ionicons name="trash-outline" size={18} color="#FFF" />
          <Text style={styles.deleteText}>Delete</Text>
        </TouchableOpacity>
      </View>
      <Animated.View
        style={{ transform: [{ translateX }], backgroundColor: Colors.card }}
        {...panResponder.panHandlers}
      >
        {children}
      </Animated.View>
    </View>
  );
};

// ─── TransactionRow ───────────────────────────────────────────────────────────

interface TransactionRowProps {
  item: Transaction;
}

const TransactionRow: React.FC<TransactionRowProps> = ({ item }) => {
  const isExpense = item.type === 'expense';
  const amtColor = isExpense ? Colors.modules.food : ACCENT;
  return (
    <View style={styles.txRow}>
      <View style={[styles.txIconWrap, { backgroundColor: `${amtColor}22` }]}>
        <Text style={styles.txEmoji}>{CATEGORY_EMOJI[item.category] ?? '📦'}</Text>
      </View>
      <View style={styles.txInfo}>
        <Text style={styles.txDesc} numberOfLines={1}>{item.description}</Text>
        <Text style={styles.txCategory}>{item.category}</Text>
      </View>
      <View style={styles.txRight}>
        <Text style={[styles.txAmount, { color: amtColor }]}>
          {isExpense ? '-' : '+'}${item.amount.toFixed(2)}
        </Text>
        <Text style={styles.txDate}>
          {format(new Date(item.date + 'T00:00:00'), 'MMM d')}
        </Text>
      </View>
    </View>
  );
};

// ─── AddTransactionSheet ──────────────────────────────────────────────────────

interface AddTransactionSheetProps {
  visible: boolean;
  onClose: () => void;
  onSave: (t: Transaction) => void;
}

interface TxFormValues {
  amount: string;
  type: 'income' | 'expense';
  category: string;
  note: string;
}

const AddTransactionSheet: React.FC<AddTransactionSheetProps> = ({ visible, onClose, onSave }) => {
  const translateY = useSharedValue(600);
  const overlayOpacity = useSharedValue(0);

  useEffect(() => {
    translateY.value = withSpring(visible ? 0 : 600, { damping: 22, stiffness: 220 });
    overlayOpacity.value = withTiming(visible ? 1 : 0, {
      duration: 250,
      easing: Easing.out(Easing.quad),
    });
  }, [visible]);

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));
  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const { control, handleSubmit, reset, watch, setValue } = useForm<TxFormValues>({
    defaultValues: { amount: '', type: 'expense', category: 'Other', note: '' },
  });
  const watchType = watch('type');
  const watchCategory = watch('category');

  const onSubmit = (data: TxFormValues) => {
    const parsed = parseFloat(data.amount);
    if (isNaN(parsed) || parsed <= 0) return;
    onSave({
      id: `t${Date.now()}`,
      amount: parsed,
      category: data.category,
      description: data.note.trim() || data.category,
      date: format(new Date(), 'yyyy-MM-dd'),
      type: data.type,
    });
    reset();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <Reanimated.View style={[StyleSheet.absoluteFill, styles.overlay, overlayStyle]}>
          <Pressable style={{ flex: 1 }} onPress={onClose} />
        </Reanimated.View>
        <Reanimated.View style={[styles.sheet, sheetStyle]}>
          <View style={styles.dragHandle} />
          <Text style={styles.sheetTitle}>Add Transaction</Text>

          {/* Type Toggle */}
          <View style={styles.typeToggle}>
            {(['expense', 'income'] as const).map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setValue('type', t)}
                style={[
                  styles.typeBtn,
                  watchType === t && {
                    backgroundColor: t === 'expense' ? `${Colors.modules.food}22` : `${ACCENT}22`,
                    borderColor: t === 'expense' ? Colors.modules.food : ACCENT,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.typeBtnText,
                    watchType === t && {
                      color: t === 'expense' ? Colors.modules.food : ACCENT,
                    },
                  ]}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Amount */}
          <Controller
            control={control}
            name="amount"
            render={({ field: { onChange, value } }) => (
              <TextInput
                style={styles.amountInput}
                value={value}
                onChangeText={onChange}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={Colors.text.tertiary}
              />
            )}
          />

          {/* Category Grid */}
          <Text style={styles.fieldLabel}>Category</Text>
          <View style={styles.categoryGrid}>
            {FORM_CATEGORIES.map((cat) => {
              const isActive = watchCategory === cat.value;
              return (
                <TouchableOpacity
                  key={cat.value}
                  onPress={() => setValue('category', cat.value)}
                  style={[styles.catOption, isActive && styles.catOptionActive]}
                >
                  <Text style={styles.catEmoji}>{cat.emoji}</Text>
                  <Text style={[styles.catLabel, isActive && { color: ACCENT }]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Note */}
          <Controller
            control={control}
            name="note"
            render={({ field: { onChange, value } }) => (
              <TextInput
                style={styles.noteInput}
                value={value}
                onChangeText={onChange}
                placeholder="Note (optional)"
                placeholderTextColor={Colors.text.tertiary}
              />
            )}
          />

          {/* Save */}
          <TouchableOpacity style={styles.saveBtn} onPress={handleSubmit(onSubmit)}>
            <Text style={styles.saveBtnText}>Save Transaction</Text>
          </TouchableOpacity>
        </Reanimated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

// ─── MoneyScreen ──────────────────────────────────────────────────────────────

interface TxSection {
  title: string;
  data: Transaction[];
}

export default function MoneyScreen() {
  const { transactions, addTransaction, removeTransaction } = useAppStore();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 800);
  }, []);

  const currentMonth = format(new Date(), 'yyyy-MM');

  const monthTx = useMemo(
    () => transactions.filter((t) => t.date.startsWith(currentMonth)),
    [transactions, currentMonth],
  );
  const totalIncome = useMemo(
    () => monthTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
    [monthTx],
  );
  const totalExpenses = useMemo(
    () => monthTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
    [monthTx],
  );
  const balance = totalIncome - totalExpenses;
  const savingsRate =
    totalIncome > 0
      ? Math.round(((totalIncome - totalExpenses) / totalIncome) * 100)
      : 0;

  const categoryTotals = useMemo(() => {
    const map: Record<string, number> = {};
    transactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => { map[t.category] = (map[t.category] ?? 0) + t.amount; });
    return Object.entries(map)
      .map(([category, total]) => ({ category, total }))
      .sort((a, b) => b.total - a.total);
  }, [transactions]);

  const sections = useMemo((): TxSection[] => {
    const filtered = selectedCategory
      ? transactions.filter((t) => t.category === selectedCategory)
      : transactions;
    const groups: Record<string, Transaction[]> = {};
    filtered.forEach((t) => {
      if (!groups[t.date]) groups[t.date] = [];
      groups[t.date].push(t);
    });
    return Object.entries(groups)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([date, data]) => ({
        title: getDateHeader(date),
        data: [...data].sort((a, b) => b.amount - a.amount),
      }));
  }, [transactions, selectedCategory]);

  const ROW_HEIGHT = 72;

  const getItemLayout = useCallback(
    (_data: unknown, index: number) => ({
      length: ROW_HEIGHT,
      offset: index * ROW_HEIGHT,
      index,
    }),
    [],
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <SectionList<Transaction, TxSection>
        sections={sections}
        keyExtractor={(item) => item.id}
        getItemLayout={getItemLayout}
        renderItem={({ item }) => (
          <SwipeableRow onDelete={() => removeTransaction(item.id)}>
            <TransactionRow item={item} />
          </SwipeableRow>
        )}
        renderSectionHeader={({ section: { title } }) => (
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionHeaderText}>{title}</Text>
          </View>
        )}
        ListHeaderComponent={
          <>
            <View style={styles.pageHeader}>
              <Text style={styles.pageTitle}>Money</Text>
            </View>
            <SummaryCard
              income={totalIncome}
              expenses={totalExpenses}
              balance={balance}
              savingsRate={savingsRate}
            />
            <SpendingChart transactions={transactions} />
            <CategoryFilter
              categoryTotals={categoryTotals}
              selected={selectedCategory}
              onSelect={setSelectedCategory}
            />
            <View style={styles.listHeaderRow}>
              <Text style={styles.sectionTitle}>Transactions</Text>
            </View>
          </>
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        stickySectionHeadersEnabled={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={ACCENT}
          />
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => setSheetVisible(true)}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={26} color="#FFF" />
      </TouchableOpacity>

      <AddTransactionSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        onSave={(t) => { addTransaction(t); setSheetVisible(false); }}
      />
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  pageHeader: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  pageTitle: {
    fontSize: Typography.sizes.xxxl,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
  },

  // Summary card
  summaryCard: {
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    padding: Spacing.md,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.md,
  },
  monthLabel: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.secondary,
    fontWeight: Typography.weights.medium,
    marginBottom: Spacing.xs,
  },
  balanceAmount: {
    fontSize: Typography.sizes.display,
    fontWeight: Typography.weights.heavy,
    color: Colors.text.primary,
    letterSpacing: -1,
  },
  balanceLabel: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.secondary,
    marginBottom: Spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  statPill: {
    flex: 1,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
  },
  statLabel: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.tertiary,
    marginTop: 2,
  },

  // Chart card
  chartCard: {
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    padding: Spacing.md,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionTitle: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.text.primary,
  },

  // Filter
  filterSection: {
    marginBottom: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  filterContent: {
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xs,
    gap: Spacing.sm,
  },
  filterChip: {
    paddingVertical: 6,
    paddingHorizontal: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
  },
  filterChipActive: {
    borderColor: ACCENT,
    backgroundColor: `${ACCENT}22`,
  },
  filterChipText: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.secondary,
    fontWeight: Typography.weights.medium,
  },
  filterChipTextActive: {
    color: ACCENT,
  },
  filterChipAmount: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.tertiary,
  },

  // List
  listHeaderRow: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    paddingTop: Spacing.xs,
  },
  listContent: {
    paddingBottom: 120,
  },
  sectionHeaderRow: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.background,
  },
  sectionHeaderText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.text.tertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Transaction row
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    minHeight: 72,
  },
  txIconWrap: {
    width: 42,
    height: 42,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  txEmoji: {
    fontSize: 20,
  },
  txInfo: {
    flex: 1,
  },
  txDesc: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.medium,
    color: Colors.text.primary,
  },
  txCategory: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.tertiary,
    marginTop: 2,
  },
  txRight: {
    alignItems: 'flex-end',
    marginLeft: Spacing.sm,
  },
  txAmount: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
  },
  txDate: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.tertiary,
    marginTop: 2,
  },

  // Swipe delete
  deleteAction: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: REVEAL_WIDTH,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    alignItems: 'center',
    gap: 4,
  },
  deleteText: {
    fontSize: Typography.sizes.xs,
    color: '#FFF',
    fontWeight: Typography.weights.medium,
  },

  // FAB
  fab: {
    position: 'absolute',
    bottom: 32,
    right: Spacing.md,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.lg,
  },

  // Bottom sheet
  overlay: {
    backgroundColor: 'rgba(0,0,0,0.55)',
    flex: 1,
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xxl,
    borderTopWidth: 1,
    borderColor: Colors.border,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  sheetTitle: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
    marginBottom: Spacing.md,
  },

  // Form
  typeToggle: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  typeBtnText: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.text.secondary,
  },
  amountInput: {
    fontSize: Typography.sizes.xxxl,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
    borderBottomWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.md,
    textAlign: 'center',
  },
  fieldLabel: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.secondary,
    fontWeight: Typography.weights.medium,
    marginBottom: Spacing.sm,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  catOption: {
    width: (SCREEN_WIDTH - Spacing.md * 2 - Spacing.sm * 2) / 3,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  catOptionActive: {
    borderColor: ACCENT,
    backgroundColor: `${ACCENT}18`,
  },
  catEmoji: {
    fontSize: 22,
    marginBottom: 4,
  },
  catLabel: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.secondary,
    fontWeight: Typography.weights.medium,
  },
  noteInput: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
    color: Colors.text.primary,
    fontSize: Typography.sizes.md,
    marginBottom: Spacing.md,
  },
  saveBtn: {
    backgroundColor: ACCENT,
    borderRadius: BorderRadius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnText: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.bold,
    color: Colors.background,
  },
});

