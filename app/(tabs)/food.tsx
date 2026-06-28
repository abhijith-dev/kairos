import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Dimensions,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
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
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { PieChart } from 'react-native-gifted-charts';
import { format, addDays, subDays, isAfter, startOfDay } from 'date-fns';

import { Colors, Spacing, BorderRadius, Typography, Shadows } from '@/constants/theme';
import { useAppStore } from '@/store';
import { Meal, MealType, FoodItem } from '@/types';
import { DUMMY_FOOD_ITEMS } from '@/constants/dummyData';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const ACCENT = Colors.modules.food; // #EC4899

const CALORIE_TARGET = 2200;
const MACRO_TARGETS = { protein: 150, carbs: 250, fat: 70 };

const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snacks',
};

const MEAL_ICONS: Record<MealType, string> = {
  breakfast: '☀️',
  lunch: '🥗',
  dinner: '🍽️',
  snack: '🍎',
};

// ─── ProgressBar ──────────────────────────────────────────────────────────────

interface MacroBarProps {
  label: string;
  value: number;
  target: number;
  color: string;
  unit?: string;
}

const MacroBar: React.FC<MacroBarProps> = ({ label, value, target, color, unit = 'g' }) => {
  const pct = Math.min(value / target, 1);
  const barAnim = useSharedValue(0);

  useEffect(() => {
    barAnim.value = withTiming(pct, { duration: 800, easing: Easing.out(Easing.quad) });
  }, [pct]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${barAnim.value * 100}%`,
  }));

  return (
    <View style={styles.macroRow}>
      <View style={styles.macroLabelRow}>
        <Text style={styles.macroLabel}>{label}</Text>
        <Text style={styles.macroValue}>
          {Math.round(value)}{unit} <Text style={styles.macroTarget}>/ {target}{unit}</Text>
        </Text>
      </View>
      <View style={styles.macroTrack}>
        <Reanimated.View style={[styles.macroFill, { backgroundColor: color }, fillStyle]} />
      </View>
    </View>
  );
};

// ─── DateSelector ─────────────────────────────────────────────────────────────

interface DateSelectorProps {
  date: string;
  onPrev: () => void;
  onNext: () => void;
}

const DateSelector: React.FC<DateSelectorProps> = ({ date, onPrev, onNext }) => {
  const today = format(new Date(), 'yyyy-MM-dd');
  const isToday = date === today;
  return (
    <View style={styles.dateSelector}>
      <TouchableOpacity onPress={onPrev} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
        <Ionicons name="chevron-back" size={20} color={Colors.text.secondary} />
      </TouchableOpacity>
      <View style={{ alignItems: 'center' }}>
        <Text style={styles.dateLabel}>
          {isToday ? 'Today' : format(new Date(date + 'T00:00:00'), 'MMMM d')}
        </Text>
        <Text style={styles.dateSub}>
          {format(new Date(date + 'T00:00:00'), 'EEEE')}
        </Text>
      </View>
      <TouchableOpacity
        onPress={onNext}
        disabled={isToday}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
      >
        <Ionicons
          name="chevron-forward"
          size={20}
          color={isToday ? Colors.border : Colors.text.secondary}
        />
      </TouchableOpacity>
    </View>
  );
};

// ─── DailySummary ─────────────────────────────────────────────────────────────

interface DailySummaryProps {
  date: string;
  onDatePrev: () => void;
  onDateNext: () => void;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

const DailySummary: React.FC<DailySummaryProps> = ({
  date,
  onDatePrev,
  onDateNext,
  calories,
  protein,
  carbs,
  fat,
}) => {
  const remaining = Math.max(0, CALORIE_TARGET - calories);
  const pieData = [
    { value: calories > 0 ? calories : 0.01, color: ACCENT },
    { value: remaining > 0 ? remaining : 0.01, color: Colors.border },
  ];

  return (
    <View style={styles.summaryCard}>
      <DateSelector date={date} onPrev={onDatePrev} onNext={onDateNext} />
      <View style={styles.summaryBody}>
        {/* Donut chart */}
        <View style={styles.donutWrap}>
          <PieChart
            donut
            data={pieData}
            radius={80}
            innerRadius={58}
            centerLabelComponent={() => (
              <View style={{ alignItems: 'center' }}>
                <Text style={styles.donutCalories}>{calories.toLocaleString()}</Text>
                <Text style={styles.donutTarget}>/ {CALORIE_TARGET.toLocaleString()}</Text>
                <Text style={styles.donutUnit}>kcal</Text>
              </View>
            )}
          />
        </View>
        {/* Macros */}
        <View style={styles.macroStack}>
          <MacroBar
            label="Protein"
            value={protein}
            target={MACRO_TARGETS.protein}
            color={Colors.modules.gym}
          />
          <MacroBar
            label="Carbs"
            value={carbs}
            target={MACRO_TARGETS.carbs}
            color={Colors.modules.goals}
          />
          <MacroBar
            label="Fat"
            value={fat}
            target={MACRO_TARGETS.fat}
            color={Colors.modules.notes}
          />
        </View>
      </View>
    </View>
  );
};

// ─── WaterDrop ────────────────────────────────────────────────────────────────

interface WaterDropProps {
  filled: boolean;
  onPress: () => void;
}

const WaterDrop: React.FC<WaterDropProps> = ({ filled, onPress }) => {
  const scale = useSharedValue(1);

  const handlePress = () => {
    scale.value = withSpring(0.75, { damping: 8, stiffness: 300 }, () => {
      scale.value = withSpring(1, { damping: 10, stiffness: 200 });
    });
    onPress();
  };

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Reanimated.View style={animStyle}>
      <TouchableOpacity onPress={handlePress} activeOpacity={1} hitSlop={8}>
        <Ionicons
          name={filled ? 'water' : 'water-outline'}
          size={30}
          color={filled ? '#38BDF8' : Colors.border}
        />
      </TouchableOpacity>
    </Reanimated.View>
  );
};

// ─── WaterTracker ─────────────────────────────────────────────────────────────

interface WaterTrackerProps {
  glasses: number;
  onToggle: (glasses: number) => void;
}

const WaterTracker: React.FC<WaterTrackerProps> = ({ glasses, onToggle }) => (
  <View style={styles.waterCard}>
    <View style={styles.waterHeader}>
      <Text style={styles.sectionTitle}>Water</Text>
      <Text style={styles.waterCount}>{glasses} / 8 glasses</Text>
    </View>
    <View style={styles.waterDropRow}>
      {Array.from({ length: 8 }, (_, i) => (
        <WaterDrop
          key={i}
          filled={i < glasses}
          onPress={() => onToggle(i < glasses ? i : i + 1)}
        />
      ))}
    </View>
  </View>
);

// ─── FoodItemRow ──────────────────────────────────────────────────────────────

interface FoodItemRowProps {
  meal: Meal;
  onDelete: () => void;
}

const FoodItemRow: React.FC<FoodItemRowProps> = ({ meal, onDelete }) => (
  <View style={styles.foodRow}>
    <View style={styles.foodInfo}>
      <Text style={styles.foodName} numberOfLines={1}>{meal.name}</Text>
      <Text style={styles.foodMacros}>
        P {meal.protein}g · C {meal.carbs}g · F {meal.fat}g
      </Text>
    </View>
    <View style={styles.foodRight}>
      <Text style={styles.foodCalories}>{meal.calories} kcal</Text>
      <TouchableOpacity onPress={onDelete} hitSlop={8}>
        <Ionicons name="close-circle" size={18} color={Colors.text.tertiary} />
      </TouchableOpacity>
    </View>
  </View>
);

// ─── MealSection ──────────────────────────────────────────────────────────────

interface MealSectionProps {
  mealType: MealType;
  meals: Meal[];
  onAddPress: () => void;
  onDeleteMeal: (id: string) => void;
}

const ITEM_HEIGHT = 58;
const SECTION_PADDING = 16;

const MealSection: React.FC<MealSectionProps> = ({
  mealType,
  meals,
  onAddPress,
  onDeleteMeal,
}) => {
  const [expanded, setExpanded] = useState(true);
  const expandAnim = useSharedValue(1);
  const totalCal = meals.reduce((s, m) => s + m.calories, 0);
  const contentH = meals.length * ITEM_HEIGHT + SECTION_PADDING;

  const toggleExpand = () => {
    const next = !expanded;
    setExpanded(next);
    expandAnim.value = withSpring(next ? 1 : 0, { damping: 16, stiffness: 160 });
  };

  const bodyStyle = useAnimatedStyle(() => ({
    height: interpolate(expandAnim.value, [0, 1], [0, contentH]),
    opacity: expandAnim.value,
    overflow: 'hidden',
  }));

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${interpolate(expandAnim.value, [0, 1], [-90, 0])}deg` }],
  }));

  return (
    <View style={styles.mealSection}>
      <TouchableOpacity style={styles.mealHeader} onPress={toggleExpand} activeOpacity={0.7}>
        <Text style={styles.mealEmoji}>{MEAL_ICONS[mealType]}</Text>
        <Text style={styles.mealLabel}>{MEAL_LABELS[mealType]}</Text>
        {totalCal > 0 && (
          <Text style={styles.mealCalBadge}>{totalCal} kcal</Text>
        )}
        <View style={{ flex: 1 }} />
        <TouchableOpacity onPress={onAddPress} style={styles.addMealBtn}>
          <Ionicons name="add-circle" size={22} color={ACCENT} />
        </TouchableOpacity>
        <Reanimated.View style={chevronStyle}>
          <Ionicons name="chevron-down" size={16} color={Colors.text.tertiary} />
        </Reanimated.View>
      </TouchableOpacity>
      <Reanimated.View style={bodyStyle}>
        {meals.map((meal) => (
          <FoodItemRow key={meal.id} meal={meal} onDelete={() => onDeleteMeal(meal.id)} />
        ))}
        {meals.length === 0 && (
          <View style={styles.emptyMeal}>
            <Text style={styles.emptyMealText}>No items — tap + to add</Text>
          </View>
        )}
      </Reanimated.View>
    </View>
  );
};

