import type { SQLiteDatabase } from 'expo-sqlite';
import type { Goal, Milestone } from '@/types';

type GoalRow = {
  id: string;
  title: string;
  description: string;
  target_date: string;
  progress: number;
  category: string;
  completed: number; // 0 | 1
};

type MilestoneRow = {
  id: string;
  goal_id: string;
  title: string;
  completed: number; // 0 | 1
};

export async function insertGoal(db: SQLiteDatabase, g: Goal): Promise<void> {
  await db.runAsync(
    'INSERT INTO goals (id, title, description, target_date, progress, category, completed) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [g.id, g.title, g.description, g.targetDate, g.progress, g.category, g.completed ? 1 : 0],
  );
  for (const m of g.milestones) {
    await db.runAsync(
      'INSERT INTO milestones (id, goal_id, title, completed) VALUES (?, ?, ?, ?)',
      [m.id, m.goalId, m.title, m.completed ? 1 : 0],
    );
  }
}

export async function getGoals(db: SQLiteDatabase): Promise<Goal[]> {
  const goalRows = await db.getAllAsync<GoalRow>(
    'SELECT * FROM goals ORDER BY target_date ASC',
  );
  const milestoneRows = await db.getAllAsync<MilestoneRow>('SELECT * FROM milestones');
  return goalRows.map((g) => ({
    id: g.id,
    title: g.title,
    description: g.description,
    targetDate: g.target_date,
    progress: g.progress,
    category: g.category,
    completed: g.completed === 1,
    milestones: milestoneRows
      .filter((m) => m.goal_id === g.id)
      .map<Milestone>((m) => ({
        id: m.id,
        goalId: m.goal_id,
        title: m.title,
        completed: m.completed === 1,
      })),
  }));
}

export async function updateGoalProgress(
  db: SQLiteDatabase,
  id: string,
  progress: number,
): Promise<void> {
  await db.runAsync('UPDATE goals SET progress = ? WHERE id = ?', [progress, id]);
}

export async function updateGoalCompleted(
  db: SQLiteDatabase,
  id: string,
  completed: boolean,
): Promise<void> {
  await db.runAsync('UPDATE goals SET completed = ? WHERE id = ?', [completed ? 1 : 0, id]);
}

export async function deleteGoal(db: SQLiteDatabase, id: string): Promise<void> {
  // milestones are removed by ON DELETE CASCADE in the schema
  await db.runAsync('DELETE FROM goals WHERE id = ?', [id]);
}
