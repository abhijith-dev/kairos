import type { SQLiteDatabase } from 'expo-sqlite';
import type {
  Workout,
  WorkoutSet,
  WorkoutHistory,
  PersonalRecord,
  MuscleGroup,
  ActiveExercise,
} from '@/types';

type WorkoutRow = {
  id: string;
  name: string;
  date: string;
  duration: number;
  notes: string | null;
};

type WorkoutSetRow = {
  id: string;
  workout_id: string;
  exercise: string;
  reps: number;
  weight: number;
  sets: number;
};

type WorkoutHistoryRow = {
  id: string;
  name: string;
  date: string;
  duration_seconds: number;
  exercises: string; // JSON string of ActiveExercise[]
  total_volume: number;
};

type PersonalRecordRow = {
  exercise_id: string;
  exercise_name: string;
  muscle_group: string;
  best_weight: number;
  best_reps: number;
  date: string;
  history: string; // JSON string
};

// ─── Workouts ─────────────────────────────────────────────────────────────────

export async function insertWorkout(db: SQLiteDatabase, w: Workout): Promise<void> {
  await db.runAsync(
    'INSERT INTO workouts (id, name, date, duration, notes) VALUES (?, ?, ?, ?, ?)',
    [w.id, w.name, w.date, w.duration, w.notes ?? null],
  );
  for (const s of w.sets) {
    await insertSet(db, s);
  }
}

export async function insertSet(db: SQLiteDatabase, s: WorkoutSet): Promise<void> {
  await db.runAsync(
    'INSERT INTO workout_sets (id, workout_id, exercise, reps, weight, sets) VALUES (?, ?, ?, ?, ?, ?)',
    [s.id, s.workoutId, s.exercise, s.reps, s.weight, s.sets],
  );
}

export async function getWorkouts(db: SQLiteDatabase): Promise<Workout[]> {
  const workoutRows = await db.getAllAsync<WorkoutRow>(
    'SELECT * FROM workouts ORDER BY date DESC',
  );
  const setRows = await db.getAllAsync<WorkoutSetRow>('SELECT * FROM workout_sets');
  return workoutRows.map((w) => ({
    id: w.id,
    name: w.name,
    date: w.date,
    duration: w.duration,
    notes: w.notes ?? undefined,
    sets: setRows
      .filter((s) => s.workout_id === w.id)
      .map((s) => ({
        id: s.id,
        workoutId: s.workout_id,
        exercise: s.exercise,
        reps: s.reps,
        weight: s.weight,
        sets: s.sets,
      })),
  }));
}

export async function deleteWorkout(db: SQLiteDatabase, id: string): Promise<void> {
  // workout_sets are removed by ON DELETE CASCADE in the schema
  await db.runAsync('DELETE FROM workouts WHERE id = ?', [id]);
}

// ─── Workout History ──────────────────────────────────────────────────────────

export async function insertWorkoutHistory(
  db: SQLiteDatabase,
  h: WorkoutHistory,
): Promise<void> {
  await db.runAsync(
    `INSERT OR REPLACE INTO workout_history
       (id, name, date, duration_seconds, exercises, total_volume)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [h.id, h.name, h.date, h.durationSeconds, JSON.stringify(h.exercises), h.totalVolume],
  );
}

export async function getWorkoutHistory(db: SQLiteDatabase): Promise<WorkoutHistory[]> {
  const rows = await db.getAllAsync<WorkoutHistoryRow>(
    'SELECT * FROM workout_history ORDER BY date DESC',
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    date: r.date,
    durationSeconds: r.duration_seconds,
    exercises: JSON.parse(r.exercises) as ActiveExercise[],
    totalVolume: r.total_volume,
  }));
}

// ─── Personal Records ─────────────────────────────────────────────────────────

export async function upsertPersonalRecord(
  db: SQLiteDatabase,
  pr: PersonalRecord,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO personal_records
       (exercise_id, exercise_name, muscle_group, best_weight, best_reps, date, history)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(exercise_id) DO UPDATE SET
       exercise_name = excluded.exercise_name,
       muscle_group  = excluded.muscle_group,
       best_weight   = excluded.best_weight,
       best_reps     = excluded.best_reps,
       date          = excluded.date,
       history       = excluded.history`,
    [
      pr.exerciseId,
      pr.exerciseName,
      pr.muscleGroup,
      pr.bestWeight,
      pr.bestReps,
      pr.date,
      JSON.stringify(pr.history),
    ],
  );
}

export async function getPRs(db: SQLiteDatabase): Promise<PersonalRecord[]> {
  const rows = await db.getAllAsync<PersonalRecordRow>('SELECT * FROM personal_records');
  return rows.map((r) => ({
    exerciseId: r.exercise_id,
    exerciseName: r.exercise_name,
    muscleGroup: r.muscle_group as MuscleGroup,
    bestWeight: r.best_weight,
    bestReps: r.best_reps,
    date: r.date,
    history: JSON.parse(r.history) as Array<{ date: string; weight: number; reps: number }>,
  }));
}