// ─── QuickAddSheet ────────────────────────────────────────────────────────────

interface QuickAddSheetProps {
  mealType: MealType;
  onClose: () => void;
  onAdd: (item: FoodItem) => void;
}

const QuickAddSheet: React.FC<QuickAddSheetProps> = ({ mealType, onClose, onAdd }) => {
  const [query, setQuery] = useState('');
  const translateY = useSharedValue(700);
  const overlayOpacity = useSharedValue(0);

  useEffect(() => {
    translateY.value = withSpring(0, { damping: 22, stiffness: 220 });
    overlayOpacity.value = withTiming(1, { duration: 250, easing: Easing.out(Easing.quad) });
  }, []);

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));
  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const filtered = useMemo(
    () =>
      query.trim()
        ? DUMMY_FOOD_ITEMS.filter((f) =>
            f.name.toLowerCase().includes(query.toLowerCase()),
          )
        : DUMMY_FOOD_ITEMS,
    [query],
  );

  const handleClose = () => {
    translateY.value = withTiming(700, { duration: 220 });
    overlayOpacity.value = withTiming(0, { duration: 220 }, () => {});
    // delay to allow animation
    setTimeout(onClose, 220);
  };

  return (
    <Modal
      visible
      transparent
      animationType="none"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <Reanimated.View style={[StyleSheet.absoluteFill, styles.overlay, overlayStyle]}>
          <Pressable style={{ flex: 1 }} onPress={handleClose} />
        </Reanimated.View>
        <Reanimated.View style={[styles.quickSheet, sheetStyle]}>
          <View style={styles.dragHandle} />
          <View style={styles.quickSheetHeader}>
            <Text style={styles.sheetTitle}>
              Add to {MEAL_LABELS[mealType]}
            </Text>
            <TouchableOpacity onPress={handleClose}>
              <Ionicons name="close" size={22} color={Colors.text.secondary} />
            </TouchableOpacity>
          </View>
          <View style={styles.searchRow}>
            <Ionicons name="search" size={18} color={Colors.text.tertiary} style={{ marginRight: 8 }} />
            <TextInput
              style={styles.searchInput}
              value={query}
              onChangeText={setQuery}
              placeholder="Search food…"
              placeholderTextColor={Colors.text.tertiary}
              autoFocus
            />
          </View>
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.foodSearchRow}
                onPress={() => { onAdd(item); handleClose(); }}
                activeOpacity={0.7}
              >
                <View style={styles.foodSearchInfo}>
                  <Text style={styles.foodSearchName}>{item.name}</Text>
                  <Text style={styles.foodSearchMacros}>
                    {item.serving} · P {item.protein}g · C {item.carbs}g · F {item.fat}g
                  </Text>
                </View>
                <Text style={styles.foodSearchCal}>{item.calories} kcal</Text>
              </TouchableOpacity>
            )}
            contentContainerStyle={{ paddingBottom: 40 }}
            keyboardShouldPersistTaps="handled"
          />
        </Reanimated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

