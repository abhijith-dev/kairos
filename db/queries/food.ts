import type { SQLiteDatabase } from 'expo-sqlite';
import type { Meal, MealType } from '@/types';

type MealRow = {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  date: string;
  meal_type: MealType;
};

type WaterRow = {
  date: string;
  glasses: number;
};

// ─── Meals ────────────────────────────────────────────────────────────────────

export async function insertMeal(db: SQLiteDatabase, m: Meal): Promise<void> {
  await db.runAsync(
    'INSERT INTO meals (id, name, calories, protein, carbs, fat, date, meal_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [m.id, m.name, m.calories, m.protein, m.carbs, m.fat, m.date, m.mealType],
  );
}

export async function getAllMeals(db: SQLiteDatabase): Promise<Meal[]> {
  const rows = await db.getAllAsync<MealRow>('SELECT * FROM meals ORDER BY date DESC');
  return rows.map(rowToMeal);
}

export async function getMealsForDate(db: SQLiteDatabase, date: string): Promise<Meal[]> {
  const rows = await db.getAllAsync<MealRow>(
    'SELECT * FROM meals WHERE date = ? ORDER BY meal_type ASC',
    [date],
  );
  return rows.map(rowToMeal);
}

export async function deleteMeal(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM meals WHERE id = ?', [id]);
}

function rowToMeal(r: MealRow): Meal {
  return {
    id: r.id,
    name: r.name,
    calories: r.calories,
    protein: r.protein,
    carbs: r.carbs,
    fat: r.fat,
    date: r.date,
    mealType: r.meal_type,
  };
}

// ─── Water intake ─────────────────────────────────────────────────────────────

export async function updateWaterIntake(
  db: SQLiteDatabase,
  date: string,
  glasses: number,
): Promise<void> {
  await db.runAsync(
    'INSERT OR REPLACE INTO water_intake (date, glasses) VALUES (?, ?)',
    [date, glasses],
  );
}

export async function getWaterIntake(db: SQLiteDatabase): Promise<Record<string, number>> {
  const rows = await db.getAllAsync<WaterRow>('SELECT * FROM water_intake');
  return Object.fromEntries(rows.map((r) => [r.date, r.glasses]));
}
