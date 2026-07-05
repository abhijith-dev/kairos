import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Reanimated, {
  Easing,
  interpolate,
  runOnJS,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { LineChart } from 'react-native-gifted-charts';
import { lineDataItem } from 'gifted-charts-core';
import { format, subDays } from 'date-fns';

import { Colors, Spacing, BorderRadius, Typography, Shadows } from '@/constants/theme';
import { fetchGymExerciseCatalog } from '@/services/exerciseCatalog';
import { useAppStore } from '@/store';
import {
  ActiveExercise,
  ActiveSet,
  GymExercise,
  MuscleGroup,
  PersonalRecord,
  WorkoutHistory,
} from '@/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const ACCENT = Colors.modules.gym; // #F97316

// ─── Constants ────────────────────────────────────────────────────────────────

const MUSCLE_COLORS: Record<MuscleGroup, string> = {
  Chest:     Colors.modules.food,
  Back:      Colors.modules.goals,
  Shoulders: Colors.modules.notes,
  Arms:      Colors.modules.routine,
  Legs:      ACCENT,
  Core:      Colors.modules.money,
};

const SPLIT_NAMES = [
  'Push Day A', 'Pull Day A', 'Leg Day',
  'Push Day B', 'Pull Day B', 'Full Body', 'Rest Day',
];

const WEEK_SPLIT = [
  { day: 'Monday', workout: 'Legs', color: Colors.modules.gym, exercise: 'Squat, Romanian Deadlift, Leg Press' },
  { day: 'Tuesday', workout: 'Chest & Triceps', color: Colors.modules.food, exercise: 'Bench Press, Incline Press, Tricep Pushdown' },
  { day: 'Wednesday', workout: 'Back & Biceps', color: Colors.modules.goals, exercise: 'Deadlift, Row, Curl' },
  { day: 'Thursday', workout: 'Shoulder & Mobility', color: Colors.modules.notes, exercise: 'Overhead Press, Lateral Raise, Mobility flow' },
  { day: 'Friday', workout: 'Core, Abs', color: Colors.modules.money, exercise: 'Plank, Cable Crunch, Hanging Leg Raise' },
  { day: 'Saturday', workout: 'Recovery', color: Colors.text.secondary, exercise: 'Walk, stretch, recover' },
  { day: 'Sunday', workout: 'Boxing', color: Colors.modules.routine, exercise: 'Shadowboxing, bag rounds, conditioning' },
];

const MUSCLE_FILTERS: Array<'All' | MuscleGroup> = ['All', 'Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core'];

const BURST_COLORS = [
  ACCENT,
  Colors.modules.food,
  Colors.modules.goals,
  Colors.modules.money,
  Colors.modules.notes,
  Colors.modules.routine,
];

const TABS = ['Log', 'History', 'PRs'] as const;
type GymTab = typeof TABS[number];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtTimer(s: number): string {
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function fmtDuration(s: number): string {
  const m = Math.floor(s / 60);
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`;
}

function todayDateString(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

function weekDateForIndex(index: number): string {
  const now = new Date();
  const day = now.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + mondayOffset);
  const target = new Date(monday);
  target.setDate(monday.getDate() + index);
  return format(target, 'yyyy-MM-dd');
}

// ─── Particle (confetti burst) ────────────────────────────────────────────────

interface ParticleProps {
  progress: SharedValue<number>;
  angle: number;
  color: string;
}

const Particle: React.FC<ParticleProps> = ({ progress, angle, color }) => {
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: Math.cos(angle) * 52 * progress.value },
      { translateY: Math.sin(angle) * 52 * progress.value },
      { scale: 1 - progress.value * 0.4 },
    ],
    opacity: progress.value < 0.55 ? 1 : 1 - (progress.value - 0.55) / 0.45,
  }));
  return (
    <Reanimated.View
      style={[
        { position: 'absolute', width: 10, height: 10, borderRadius: 5, backgroundColor: color },
        style,
      ]}
    />
  );
};

interface PRBurstProps {
  visible: boolean;
  onComplete: () => void;
}

const PRBurst: React.FC<PRBurstProps> = ({ visible, onComplete }) => {
  const progress = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      progress.value = 0;
      progress.value = withTiming(
        1,
        { duration: 900, easing: Easing.out(Easing.quad) },
        (done) => { if (done) runOnJS(onComplete)(); },
      );
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (!visible) return null;

  return (
    <View pointerEvents="none" style={styles.burstContainer}>
      {BURST_COLORS.map((color, i) => (
        <Particle
          key={i}
          progress={progress}
          angle={(i / BURST_COLORS.length) * Math.PI * 2}
          color={color}
        />
      ))}
      <View style={{ alignItems: 'center', marginTop: 60 }}>
        <Text style={styles.prLabel}>🏆 NEW PR!</Text>
      </View>
    </View>
  );
};

// ─── SetRow ───────────────────────────────────────────────────────────────────

interface SetRowProps {
  set: ActiveSet;
  onUpdate: (field: 'weight' | 'reps', value: string) => void;
  onComplete: () => void;
}

const SetRow: React.FC<SetRowProps> = ({ set, onUpdate, onComplete }) => {
  const scale = useSharedValue(1);

  const handleComplete = () => {
    scale.value = withSequence(
      withSpring(1.12, { damping: 6, stiffness: 320 }),
      withSpring(1, { damping: 14 }),
    );
    onComplete();
  };

  const rowStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Reanimated.View style={[styles.setRow, set.completed && styles.setRowDone, rowStyle]}>
      <View style={styles.setNumBox}>
        <Text style={[styles.setNum, set.completed && styles.setNumDone]}>{set.setNumber}</Text>
      </View>
      <TextInput
        style={[styles.setInput, set.completed && styles.setInputDone]}
        value={set.weight > 0 ? String(set.weight) : ''}
        onChangeText={(v) => onUpdate('weight', v)}
        keyboardType="decimal-pad"
        placeholder="kg"
        placeholderTextColor={Colors.text.tertiary}
        editable={!set.completed}
        selectTextOnFocus
      />
      <Text style={styles.setX}>×</Text>
      <TextInput
        style={[styles.setInput, set.completed && styles.setInputDone]}
        value={set.reps > 0 ? String(set.reps) : ''}
        onChangeText={(v) => onUpdate('reps', v)}
        keyboardType="number-pad"
        placeholder="reps"
        placeholderTextColor={Colors.text.tertiary}
        editable={!set.completed}
        selectTextOnFocus
      />
      <TouchableOpacity onPress={handleComplete} style={styles.setCheckBtn} hitSlop={8}>
        <Ionicons
          name={set.completed ? 'checkmark-circle' : 'checkmark-circle-outline'}
          size={26}
          color={set.completed ? '#34D399' : Colors.border}
        />
      </TouchableOpacity>
    </Reanimated.View>
  );
};

// ─── ExerciseCard ─────────────────────────────────────────────────────────────

interface ExerciseCardProps {
  exercise: ActiveExercise;
  showPRBurst: boolean;
  onAddSet: () => void;
  onUpdateSet: (setId: string, field: 'weight' | 'reps', value: string) => void;
  onCompleteSet: (setId: string) => void;
  onPRBurstComplete: () => void;
}

const ExerciseCard: React.FC<ExerciseCardProps> = ({
  exercise, showPRBurst, onAddSet, onUpdateSet, onCompleteSet, onPRBurstComplete,
}) => {
  const mc = MUSCLE_COLORS[exercise.muscleGroup];
  return (
    <View style={[styles.exCard, { borderLeftColor: mc }]}>
      <View style={styles.exHeader}>
        <Text style={styles.exName}>{exercise.name}</Text>
        <View style={[styles.muscleBadge, { backgroundColor: `${mc}22` }]}>
          <Text style={[styles.muscleBadgeText, { color: mc }]}>{exercise.muscleGroup}</Text>
        </View>
      </View>

      <View style={styles.setColHeaders}>
        <Text style={[styles.setColHead, { flex: 0.6 }]}>Set</Text>
        <Text style={[styles.setColHead, { flex: 1 }]}>Weight</Text>
        <Text style={[styles.setColHead, { flex: 1 }]}>Reps</Text>
        <View style={{ width: 34 }} />
      </View>

      {exercise.sets.map((s) => (
        <SetRow
          key={s.id}
          set={s}
          onUpdate={(field, value) => onUpdateSet(s.id, field, value)}
          onComplete={() => onCompleteSet(s.id)}
        />
      ))}

      {showPRBurst && <PRBurst visible={showPRBurst} onComplete={onPRBurstComplete} />}

      <TouchableOpacity style={styles.addSetRow} onPress={onAddSet}>
        <Ionicons name="add-circle-outline" size={16} color={ACCENT} />
        <Text style={[styles.addSetText, { color: ACCENT }]}>Add Set</Text>
      </TouchableOpacity>
    </View>
  );
};

// ─── ExercisePickerModal ──────────────────────────────────────────────────────

interface ExSection { title: MuscleGroup; data: GymExercise[] }

interface ExercisePickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (exercise: GymExercise) => void;
}

const ExercisePickerModal: React.FC<ExercisePickerModalProps> = ({ visible, onClose, onSelect }) => {
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'All' | MuscleGroup>('All');
  const [catalog, setCatalog] = useState<GymExercise[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCatalog = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await fetchGymExerciseCatalog();
      setCatalog(items);
    } catch {
      setError('Could not load public workout catalog.');
    } finally {
      setLoading(false);
    }
  }, []);

  const closePicker = React.useCallback(() => {
    setQuery('');
    setActiveFilter('All');
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!visible || catalog.length > 0) return;
    loadCatalog();
  }, [visible, catalog.length, loadCatalog]);

  const filteredExercises = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((exercise) => {
      const matchesFilter = activeFilter === 'All' || exercise.muscleGroup === activeFilter;
      const matchesQuery = !q || [exercise.name, exercise.equipment, exercise.muscleGroup]
        .join(' ')
        .toLowerCase()
        .includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [activeFilter, catalog, query]);

  const sections = useMemo((): ExSection[] => {
    const groups: Partial<Record<MuscleGroup, GymExercise[]>> = {};
    filteredExercises
      .forEach((e) => {
        if (!groups[e.muscleGroup]) groups[e.muscleGroup] = [];
        groups[e.muscleGroup]!.push(e);
      });
    return (Object.entries(groups) as [MuscleGroup, GymExercise[]][])
      .filter(([, d]) => d.length > 0)
      .map(([title, data]) => ({ title, data }));
  }, [filteredExercises]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={closePicker} presentationStyle="pageSheet">
      <View style={styles.pickerContainer}>
        <View style={styles.pickerHeader}>
          <Text style={styles.pickerTitle}>Choose Exercise</Text>
          <TouchableOpacity onPress={closePicker} hitSlop={8}>
            <Ionicons name="close" size={24} color={Colors.text.secondary} />
          </TouchableOpacity>
        </View>
        <View style={styles.pickerSearch}>
          <Ionicons name="search" size={16} color={Colors.text.tertiary} style={{ marginRight: 8 }} />
          <TextInput
            style={styles.pickerSearchInput}
            value={query}
            onChangeText={setQuery}
            placeholder="Search exercises…"
            placeholderTextColor={Colors.text.tertiary}
            autoFocus
          />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {MUSCLE_FILTERS.map((filter) => {
            const active = filter === activeFilter;
            const color = filter === 'All' ? ACCENT : MUSCLE_COLORS[filter];
            return (
              <TouchableOpacity
                key={filter}
                onPress={() => setActiveFilter(filter)}
                style={[
                  styles.filterChip,
                  active
                    ? { backgroundColor: `${color}22`, borderColor: color }
                    : { backgroundColor: Colors.surface, borderColor: Colors.border },
                ]}
                activeOpacity={0.75}
              >
                <Text style={[styles.filterChipText, { color: active ? color : Colors.text.secondary }]}>{filter}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        {loading ? (
          <View style={styles.catalogState}>
            <Ionicons name="reload" size={24} color={Colors.text.tertiary} />
            <Text style={styles.catalogStateTitle}>Loading public workout catalog...</Text>
          </View>
        ) : error ? (
          <View style={styles.catalogState}>
            <Ionicons name="cloud-offline-outline" size={24} color={Colors.text.tertiary} />
            <Text style={styles.catalogStateTitle}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={loadCatalog} activeOpacity={0.8}>
              <Text style={styles.retryBtnText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : null}
        <SectionList<GymExercise, ExSection>
          sections={sections}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.pickerRow}
              onPress={() => { onSelect(item); closePicker(); }}
              activeOpacity={0.7}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.pickerExName}>{item.name}</Text>
                <Text style={styles.pickerEquip}>{item.equipment}</Text>
              </View>
              <Ionicons name="add-circle" size={22} color={ACCENT} />
            </TouchableOpacity>
          )}
          renderSectionHeader={({ section: { title } }) => (
            <View style={[styles.pickerSectionHead, { borderLeftColor: MUSCLE_COLORS[title] }]}>
              <Text style={[styles.pickerSectionTitle, { color: MUSCLE_COLORS[title] }]}>{title}</Text>
            </View>
          )}
          contentContainerStyle={{ paddingBottom: 60 }}
          stickySectionHeadersEnabled={false}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={loading || error ? null : (
            <View style={styles.catalogState}>
              <Ionicons name="barbell-outline" size={24} color={Colors.text.tertiary} />
              <Text style={styles.catalogStateTitle}>No exercises match search</Text>
            </View>
          )}
        />
      </View>
    </Modal>
  );
};

// ─── LogTab ───────────────────────────────────────────────────────────────────

const LogTab: React.FC = () => {
  const {
    currentWorkout, startWorkout, pauseWorkout, resumeWorkout, endWorkout,
    renameCurrentWorkout, addExerciseToWorkout, addSetToExercise, updateSetField,
    completeSet, newPR, clearNewPR,
  } = useAppStore();

  const [showPicker, setShowPicker]     = useState(false);
  const [editingName, setEditingName]   = useState(false);
  const [nameValue, setNameValue]       = useState('');
  const [prExerciseId, setPrExerciseId] = useState<string | null>(null);
  const [elapsed, setElapsed]           = useState(0);

  const todayName = SPLIT_NAMES[new Date().getDay() % SPLIT_NAMES.length];

  // Live timer
  useEffect(() => {
    if (!currentWorkout?.isActive || currentWorkout.isPaused) return;
    const t = setInterval(() => {
      setElapsed(Math.floor((Date.now() - currentWorkout.startTime - currentWorkout.pausedDuration) / 1000));
    }, 1000);
    return () => clearInterval(t);
  }, [currentWorkout?.isActive, currentWorkout?.isPaused, currentWorkout?.startTime, currentWorkout?.pausedDuration]);

  // Freeze timer display when paused
  useEffect(() => {
    if (currentWorkout?.isPaused && currentWorkout.pausedAt) {
      setElapsed(Math.floor((currentWorkout.pausedAt - currentWorkout.startTime - currentWorkout.pausedDuration) / 1000));
    }
  }, [currentWorkout?.isPaused]);

  // PR burst trigger
  useEffect(() => {
    if (newPR) setPrExerciseId(newPR.exerciseId);
  }, [newPR]);

  if (!currentWorkout) {
    return (
      <ScrollView contentContainerStyle={styles.splitEntryScreen} showsVerticalScrollIndicator={false}>
        <View style={styles.entryHero}>
          <Text style={styles.entryKicker}>Add workout</Text>
          <Text style={styles.entryTitle}>Pick split, open builder</Text>
          <Text style={styles.entrySub}>Tap any day card. Workout screen opens with that split and date.</Text>
        </View>

        <View style={styles.entryTodayPill}>
          <Text style={styles.entryTodayLabel}>Today</Text>
          <Text style={styles.entryTodayValue}>{todayName}</Text>
        </View>

        <View style={styles.splitGrid}>
          {WEEK_SPLIT.map((item, index) => {
            const workoutDate = weekDateForIndex(index);
            return (
              <TouchableOpacity
                key={item.day}
                style={[styles.splitCard, { borderLeftColor: item.color }]}
                activeOpacity={0.85}
                onPress={() => startWorkout(`${item.day} - ${item.workout}`, workoutDate)}
              >
                <Text style={styles.splitDay}>{item.day}</Text>
                <Text style={[styles.splitWorkout, { color: item.color }]}>{item.workout}</Text>
                <Text style={styles.splitExercise} numberOfLines={2}>{item.exercise}</Text>
                <Text style={styles.splitAction}>
                  Open builder
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
      keyboardVerticalOffset={120}
    >
      <ScrollView
        contentContainerStyle={styles.logScroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Active workout header */}
        <View style={styles.workoutCard}>
          {editingName ? (
            <TextInput
              style={styles.workoutNameInput}
              value={nameValue}
              onChangeText={setNameValue}
              autoFocus
              onSubmitEditing={() => { renameCurrentWorkout(nameValue.trim() || currentWorkout.name); setEditingName(false); }}
              onBlur={() => { renameCurrentWorkout(nameValue.trim() || currentWorkout.name); setEditingName(false); }}
              returnKeyType="done"
            />
          ) : (
            <TouchableOpacity
              onPress={() => { setNameValue(currentWorkout.name); setEditingName(true); }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
            >
              <Text style={styles.workoutNameDisplay}>{currentWorkout.name}</Text>
              <Ionicons name="create-outline" size={16} color={Colors.text.tertiary} />
            </TouchableOpacity>
          )}

          <Text style={styles.workoutDateLabel}>
            {format(new Date(`${currentWorkout.workoutDate}T00:00:00`), 'EEEE, MMM d')}
          </Text>

          <Text style={styles.timerDisplay}>{fmtTimer(elapsed)}</Text>
          {currentWorkout.isPaused && <Text style={styles.pausedLabel}>PAUSED</Text>}

          <View style={styles.workoutControls}>
            <TouchableOpacity
              style={[styles.controlBtn, currentWorkout.isPaused && styles.controlBtnActive]}
              onPress={currentWorkout.isPaused ? resumeWorkout : pauseWorkout}
            >
              <Ionicons
                name={currentWorkout.isPaused ? 'play' : 'pause'}
                size={18}
                color={currentWorkout.isPaused ? ACCENT : Colors.text.secondary}
              />
              <Text style={[styles.controlBtnText, currentWorkout.isPaused && { color: ACCENT }]}>
                {currentWorkout.isPaused ? 'Resume' : 'Pause'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.controlBtn, styles.controlBtnDanger]} onPress={endWorkout}>
              <Ionicons name="stop" size={18} color="#EF4444" />
              <Text style={[styles.controlBtnText, { color: '#EF4444' }]}>End</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Exercise list */}
        {currentWorkout.exercises.map((ex) => (
          <ExerciseCard
            key={ex.id}
            exercise={ex}
            showPRBurst={prExerciseId === ex.exerciseId}
            onAddSet={() => addSetToExercise(ex.id)}
            onUpdateSet={(setId, field, value) =>
              updateSetField(ex.id, setId, field, value === '' ? 0 : parseFloat(value) || 0)
            }
            onCompleteSet={(setId) => completeSet(ex.id, setId)}
            onPRBurstComplete={() => { setPrExerciseId(null); clearNewPR(); }}
          />
        ))}

        <TouchableOpacity style={styles.addExBtn} onPress={() => setShowPicker(true)}>
          <Ionicons name="add-circle" size={22} color={ACCENT} />
          <Text style={[styles.addExText, { color: ACCENT }]}>Add Exercise</Text>
        </TouchableOpacity>
        <View style={{ height: 100 }} />
      </ScrollView>

      <ExercisePickerModal
        visible={showPicker}
        onClose={() => setShowPicker(false)}
        onSelect={(exercise) =>
          addExerciseToWorkout({ exerciseId: exercise.id, name: exercise.name, muscleGroup: exercise.muscleGroup })
        }
      />
    </KeyboardAvoidingView>
  );
};

// ─── CalendarStrip ────────────────────────────────────────────────────────────

interface CalendarStripProps {
  workoutDates: Set<string>;
  selected: string;
  onSelect: (date: string) => void;
}

const CalendarStrip: React.FC<CalendarStripProps> = ({ workoutDates, selected, onSelect }) => {
  const scrollRef = useRef<ScrollView>(null);
  const today = format(new Date(), 'yyyy-MM-dd');

  const days = useMemo(
    () => Array.from({ length: 30 }, (_, i) => format(subDays(new Date(), 29 - i), 'yyyy-MM-dd')),
    [],
  );

  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 50);
  }, []);

  return (
    <ScrollView ref={scrollRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.calContent}>
      {days.map((date) => {
        const sel = date === selected;
        const isT = date === today;
        const hasW = workoutDates.has(date);
        return (
          <TouchableOpacity key={date} style={[styles.calDay, sel && styles.calDaySel]} onPress={() => onSelect(date)}>
            <Text style={[styles.calDayName, sel && { color: '#FFF' }]}>
              {format(new Date(date + 'T00:00:00'), 'EEE')}
            </Text>
            <Text style={[
              styles.calDayNum,
              sel && { color: '#FFF', fontWeight: '700' },
              isT && !sel && { color: ACCENT },
            ]}>
              {format(new Date(date + 'T00:00:00'), 'd')}
            </Text>
            {hasW
              ? <View style={[styles.calDot, { backgroundColor: sel ? '#FFF' : ACCENT }]} />
              : <View style={{ height: 6 }} />
            }
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

// ─── WorkoutHistoryCard ───────────────────────────────────────────────────────

interface WorkoutHistoryCardProps {
  workout: WorkoutHistory;
  onCopy: () => void;
}

const WorkoutHistoryCard: React.FC<WorkoutHistoryCardProps> = ({ workout, onCopy }) => {
  const [expanded, setExpanded] = useState(false);
  const anim = useSharedValue(0);

  const completedSets = workout.exercises.reduce((sum, ex) => sum + ex.sets.filter((s) => s.completed).length, 0);
  const estimatedH = workout.exercises.length * 80 + completedSets * 22 + 60;

  const toggle = () => {
    const next = !expanded;
    setExpanded(next);
    anim.value = withSpring(next ? 1 : 0, { damping: 16, stiffness: 180 });
  };

  const bodyStyle = useAnimatedStyle(() => ({
    height: interpolate(anim.value, [0, 1], [0, estimatedH]),
    opacity: anim.value,
    overflow: 'hidden',
  }));

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${interpolate(anim.value, [0, 1], [0, 180])}deg` }],
  }));

  return (
    <View style={styles.histCard}>
      <TouchableOpacity style={styles.histCardHeader} onPress={toggle} activeOpacity={0.7}>
        <View style={{ flex: 1 }}>
          <Text style={styles.histCardName}>{workout.name}</Text>
          <View style={styles.histMeta}>
            <Text style={styles.histMetaText}>📅 {format(new Date(`${workout.date}T00:00:00`), 'EEE, MMM d')}</Text>
            <Text style={styles.histMetaText}>⏱ {fmtDuration(workout.durationSeconds)}</Text>
            <Text style={styles.histMetaText}>🏋️ {workout.totalVolume.toLocaleString()}kg</Text>
            <Text style={styles.histMetaText}>💪 {workout.exercises.length} exercises</Text>
          </View>
        </View>
        <Reanimated.View style={chevronStyle}>
          <Ionicons name="chevron-down" size={18} color={Colors.text.tertiary} />
        </Reanimated.View>
      </TouchableOpacity>

      <Reanimated.View style={bodyStyle}>
        {workout.exercises.map((ex) => (
          <View key={ex.id} style={styles.histExercise}>
            <Text style={styles.histExName}>{ex.name}</Text>
            {ex.sets.filter((s) => s.completed).map((s) => (
              <Text key={s.id} style={styles.histSetRow}>
                Set {s.setNumber}: {s.weight}kg × {s.reps} reps
              </Text>
            ))}
          </View>
        ))}
        <TouchableOpacity style={styles.copyBtn} onPress={onCopy}>
          <Ionicons name="copy-outline" size={14} color={ACCENT} />
          <Text style={[styles.copyBtnText, { color: ACCENT }]}>Copy to Log</Text>
        </TouchableOpacity>
      </Reanimated.View>
    </View>
  );
};