// ─── FoodScreen ───────────────────────────────────────────────────────────────

export default function FoodScreen() {
  const { meals, addMeal, removeMeal, waterIntake, setWaterGlasses } = useAppStore();
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [addToMeal, setAddToMeal] = useState<MealType | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 800);
  }, []);

  const goToPrev = useCallback(() => {
    setSelectedDate((d) => format(subDays(new Date(d + 'T00:00:00'), 1), 'yyyy-MM-dd'));
  }, []);

  const goToNext = useCallback(() => {
    const next = addDays(new Date(selectedDate + 'T00:00:00'), 1);
    if (!isAfter(startOfDay(next), startOfDay(new Date()))) {
      setSelectedDate(format(next, 'yyyy-MM-dd'));
    }
  }, [selectedDate]);

  const dayMeals = useMemo(
    () => meals.filter((m) => m.date === selectedDate),
    [meals, selectedDate],
  );
  const waterGlasses = waterIntake[selectedDate] ?? 0;

  const totalCalories = dayMeals.reduce((s, m) => s + m.calories, 0);
  const totalProtein = dayMeals.reduce((s, m) => s + m.protein, 0);
  const totalCarbs = dayMeals.reduce((s, m) => s + m.carbs, 0);
  const totalFat = dayMeals.reduce((s, m) => s + m.fat, 0);

  const handleAddFood = useCallback(
    (item: FoodItem) => {
      if (!addToMeal) return;
      addMeal({
        id: `m${Date.now()}`,
        name: item.name,
        calories: item.calories,
        protein: item.protein,
        carbs: item.carbs,
        fat: item.fat,
        date: selectedDate,
        mealType: addToMeal,
      });
    },
    [addMeal, addToMeal, selectedDate],
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={ACCENT}
          />
        }
      >
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>Food</Text>
        </View>

        <DailySummary
          date={selectedDate}
          onDatePrev={goToPrev}
          onDateNext={goToNext}
          calories={totalCalories}
          protein={totalProtein}
          carbs={totalCarbs}
          fat={totalFat}
        />

        <WaterTracker
          glasses={waterGlasses}
          onToggle={(g) => setWaterGlasses(selectedDate, g)}
        />

        {(['breakfast', 'lunch', 'dinner', 'snack'] as MealType[]).map((mt) => (
          <MealSection
            key={mt}
            mealType={mt}
            meals={dayMeals.filter((m) => m.mealType === mt)}
            onAddPress={() => setAddToMeal(mt)}
            onDeleteMeal={(id) => removeMeal(id)}
          />
        ))}

        <View style={{ height: 120 }} />
      </ScrollView>

      <TouchableOpacity
        style={styles.fab}
        onPress={() => setAddToMeal('snack')}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={26} color="#FFF" />
      </TouchableOpacity>

      {addToMeal !== null && (
        <QuickAddSheet
          mealType={addToMeal}
          onClose={() => setAddToMeal(null)}
          onAdd={(item) => {
            handleAddFood(item);
            setAddToMeal(null);
          }}
        />
      )}
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingBottom: 40,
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
  dateSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  dateLabel: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.semibold,
    color: Colors.text.primary,
  },
  dateSub: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.tertiary,
    textAlign: 'center',
  },
  summaryBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  donutWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutCalories: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
  },
  donutTarget: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.secondary,
  },
  donutUnit: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.tertiary,
  },
  macroStack: {
    flex: 1,
    gap: Spacing.sm,
  },
  macroRow: {
    gap: 4,
  },
  macroLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  macroLabel: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.secondary,
    fontWeight: Typography.weights.medium,
  },
  macroValue: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.primary,
    fontWeight: Typography.weights.semibold,
  },
  macroTarget: {
    color: Colors.text.tertiary,
    fontWeight: Typography.weights.regular,
  },
  macroTrack: {
    height: 6,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  macroFill: {
    height: '100%',
    borderRadius: BorderRadius.full,
  },

  // Water
  waterCard: {
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    padding: Spacing.md,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  waterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.text.primary,
  },
  waterCount: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.secondary,
  },
  waterDropRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xs,
  },

  // Meal section
  mealSection: {
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  mealHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  mealEmoji: {
    fontSize: 18,
  },
  mealLabel: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.text.primary,
  },
  mealCalBadge: {
    fontSize: Typography.sizes.xs,
    color: ACCENT,
    fontWeight: Typography.weights.medium,
    backgroundColor: `${ACCENT}22`,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  addMealBtn: {
    padding: 2,
  },
  foodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    minHeight: ITEM_HEIGHT,
  },
  foodInfo: {
    flex: 1,
  },
  foodName: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.medium,
    color: Colors.text.primary,
  },
  foodMacros: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.tertiary,
    marginTop: 2,
  },
  foodRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  foodCalories: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.text.primary,
  },
  emptyMeal: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  emptyMealText: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.tertiary,
    fontStyle: 'italic',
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

  // Overlay + sheet
  overlay: {
    backgroundColor: 'rgba(0,0,0,0.55)',
    flex: 1,
  },
  quickSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.md,
    maxHeight: '80%',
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
    marginBottom: Spacing.sm,
  },
  quickSheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  sheetTitle: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.sm,
    marginBottom: Spacing.sm,
    height: 42,
  },
  searchInput: {
    flex: 1,
    fontSize: Typography.sizes.md,
    color: Colors.text.primary,
  },
  foodSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  foodSearchInfo: {
    flex: 1,
  },
  foodSearchName: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.medium,
    color: Colors.text.primary,
  },
  foodSearchMacros: {
    fontSize: Typography.sizes.xs,
    color: Colors.text.tertiary,
    marginTop: 2,
  },
  foodSearchCal: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: ACCENT,
    marginLeft: Spacing.sm,
  },
});

