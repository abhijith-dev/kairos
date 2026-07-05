export interface Transaction {
  id: string;
  amount: number;
  category: string;
  description: string;
  date: string; // ISO date string YYYY-MM-DD
  type: 'income' | 'expense';
}

export interface WorkoutSet {
  id: string;
  workoutId: string;
  exercise: string;
  reps: number;
  weight: number; // kg
  sets: number;
}

export interface Workout {
  id: string;
  name: string;
  date: string; // ISO date string YYYY-MM-DD
  duration: number; // minutes
  sets: WorkoutSet[];
  notes?: string;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface Meal {
  id: string;
  name: string;
  calories: number;
  protein: number; // grams
  carbs: number; // grams
  fat: number; // grams
  date: string; // ISO date string YYYY-MM-DD
  mealType: MealType;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: string; // ISO datetime string
  updatedAt: string; // ISO datetime string
}

export interface Milestone {
  id: string;
  goalId: string;
  title: string;
  completed: boolean;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  targetDate: string; // ISO date string YYYY-MM-DD
  progress: number; // 0–100
  category: string;
  completed: boolean;
  milestones: Milestone[];
}

export type HabitFrequency = 'daily' | 'weekly';

export interface Habit {
  id: string;
  name: string;
  description: string;
  frequency: HabitFrequency;
  color: string;
  icon: string;
  createdAt: string; // ISO datetime string
}

export interface HabitLog {
  id: string;
  habitId: string;
  date: string; // ISO date string YYYY-MM-DD
  completed: boolean;
}

export interface FoodItem {
  id: string;
  name: string;
  calories: number;
  protein: number; // grams
  carbs: number;   // grams
  fat: number;     // grams
  serving: string; // e.g. "100g"
}

// ─── Gym ─────────────────────────────────────────────────────────────────────

export type MuscleGroup = 'Chest' | 'Back' | 'Shoulders' | 'Arms' | 'Legs' | 'Core';

export interface GymExercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: string;
}

export interface ActiveSet {
  id: string;
  setNumber: number;
  weight: number;
  reps: number;
  completed: boolean;
}

export interface ActiveExercise {
  id: string;
  exerciseId: string;
  name: string;
  muscleGroup: MuscleGroup;
  sets: ActiveSet[];
}

export interface ActiveWorkout {
  id: string;
  name: string;
  workoutDate: string;
  startTime: number;      // Date.now() ms
  pausedDuration: number; // total ms paused
  pausedAt: number | null;
  exercises: ActiveExercise[];
  isActive: boolean;
  isPaused: boolean;
}

export interface WorkoutHistory {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  durationSeconds: number;
  exercises: ActiveExercise[];
  totalVolume: number; // kg
}

export interface PersonalRecord {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  bestWeight: number;
  bestReps: number;
  date: string;
  history: Array<{ date: string; weight: number; reps: number }>;
}