// ─── HistoryTab ───────────────────────────────────────────────────────────────

const HistoryTab: React.FC = () => {
  const { workoutHistory, copyWorkoutToLog } = useAppStore();
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  const workoutDates = useMemo(() => new Set(workoutHistory.map((w) => w.date)), [workoutHistory]);
  const dayWorkouts = workoutHistory.filter((w) => w.date === selectedDate);

  return (
    <ScrollView contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false}>
      <CalendarStrip workoutDates={workoutDates} selected={selectedDate} onSelect={setSelectedDate} />
      {dayWorkouts.length === 0 ? (
        <View style={styles.histEmpty}>
          <Ionicons name="calendar-outline" size={44} color={Colors.text.tertiary} />
          <Text style={styles.histEmptyText}>No workout logged</Text>
        </View>
      ) : (
        dayWorkouts.map((w) => (
          <WorkoutHistoryCard key={w.id} workout={w} onCopy={() => copyWorkoutToLog(w.id)} />
        ))
      )}
    </ScrollView>
  );
};

// ─── PRCard ───────────────────────────────────────────────────────────────────

interface PRCardProps { pr: PersonalRecord }

const PRCard: React.FC<PRCardProps> = ({ pr }) => {
  const [expanded, setExpanded] = useState(false);
  const mc = MUSCLE_COLORS[pr.muscleGroup];
  const chartData: lineDataItem[] = pr.history.map((h) => ({ value: h.weight }));

  return (
    <TouchableOpacity
      style={[styles.prCard, { borderLeftColor: mc }]}
      onPress={() => setExpanded((e) => !e)}
      activeOpacity={0.8}
    >
      <View style={styles.prCardRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.prName}>{pr.exerciseName}</Text>
          <Text style={[styles.prRecord, { color: ACCENT }]}>{pr.bestWeight} kg × {pr.bestReps} reps</Text>
          <Text style={styles.prDate}>{format(new Date(pr.date + 'T00:00:00'), 'MMM d, yyyy')}</Text>
        </View>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Text style={{ fontSize: 22 }}>🏆</Text>
          <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={14} color={Colors.text.tertiary} />
        </View>
      </View>

      {expanded && chartData.length > 1 && (
        <View style={styles.prChartWrap}>
          <LineChart
            data={chartData}
            color={ACCENT}
            thickness={2}
            height={80}
            width={SCREEN_WIDTH - 96}
            hideDataPoints={false}
            dataPointsColor={ACCENT}
            dataPointsRadius={4}
            areaChart
            startFillColor={`${ACCENT}44`}
            endFillColor={`${ACCENT}00`}
            hideRules={false}
            rulesColor={Colors.border}
            noOfSections={3}
            xAxisColor={Colors.border}
            yAxisColor="transparent"
            yAxisTextStyle={{ color: Colors.text.tertiary, fontSize: 10 }}
            yAxisThickness={0}
          />
        </View>
      )}
    </TouchableOpacity>
  );
};

