import { create } from 'zustand';
import {
  Transaction,
  Workout,
  Meal,
  Note,
  Goal,
  Habit,
  HabitLog,
  ActiveWorkout,
  ActiveExercise,
  ActiveSet,
  WorkoutHistory,
  PersonalRecord,
  MuscleGroup,
} from '@/types';
import {
  DUMMY_HABITS,
  DUMMY_HABIT_LOGS,
  DUMMY_GOALS,
  DUMMY_NOTES,
  DUMMY_TRANSACTIONS,
  DUMMY_MEALS,
  DUMMY_WORKOUT_HISTORY,
  DUMMY_PERSONAL_RECORDS,
} from '@/constants/dummyData';

// ─── Slice types ──────────────────────────────────────────────────────────────

interface MoneySlice {
  transactions: Transaction[];
  addTransaction: (t: Transaction) => void;
  removeTransaction: (id: string) => void;
}

interface GymSlice {
  workouts: Workout[];
  addWorkout: (w: Workout) => void;
  removeWorkout: (id: string) => void;
  workoutHistory: WorkoutHistory[];
  currentWorkout: ActiveWorkout | null;
  personalRecords: PersonalRecord[];
  newPR: { exerciseId: string; exerciseName: string } | null;
  startWorkout: (name: string) => void;
  pauseWorkout: () => void;
  resumeWorkout: () => void;
  endWorkout: () => void;
  renameCurrentWorkout: (name: string) => void;
  addExerciseToWorkout: (params: { exerciseId: string; name: string; muscleGroup: MuscleGroup }) => void;
  addSetToExercise: (exerciseId: string) => void;
  updateSetField: (exerciseId: string, setId: string, field: 'weight' | 'reps', value: number) => void;
  completeSet: (exerciseId: string, setId: string) => void;
  clearNewPR: () => void;
  copyWorkoutToLog: (historyId: string) => void;
}

interface FoodSlice {
  meals: Meal[];
  addMeal: (m: Meal) => void;
  removeMeal: (id: string) => void;
  waterIntake: Record<string, number>;
  setWaterGlasses: (date: string, glasses: number) => void;
}

interface NotesSlice {
  notes: Note[];
  addNote: (n: Note) => void;
  updateNote: (id: string, updates: Partial<Omit<Note, 'id'>>) => void;
  removeNote: (id: string) => void;
}

interface GoalsSlice {
  goals: Goal[];
  addGoal: (g: Goal) => void;
  updateGoalProgress: (id: string, progress: number) => void;
  toggleGoalComplete: (id: string) => void;
  removeGoal: (id: string) => void;
}

interface RoutineSlice {
  habits: Habit[];
  habitLogs: HabitLog[];
  addHabit: (h: Habit) => void;
  logHabit: (log: HabitLog) => void;
  toggleHabitLog: (habitId: string, date: string) => void;
  removeHabit: (id: string) => void;
}

type AppStore = MoneySlice & GymSlice & FoodSlice & NotesSlice & GoalsSlice & RoutineSlice;

// ─── Store ────────────────────────────────────────────────────────────────────

