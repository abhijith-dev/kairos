import { create } from 'zustand';
import type {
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
import { getDB } from '@/db/database';
import { insertTransaction, getTransactions, deleteTransaction } from '@/db/queries/money';
import {
  insertWorkout,
  getWorkouts,
  deleteWorkout,
  insertWorkoutHistory,
  getWorkoutHistory,
  upsertPersonalRecord,
  getPRs,
} from '@/db/queries/gym';
import {
  insertMeal,
  getAllMeals,
  deleteMeal,
  updateWaterIntake,
  getWaterIntake,
} from '@/db/queries/food';
import {
  insertNote,
  getNotes,
  updateNote as dbUpdateNote,
  deleteNote,
} from '@/db/queries/notes';
import {
  insertGoal,
  getGoals,
  updateGoalProgress as dbUpdateGoalProgress,
  updateGoalCompleted,
  deleteGoal,
} from '@/db/queries/goals';
import {
  insertHabit,
  getHabits,
  deleteHabit,
  logHabitDone,
  toggleHabitLog as dbToggleHabitLog,
  getHabitLogs,
} from '@/db/queries/routine';

// ─── Slice types ──────────────────────────────────────────────────────────────

interface MoneySlice {
  transactions: Transaction[];
  addTransaction: (t: Transaction) => Promise<void>;
  removeTransaction: (id: string) => Promise<void>;
}

interface GymSlice {
  workouts: Workout[];
  addWorkout: (w: Workout) => Promise<void>;
  removeWorkout: (id: string) => Promise<void>;
  workoutHistory: WorkoutHistory[];
  currentWorkout: ActiveWorkout | null;
  personalRecords: PersonalRecord[];
  newPR: { exerciseId: string; exerciseName: string } | null;
  startWorkout: (name: string, workoutDate?: string) => void;
  pauseWorkout: () => void;
  resumeWorkout: () => void;
  endWorkout: () => Promise<void>;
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
  addMeal: (m: Meal) => Promise<void>;
  removeMeal: (id: string) => Promise<void>;
  waterIntake: Record<string, number>;
  setWaterGlasses: (date: string, glasses: number) => Promise<void>;
}

interface NotesSlice {
  notes: Note[];
  addNote: (n: Note) => Promise<void>;
  updateNote: (id: string, updates: Partial<Omit<Note, 'id'>>) => Promise<void>;
  removeNote: (id: string) => Promise<void>;
}

interface GoalsSlice {
  goals: Goal[];
  addGoal: (g: Goal) => Promise<void>;
  updateGoalProgress: (id: string, progress: number) => Promise<void>;
  toggleGoalComplete: (id: string) => Promise<void>;
  removeGoal: (id: string) => Promise<void>;
}

interface RoutineSlice {
  habits: Habit[];
  habitLogs: HabitLog[];
  addHabit: (h: Habit) => Promise<void>;
  logHabit: (log: HabitLog) => Promise<void>;
  toggleHabitLog: (habitId: string, date: string) => Promise<void>;
  removeHabit: (id: string) => Promise<void>;
}

interface HydrationSlice {
  /** Loads all persisted data from SQLite into the store. Called by useDB on app start. */
  loadAllData: () => Promise<void>;
}

type AppStore = MoneySlice & GymSlice & FoodSlice & NotesSlice & GoalsSlice & RoutineSlice & HydrationSlice;

// ─── Store ────────────────────────────────────────────────────────────────────

export const useAppStore = create<AppStore>((set, get) => ({
  // ── Hydration ─────────────────────────────────────────────────────────────
  loadAllData: async () => {
    const db = await getDB();
    const [
      transactions,
      workouts,
      workoutHistory,
      personalRecords,
      meals,
      waterIntake,
      notes,
      goals,
      habits,
      habitLogs,
    ] = await Promise.all([
      getTransactions(db),
      getWorkouts(db),
      getWorkoutHistory(db),
      getPRs(db),
      getAllMeals(db),
      getWaterIntake(db),
      getNotes(db),
      getGoals(db),
      getHabits(db),
      getHabitLogs(db),
    ]);
    set({
      transactions,
      workouts,
      workoutHistory,
      personalRecords,
      meals,
      waterIntake,
      notes,
      goals,
      habits,
      habitLogs,
    });
  },

  // ── Money ──────────────────────────────────────────────────────────────────
  transactions: [],
  addTransaction: async (t) => {
    const db = await getDB();
    await insertTransaction(db, t);
    set((state) => ({ transactions: [...state.transactions, t] }));
  },
  removeTransaction: async (id) => {
    const db = await getDB();
    await deleteTransaction(db, id);
    set((state) => ({ transactions: state.transactions.filter((t) => t.id !== id) }));
  },

  // ── Gym ────────────────────────────────────────────────────────────────────
  workouts: [],
  addWorkout: async (w) => {
    const db = await getDB();
    await insertWorkout(db, w);
    set((state) => ({ workouts: [...state.workouts, w] }));
  },
  removeWorkout: async (id) => {
    const db = await getDB();
    await deleteWorkout(db, id);
    set((state) => ({ workouts: state.workouts.filter((w) => w.id !== id) }));
  },
  workoutHistory: [],
  currentWorkout: null,
  personalRecords: [],
  newPR: null,
  startWorkout: (name, workoutDate = new Date().toISOString().slice(0, 10)) => set(() => ({
    currentWorkout: {
      id: `wk${Date.now()}`,
      name,
      workoutDate,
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
  endWorkout: async () => {
    const w = get().currentWorkout;
    if (!w) return;
    const now = Date.now();
    const totalPaused = w.isPaused
      ? w.pausedDuration + (now - (w.pausedAt ?? now))
      : w.pausedDuration;
    const durationSeconds = Math.max(0, Math.floor((now - w.startTime - totalPaused) / 1000));
    const totalVolume = w.exercises.reduce(
      (sum, ex) => sum + ex.sets.filter((s) => s.completed).reduce((s2, s) => s2 + s.weight * s.reps, 0),
      0,
    );
    const entry: WorkoutHistory = {
      id: w.id,
      name: w.name,
      date: w.workoutDate,
      durationSeconds,
      exercises: w.exercises,
      totalVolume,
    };

    // Persist workout history and any new PRs
    const db = await getDB();
    await insertWorkoutHistory(db, entry);
    for (const pr of get().personalRecords) {
      await upsertPersonalRecord(db, pr);
    }

    set((state) => ({ currentWorkout: null, workoutHistory: [entry, ...state.workoutHistory] }));
  },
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
        const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const histEntry = { date: today, weight: completingSet.weight, reps: completingSet.reps };
        if (existing) {
          newPRs = state.personalRecords.map((pr) => pr.exerciseId !== exercise.exerciseId ? pr : {
            ...pr, bestWeight: completingSet.weight, bestReps: completingSet.reps, date: today, history: [...pr.history, histEntry],
          });
        } else {
          newPRs = [...state.personalRecords, {
            exerciseId: exercise.exerciseId, exerciseName: exercise.name, muscleGroup: exercise.muscleGroup,
            bestWeight: completingSet.weight, bestReps: completingSet.reps, date: today, history: [histEntry],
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
  meals: [],
  addMeal: async (m) => {
    const db = await getDB();
    await insertMeal(db, m);
    set((state) => ({ meals: [...state.meals, m] }));
  },
  removeMeal: async (id) => {
    const db = await getDB();
    await deleteMeal(db, id);
    set((state) => ({ meals: state.meals.filter((m) => m.id !== id) }));
  },
  waterIntake: {},
  setWaterGlasses: async (date, glasses) => {
    const db = await getDB();
    await updateWaterIntake(db, date, glasses);
    set((state) => ({ waterIntake: { ...state.waterIntake, [date]: glasses } }));
  },

  // ── Notes ──────────────────────────────────────────────────────────────────
  notes: [],
  addNote: async (n) => {
    const db = await getDB();
    await insertNote(db, n);
    set((state) => ({ notes: [...state.notes, n] }));
  },
  updateNote: async (id, updates) => {
    const db = await getDB();
    await dbUpdateNote(db, id, updates);
    set((state) => ({
      notes: state.notes.map((n) => (n.id === id ? { ...n, ...updates } : n)),
    }));
  },
  removeNote: async (id) => {
    const db = await getDB();
    await deleteNote(db, id);
    set((state) => ({ notes: state.notes.filter((n) => n.id !== id) }));
  },

  // ── Goals ──────────────────────────────────────────────────────────────────
  goals: [],
  addGoal: async (g) => {
    const db = await getDB();
    await insertGoal(db, g);
    set((state) => ({ goals: [...state.goals, g] }));
  },
  updateGoalProgress: async (id, progress) => {
    const db = await getDB();
    await dbUpdateGoalProgress(db, id, progress);
    set((state) => ({
      goals: state.goals.map((g) => (g.id === id ? { ...g, progress } : g)),
    }));
  },
  toggleGoalComplete: async (id) => {
    const goal = get().goals.find((g) => g.id === id);
    if (!goal) return;
    const newCompleted = !goal.completed;
    const db = await getDB();
    await updateGoalCompleted(db, id, newCompleted);
    set((state) => ({
      goals: state.goals.map((g) => (g.id === id ? { ...g, completed: newCompleted } : g)),
    }));
  },
  removeGoal: async (id) => {
    const db = await getDB();
    await deleteGoal(db, id);
    set((state) => ({ goals: state.goals.filter((g) => g.id !== id) }));
  },

  // ── Routine ────────────────────────────────────────────────────────────────
  habits: [],
  habitLogs: [],
  addHabit: async (h) => {
    const db = await getDB();
    await insertHabit(db, h);
    set((state) => ({ habits: [...state.habits, h] }));
  },
  logHabit: async (log) => {
    const db = await getDB();
    await logHabitDone(db, log);
    set((state) => ({ habitLogs: [...state.habitLogs, log] }));
  },
  toggleHabitLog: async (habitId, date) => {
    const db = await getDB();
    const result = await dbToggleHabitLog(db, habitId, date);
    set((state) => {
      const idx = state.habitLogs.findIndex(
        (l) => l.habitId === habitId && l.date === date,
      );
      if (idx >= 0) {
        const updated = [...state.habitLogs];
        updated[idx] = { ...updated[idx], completed: result.completed };
        return { habitLogs: updated };
      }
      return {
        habitLogs: [
          ...state.habitLogs,
          { id: result.id, habitId, date, completed: result.completed },
        ],
      };
    });
  },
  removeHabit: async (id) => {
    const db = await getDB();
    await deleteHabit(db, id);
    set((state) => ({ habits: state.habits.filter((h) => h.id !== id) }));
  },
}));