// ─── PRsTab ───────────────────────────────────────────────────────────────────

const PRsTab: React.FC = () => {
  const { personalRecords } = useAppStore();

  const grouped = useMemo(() => {
    const ORDER: MuscleGroup[] = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core'];
    const map: Partial<Record<MuscleGroup, PersonalRecord[]>> = {};
    personalRecords.forEach((pr) => {
      if (!map[pr.muscleGroup]) map[pr.muscleGroup] = [];
      map[pr.muscleGroup]!.push(pr);
    });
    return ORDER.filter((g) => map[g]?.length).map((g) => ({ group: g, prs: map[g]! }));
  }, [personalRecords]);

  if (grouped.length === 0) {
    return (
      <View style={styles.prEmpty}>
        <Ionicons name="trophy-outline" size={52} color={Colors.text.tertiary} />
        <Text style={styles.prEmptyTitle}>No PRs yet</Text>
        <Text style={styles.prEmptySub}>Complete sets to start tracking records</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.tabContent} showsVerticalScrollIndicator={false}>
      {grouped.map(({ group, prs }) => (
        <View key={group} style={styles.prGroup}>
          <View style={styles.prGroupHeader}>
            <View style={[styles.prGroupDot, { backgroundColor: MUSCLE_COLORS[group] }]} />
            <Text style={styles.prGroupTitle}>{group}</Text>
          </View>
          {prs.map((pr) => <PRCard key={pr.exerciseId} pr={pr} />)}
        </View>
      ))}
    </ScrollView>
  );
};

