import type { SQLiteDatabase } from 'expo-sqlite';
import type { Habit, HabitLog, HabitFrequency } from '@/types';

type HabitRow = {
  id: string;
  name: string;
  description: string;
  frequency: HabitFrequency;
  color: string;
  icon: string;
  created_at: string;
};

type HabitLogRow = {
  id: string;
  habit_id: string;
  date: string;
  completed: number; // 0 | 1
};

// ─── Habits ───────────────────────────────────────────────────────────────────

export async function insertHabit(db: SQLiteDatabase, h: Habit): Promise<void> {
  await db.runAsync(
    'INSERT INTO habits (id, name, description, frequency, color, icon, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [h.id, h.name, h.description, h.frequency, h.color, h.icon, h.createdAt],
  );
}

export async function getHabits(db: SQLiteDatabase): Promise<Habit[]> {
  const rows = await db.getAllAsync<HabitRow>(
    'SELECT * FROM habits ORDER BY created_at ASC',
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    frequency: r.frequency,
    color: r.color,
    icon: r.icon,
    createdAt: r.created_at,
  }));
}

export async function deleteHabit(db: SQLiteDatabase, id: string): Promise<void> {
  // habit_logs are removed by ON DELETE CASCADE in the schema
  await db.runAsync('DELETE FROM habits WHERE id = ?', [id]);
}

// ─── Habit logs ───────────────────────────────────────────────────────────────

export async function logHabitDone(db: SQLiteDatabase, log: HabitLog): Promise<void> {
  await db.runAsync(
    'INSERT OR REPLACE INTO habit_logs (id, habit_id, date, completed) VALUES (?, ?, ?, ?)',
    [log.id, log.habitId, log.date, log.completed ? 1 : 0],
  );
}

export async function toggleHabitLog(
  db: SQLiteDatabase,
  habitId: string,
  date: string,
): Promise<{ id: string; completed: boolean }> {
  const existing = await db.getFirstAsync<HabitLogRow>(
    'SELECT * FROM habit_logs WHERE habit_id = ? AND date = ?',
    [habitId, date],
  );
  if (existing) {
    const newCompleted = existing.completed === 0 ? 1 : 0;
    await db.runAsync(
      'UPDATE habit_logs SET completed = ? WHERE habit_id = ? AND date = ?',
      [newCompleted, habitId, date],
    );
    return { id: existing.id, completed: newCompleted === 1 };
  }
  const id = `hl${Date.now()}`;
  await db.runAsync(
    'INSERT INTO habit_logs (id, habit_id, date, completed) VALUES (?, ?, ?, ?)',
    [id, habitId, date, 1],
  );
  return { id, completed: true };
}

export async function getHabitLogs(db: SQLiteDatabase): Promise<HabitLog[]> {
  const rows = await db.getAllAsync<HabitLogRow>(
    'SELECT * FROM habit_logs ORDER BY date DESC',
  );
  return rows.map((r) => ({
    id: r.id,
    habitId: r.habit_id,
    date: r.date,
    completed: r.completed === 1,
  }));
}

// ─── Streaks ──────────────────────────────────────────────────────────────────

/**
 * Returns a map of habitId → current streak (consecutive completed days up to today).
 * Weekly habits use total completed log count as their streak value.
 */
export async function getStreaks(db: SQLiteDatabase): Promise<Record<string, number>> {
  const habits = await db.getAllAsync<{ id: string; frequency: HabitFrequency }>(
    'SELECT id, frequency FROM habits',
  );

  const today = new Date().toISOString().split('T')[0];
  const streaks: Record<string, number> = {};

  for (const habit of habits) {
    const logs = await db.getAllAsync<{ date: string }>(
      'SELECT date FROM habit_logs WHERE habit_id = ? AND completed = 1 ORDER BY date DESC',
      [habit.id],
    );

    if (habit.frequency === 'daily') {
      let streak = 0;
      let cursor = today;
      for (const log of logs) {
        if (log.date === cursor) {
          streak++;
          const d = new Date(cursor);
          d.setDate(d.getDate() - 1);
          cursor = d.toISOString().split('T')[0];
        } else {
          break;
        }
      }
      streaks[habit.id] = streak;
    } else {
      // Weekly habit: count total completed log entries as a running total
      streaks[habit.id] = logs.length;
    }
  }

  return streaks;
}