export const useAppStore = create<AppStore>((set) => ({
  // ── Money ──────────────────────────────────────────────────────────────────
  transactions: DUMMY_TRANSACTIONS,
  addTransaction: (t) =>
    set((state) => ({ transactions: [...state.transactions, t] })),
  removeTransaction: (id) =>
    set((state) => ({ transactions: state.transactions.filter((t) => t.id !== id) })),

  // ── Gym ────────────────────────────────────────────────────────────────────
  workouts: [],
  addWorkout: (w) => set((state) => ({ workouts: [...state.workouts, w] })),
  removeWorkout: (id) => set((state) => ({ workouts: state.workouts.filter((w) => w.id !== id) })),
  workoutHistory: DUMMY_WORKOUT_HISTORY,
  currentWorkout: null,
  personalRecords: DUMMY_PERSONAL_RECORDS,
  newPR: null,
  startWorkout: (name) => set(() => ({
    currentWorkout: {
      id: `wk${Date.now()}`,
      name,
      startTime: Date.now(),
      pausedDuration: 0,
      pausedAt: null,
      exercises: [],
      isActive: true,
      isPaused: false,
    },
  })),
  pauseWorkout: () => set((state) => {
    if (!state.currentWorkout?.isActive) return state;
    return { currentWorkout: { ...state.currentWorkout, isPaused: true, pausedAt: Date.now() } };
  }),
  resumeWorkout: () => set((state) => {
    if (!state.currentWorkout?.isPaused) return state;
    const extra = Date.now() - (state.currentWorkout.pausedAt ?? Date.now());
    return {
      currentWorkout: {
        ...state.currentWorkout,
        isPaused: false,
        pausedAt: null,
        pausedDuration: state.currentWorkout.pausedDuration + extra,
      },
    };
  }),
  endWorkout: () => set((state) => {
    if (!state.currentWorkout) return state;
    const w = state.currentWorkout;
    const now = Date.now();
    const totalPaused = w.isPaused
      ? w.pausedDuration + (now - (w.pausedAt ?? now))
      : w.pausedDuration;
    const durationSeconds = Math.max(0, Math.floor((now - w.startTime - totalPaused) / 1000));
    const totalVolume = w.exercises.reduce(
      (sum, ex) => sum + ex.sets.filter((s) => s.completed).reduce((s2, set) => s2 + set.weight * set.reps, 0),
      0,
    );
    const d = new Date();
    const dateStr = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    const entry: WorkoutHistory = { id: w.id, name: w.name, date: dateStr, durationSeconds, exercises: w.exercises, totalVolume };
    return { currentWorkout: null, workoutHistory: [entry, ...state.workoutHistory] };
  }),
  renameCurrentWorkout: (name) => set((state) => {
    if (!state.currentWorkout) return state;
    return { currentWorkout: { ...state.currentWorkout, name } };
  }),
  addExerciseToWorkout: ({ exerciseId, name, muscleGroup }) => set((state) => {
    if (!state.currentWorkout) return state;
    const newEx: ActiveExercise = {
      id: `ae${Date.now()}`,
      exerciseId,
      name,
      muscleGroup,
      sets: [{ id: `as${Date.now()}`, setNumber: 1, weight: 0, reps: 0, completed: false }],
    };
    return { currentWorkout: { ...state.currentWorkout, exercises: [...state.currentWorkout.exercises, newEx] } };
  }),
  addSetToExercise: (exerciseId) => set((state) => {
    if (!state.currentWorkout) return state;
    return {
      currentWorkout: {
        ...state.currentWorkout,
        exercises: state.currentWorkout.exercises.map((ex) => {
          if (ex.id !== exerciseId) return ex;
          const last = ex.sets[ex.sets.length - 1];
          return {
            ...ex,
            sets: [
              ...ex.sets,
              { id: `as${Date.now()}`, setNumber: ex.sets.length + 1, weight: last?.weight ?? 0, reps: last?.reps ?? 0, completed: false },
            ],
          };
        }),
      },
    };
  }),
  updateSetField: (exerciseId, setId, field, value) => set((state) => {
    if (!state.currentWorkout) return state;
    return {
      currentWorkout: {
        ...state.currentWorkout,
        exercises: state.currentWorkout.exercises.map((ex) => {
          if (ex.id !== exerciseId) return ex;
          return { ...ex, sets: ex.sets.map((s) => s.id !== setId ? s : { ...s, [field]: value }) };
        }),
      },
    };
  }),
  completeSet: (exerciseId, setId) => set((state) => {
    if (!state.currentWorkout) return state;
    const exercise = state.currentWorkout.exercises.find((ex) => ex.id === exerciseId);
    const completingSet = exercise?.sets.find((s) => s.id === setId);
    let newPR = state.newPR;
    let newPRs = state.personalRecords;
    if (exercise && completingSet && completingSet.weight > 0 && !completingSet.completed) {
      const existing = state.personalRecords.find((pr) => pr.exerciseId === exercise.exerciseId);
      if (!existing || completingSet.weight > existing.bestWeight) {
        newPR = { exerciseId: exercise.exerciseId, exerciseName: exercise.name };
        const d = new Date();
        const today = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
        const entry = { date: today, weight: completingSet.weight, reps: completingSet.reps };
        if (existing) {
          newPRs = state.personalRecords.map((pr) => pr.exerciseId !== exercise.exerciseId ? pr : {
            ...pr, bestWeight: completingSet.weight, bestReps: completingSet.reps, date: today, history: [...pr.history, entry],
          });
        } else {
          newPRs = [...state.personalRecords, {
            exerciseId: exercise.exerciseId, exerciseName: exercise.name, muscleGroup: exercise.muscleGroup,
            bestWeight: completingSet.weight, bestReps: completingSet.reps, date: today, history: [entry],
          }];
        }
      }
    }
    return {
      personalRecords: newPRs,
      newPR,
      currentWorkout: {
        ...state.currentWorkout,
        exercises: state.currentWorkout.exercises.map((ex) => {
          if (ex.id !== exerciseId) return ex;
          return { ...ex, sets: ex.sets.map((s) => s.id !== setId ? s : { ...s, completed: !s.completed }) };
        }),
      },
    };
  }),
  clearNewPR: () => set(() => ({ newPR: null })),
  copyWorkoutToLog: (historyId) => set((state) => {
    const h = state.workoutHistory.find((w) => w.id === historyId);
    if (!h) return state;
    const now = Date.now();
    return {
      currentWorkout: {
        id: `wk${now}`,
        name: `${h.name} (Copy)`,
        startTime: now,
        pausedDuration: 0,
        pausedAt: null,
        isActive: true,
        isPaused: false,
        exercises: h.exercises.map((ex, ei) => ({
          ...ex,
          id: `ae${now}${ei}`,
          sets: ex.sets.map((s, si) => ({ ...s, id: `as${now}${ei}${si}`, completed: false })),
        })),
      },
    };
  }),

  // ── Food ───────────────────────────────────────────────────────────────────
  meals: DUMMY_MEALS,
  addMeal: (m) =>
    set((state) => ({ meals: [...state.meals, m] })),
  removeMeal: (id) =>
    set((state) => ({ meals: state.meals.filter((m) => m.id !== id) })),
  waterIntake: {},
  setWaterGlasses: (date, glasses) =>
    set((state) => ({ waterIntake: { ...state.waterIntake, [date]: glasses } })),

  // ── Notes ──────────────────────────────────────────────────────────────────
  notes: DUMMY_NOTES,
  addNote: (n) =>
    set((state) => ({ notes: [...state.notes, n] })),
  updateNote: (id, updates) =>
    set((state) => ({
      notes: state.notes.map((n) => (n.id === id ? { ...n, ...updates } : n)),
    })),
  removeNote: (id) =>
    set((state) => ({ notes: state.notes.filter((n) => n.id !== id) })),

  // ── Goals ──────────────────────────────────────────────────────────────────
  goals: DUMMY_GOALS,
  addGoal: (g) =>
    set((state) => ({ goals: [...state.goals, g] })),
  updateGoalProgress: (id, progress) =>
    set((state) => ({
      goals: state.goals.map((g) => (g.id === id ? { ...g, progress } : g)),
    })),
  toggleGoalComplete: (id) =>
    set((state) => ({
      goals: state.goals.map((g) =>
        g.id === id ? { ...g, completed: !g.completed } : g,
      ),
    })),
  removeGoal: (id) =>
    set((state) => ({ goals: state.goals.filter((g) => g.id !== id) })),

  // ── Routine ────────────────────────────────────────────────────────────────
  habits: DUMMY_HABITS,
  habitLogs: DUMMY_HABIT_LOGS,
  addHabit: (h) =>
    set((state) => ({ habits: [...state.habits, h] })),
  logHabit: (log) =>
    set((state) => ({ habitLogs: [...state.habitLogs, log] })),
  toggleHabitLog: (habitId, date) =>
    set((state) => {
      const idx = state.habitLogs.findIndex(
        (l) => l.habitId === habitId && l.date === date,
      );
      if (idx >= 0) {
        const updated = [...state.habitLogs];
        updated[idx] = { ...updated[idx], completed: !updated[idx].completed };
        return { habitLogs: updated };
      }
      return {
        habitLogs: [
          ...state.habitLogs,
          { id: `hl${Date.now()}`, habitId, date, completed: true },
        ],
      };
    }),
  removeHabit: (id) =>
    set((state) => ({ habits: state.habits.filter((h) => h.id !== id) })),
}));