// ─── GymScreen ────────────────────────────────────────────────────────────────

export default function GymScreen() {
  const [activeTab, setActiveTab] = useState<GymTab>('Log');

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>Gym</Text>
      </View>

      <View style={styles.tabBar}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tabBarItem, activeTab === tab && styles.tabBarItemActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabBarText, activeTab === tab && styles.tabBarTextActive]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={{ flex: 1 }}>
        {activeTab === 'Log'     && <LogTab />}
        {activeTab === 'History' && <HistoryTab />}
        {activeTab === 'PRs'     && <PRsTab />}
      </View>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  pageHeader: { paddingHorizontal: Spacing.md, paddingTop: Spacing.xs, paddingBottom: Spacing.xs },
  pageTitle: { fontSize: Typography.sizes.xxxl, fontWeight: Typography.weights.bold, color: Colors.text.primary },

  // Segmented control
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabBarItem: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: BorderRadius.md },
  tabBarItemActive: { backgroundColor: ACCENT, ...Shadows.sm },
  tabBarText: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.semibold, color: Colors.text.secondary },
  tabBarTextActive: { color: '#FFF' },

  splitCard: {
    minWidth: 150,
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 3,
    padding: Spacing.md,
    gap: 6,
    ...Shadows.sm,
  },
  splitDay: { fontSize: Typography.sizes.xs, fontWeight: Typography.weights.semibold, color: Colors.text.tertiary, textTransform: 'uppercase', letterSpacing: 0.5 },
  splitWorkout: { fontSize: Typography.sizes.md, fontWeight: Typography.weights.bold },
  splitExercise: { fontSize: Typography.sizes.xs, color: Colors.text.secondary, lineHeight: Typography.sizes.xs * 1.4 },
  splitAction: { fontSize: Typography.sizes.xs, fontWeight: Typography.weights.semibold, color: Colors.text.primary, marginTop: 2 },

  splitEntryScreen: { paddingHorizontal: Spacing.md, paddingTop: Spacing.sm, paddingBottom: Spacing.xl, gap: Spacing.md },
  entryHero: { gap: 6, marginBottom: Spacing.xs },
  entryKicker: { fontSize: Typography.sizes.xs, fontWeight: Typography.weights.semibold, color: ACCENT, textTransform: 'uppercase', letterSpacing: 0.8 },
  entryTitle: { fontSize: Typography.sizes.xxl, fontWeight: Typography.weights.bold, color: Colors.text.primary },
  entrySub: { fontSize: Typography.sizes.md, color: Colors.text.secondary, lineHeight: Typography.sizes.md * 1.4 },
  entryTodayPill: { alignSelf: 'flex-start', paddingHorizontal: Spacing.md, paddingVertical: 8, borderRadius: BorderRadius.full, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, flexDirection: 'row', gap: 8, alignItems: 'center' },
  entryTodayLabel: { fontSize: Typography.sizes.xs, fontWeight: Typography.weights.semibold, color: Colors.text.tertiary, textTransform: 'uppercase' },
  entryTodayValue: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.semibold, color: Colors.text.primary },
  splitGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },

  // Log – empty state
  emptyWorkout: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.xl },
  emptyWorkoutTitle: { fontSize: Typography.sizes.xl, fontWeight: Typography.weights.bold, color: Colors.text.primary, marginTop: Spacing.sm },
  emptyWorkoutSub: { fontSize: Typography.sizes.md, color: Colors.text.secondary, textAlign: 'center' },
  startBtn: { marginTop: Spacing.md, backgroundColor: ACCENT, paddingVertical: 14, paddingHorizontal: 40, borderRadius: BorderRadius.lg, ...Shadows.md },
  startBtnText: { fontSize: Typography.sizes.md, fontWeight: Typography.weights.bold, color: '#FFF' },

  // Log – active workout
  logScroll: { paddingHorizontal: Spacing.md, paddingTop: Spacing.xs },
  workoutCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    alignItems: 'center',
    ...Shadows.md,
  },
  workoutNameDisplay: { fontSize: Typography.sizes.xl, fontWeight: Typography.weights.bold, color: Colors.text.primary },
  workoutDateLabel: { fontSize: Typography.sizes.xs, color: Colors.text.secondary, marginTop: 4, marginBottom: Spacing.sm },
  workoutNameInput: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
    borderBottomWidth: 1.5,
    borderBottomColor: ACCENT,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    minWidth: 200,
    textAlign: 'center',
  },
  timerDisplay: {
    fontSize: 52,
    fontWeight: Typography.weights.heavy,
    color: Colors.text.primary,
    letterSpacing: 2,
    marginVertical: Spacing.sm,
  },
  pausedLabel: { fontSize: Typography.sizes.xs, fontWeight: Typography.weights.semibold, color: Colors.modules.notes, letterSpacing: 1, marginBottom: Spacing.xs },
  workoutControls: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.xs },
  controlBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: Spacing.md, borderRadius: BorderRadius.md, borderWidth: 1, borderColor: Colors.border },
  controlBtnActive: { borderColor: ACCENT, backgroundColor: `${ACCENT}18` },
  controlBtnDanger: { borderColor: '#EF4444', backgroundColor: '#EF444418' },
  controlBtnText: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.semibold, color: Colors.text.secondary },

  // Exercise card
  exCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 3,
    marginBottom: Spacing.sm,
    paddingTop: Spacing.sm,
    overflow: 'visible',
    ...Shadows.sm,
  },
  exHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.md, paddingBottom: Spacing.xs, gap: Spacing.xs },
  exName: { flex: 1, fontSize: Typography.sizes.md, fontWeight: Typography.weights.semibold, color: Colors.text.primary },
  muscleBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: BorderRadius.full },
  muscleBadgeText: { fontSize: Typography.sizes.xs, fontWeight: Typography.weights.medium },
  setColHeaders: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.md, paddingBottom: 4 },
  setColHead: { fontSize: Typography.sizes.xs, fontWeight: Typography.weights.medium, color: Colors.text.tertiary, textAlign: 'center' },

  // Set row
  setRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.md, paddingVertical: 8, borderTopWidth: 1, borderTopColor: Colors.border, gap: Spacing.xs },
  setRowDone: { backgroundColor: '#34D39908' },
  setNumBox: { width: 28, alignItems: 'center' },
  setNum: { fontSize: Typography.sizes.sm, color: Colors.text.secondary, fontWeight: Typography.weights.medium },
  setNumDone: { color: '#34D399' },
  setInput: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 6,
    paddingHorizontal: 8,
    fontSize: Typography.sizes.md,
    color: Colors.text.primary,
    textAlign: 'center',
  },
  setInputDone: { borderColor: '#34D39944', color: Colors.text.secondary },
  setX: { fontSize: Typography.sizes.sm, color: Colors.text.tertiary, width: 14, textAlign: 'center' },
  setCheckBtn: { width: 34, alignItems: 'center', justifyContent: 'center' },
  addSetRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.border },
  addSetText: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.medium },

  // Add exercise
  addExBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    marginTop: Spacing.xs,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: ACCENT,
  },
  addExText: { fontSize: Typography.sizes.md, fontWeight: Typography.weights.semibold },

  // PR burst
  burstContainer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  prLabel: { color: '#FACC15', fontSize: 12, fontWeight: '700' },

  // Exercise picker modal
  pickerContainer: { flex: 1, backgroundColor: Colors.background },
  pickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.md, paddingTop: Spacing.lg, paddingBottom: Spacing.sm },
  pickerTitle: { fontSize: Typography.sizes.xl, fontWeight: Typography.weights.bold, color: Colors.text.primary },
  pickerSearch: { flexDirection: 'row', alignItems: 'center', marginHorizontal: Spacing.md, marginBottom: Spacing.sm, backgroundColor: Colors.card, borderRadius: BorderRadius.md, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: Spacing.sm, height: 44 },
  pickerSearchInput: { flex: 1, fontSize: Typography.sizes.md, color: Colors.text.primary },
  filterRow: { paddingHorizontal: Spacing.md, gap: Spacing.sm, paddingBottom: Spacing.sm },
  filterChip: { paddingHorizontal: Spacing.md, paddingVertical: 8, borderRadius: BorderRadius.full, borderWidth: 1 },
  filterChipText: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.semibold },
  catalogState: { alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: Spacing.lg, paddingHorizontal: Spacing.md },
  catalogStateTitle: { fontSize: Typography.sizes.sm, color: Colors.text.secondary, textAlign: 'center' },
  retryBtn: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: BorderRadius.md, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  retryBtnText: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.semibold, color: Colors.text.primary },
  pickerSectionHead: { paddingHorizontal: Spacing.md, paddingVertical: 6, borderLeftWidth: 3, marginLeft: Spacing.md, marginTop: Spacing.sm, marginBottom: 2 },
  pickerSectionTitle: { fontSize: Typography.sizes.xs, fontWeight: Typography.weights.semibold, textTransform: 'uppercase', letterSpacing: 0.6 },
  pickerRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.md, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.border },
  pickerExName: { fontSize: Typography.sizes.md, fontWeight: Typography.weights.medium, color: Colors.text.primary },
  pickerEquip: { fontSize: Typography.sizes.xs, color: Colors.text.tertiary, marginTop: 2 },

  // History tab
  tabContent: { paddingTop: Spacing.sm, paddingBottom: 100 },
  calContent: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, gap: 6 },
  calDay: { width: 46, alignItems: 'center', paddingVertical: 8, borderRadius: BorderRadius.md, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border },
  calDaySel: { backgroundColor: ACCENT, borderColor: ACCENT },
  calDayName: { fontSize: 10, fontWeight: Typography.weights.medium, color: Colors.text.tertiary, marginBottom: 2 },
  calDayNum: { fontSize: Typography.sizes.md, fontWeight: Typography.weights.semibold, color: Colors.text.primary, marginBottom: 4 },
  calDot: { width: 5, height: 5, borderRadius: 2.5 },
  histCard: { marginHorizontal: Spacing.md, marginTop: Spacing.sm, backgroundColor: Colors.card, borderRadius: BorderRadius.xl, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' },
  histCardHeader: { flexDirection: 'row', alignItems: 'center', padding: Spacing.md },
  histCardName: { fontSize: Typography.sizes.md, fontWeight: Typography.weights.semibold, color: Colors.text.primary, marginBottom: 4 },
  histMeta: { flexDirection: 'row', gap: Spacing.sm, flexWrap: 'wrap' },
  histMetaText: { fontSize: Typography.sizes.xs, color: Colors.text.secondary },
  histExercise: { paddingHorizontal: Spacing.md, paddingTop: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.border },
  histExName: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.semibold, color: Colors.text.primary, marginBottom: 4 },
  histSetRow: { fontSize: Typography.sizes.xs, color: Colors.text.secondary, marginBottom: 2, marginLeft: Spacing.sm },
  copyBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, margin: Spacing.md, paddingVertical: Spacing.sm, paddingHorizontal: Spacing.md, backgroundColor: `${ACCENT}18`, borderRadius: BorderRadius.md, borderWidth: 1, borderColor: `${ACCENT}44`, alignSelf: 'flex-start' },
  copyBtnText: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.semibold },
  histEmpty: { alignItems: 'center', paddingTop: 48, gap: Spacing.sm },
  histEmptyText: { fontSize: Typography.sizes.md, color: Colors.text.secondary },

  // PR cards
  prCard: { backgroundColor: Colors.card, borderRadius: BorderRadius.xl, borderWidth: 1, borderColor: Colors.border, borderLeftWidth: 3, marginBottom: Spacing.sm, padding: Spacing.md, ...Shadows.sm },
  prCardRow: { flexDirection: 'row', alignItems: 'flex-start' },
  prName: { fontSize: Typography.sizes.md, fontWeight: Typography.weights.semibold, color: Colors.text.primary, marginBottom: 2 },
  prRecord: { fontSize: Typography.sizes.lg, fontWeight: Typography.weights.bold, marginBottom: 2 },
  prDate: { fontSize: Typography.sizes.xs, color: Colors.text.tertiary },
  prChartWrap: { marginTop: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: Spacing.sm },
  prGroup: { paddingHorizontal: Spacing.md, marginBottom: Spacing.xs },
  prGroupHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.sm, marginTop: Spacing.xs },
  prGroupDot: { width: 8, height: 8, borderRadius: 4 },
  prGroupTitle: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.semibold, color: Colors.text.secondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  prEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.xl, paddingTop: 80 },
  prEmptyTitle: { fontSize: Typography.sizes.xl, fontWeight: Typography.weights.bold, color: Colors.text.primary, marginTop: Spacing.sm },
  prEmptySub: { fontSize: Typography.sizes.md, color: Colors.text.secondary, textAlign: 'center' },
});

