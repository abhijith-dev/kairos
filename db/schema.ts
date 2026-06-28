import * as SQLite from 'expo-sqlite';

const DB_NAME = 'kairos.db';

export async function openDatabase(): Promise<SQLite.SQLiteDatabase> {
  return SQLite.openDatabaseAsync(DB_NAME);
}

export async function initializeDatabase(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS transactions (
      id          TEXT    PRIMARY KEY,
      amount      REAL    NOT NULL,
      category    TEXT    NOT NULL,
      description TEXT    NOT NULL,
      date        TEXT    NOT NULL,
      type        TEXT    NOT NULL CHECK(type IN ('income', 'expense'))
    );

    CREATE TABLE IF NOT EXISTS workouts (
      id       TEXT    PRIMARY KEY,
      name     TEXT    NOT NULL,
      date     TEXT    NOT NULL,
      duration INTEGER NOT NULL,
      notes    TEXT
    );

    CREATE TABLE IF NOT EXISTS workout_sets (
      id         TEXT    PRIMARY KEY,
      workout_id TEXT    NOT NULL,
      exercise   TEXT    NOT NULL,
      reps       INTEGER NOT NULL,
      weight     REAL    NOT NULL,
      sets       INTEGER NOT NULL,
      FOREIGN KEY (workout_id) REFERENCES workouts(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS meals (
      id        TEXT    PRIMARY KEY,
      name      TEXT    NOT NULL,
      calories  INTEGER NOT NULL,
      protein   REAL    NOT NULL,
      carbs     REAL    NOT NULL,
      fat       REAL    NOT NULL,
      date      TEXT    NOT NULL,
      meal_type TEXT    NOT NULL CHECK(meal_type IN ('breakfast', 'lunch', 'dinner', 'snack'))
    );

    CREATE TABLE IF NOT EXISTS notes (
      id         TEXT NOT NULL PRIMARY KEY,
      title      TEXT NOT NULL,
      content    TEXT NOT NULL,
      tags       TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS goals (
      id          TEXT    PRIMARY KEY,
      title       TEXT    NOT NULL,
      description TEXT    NOT NULL,
      target_date TEXT    NOT NULL,
      progress    INTEGER NOT NULL DEFAULT 0,
      category    TEXT    NOT NULL,
      completed   INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS milestones (
      id        TEXT    PRIMARY KEY,
      goal_id   TEXT    NOT NULL,
      title     TEXT    NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS habits (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      description TEXT NOT NULL,
      frequency   TEXT NOT NULL CHECK(frequency IN ('daily', 'weekly')),
      color       TEXT NOT NULL,
      icon        TEXT NOT NULL,
      created_at  TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS habit_logs (
      id        TEXT    PRIMARY KEY,
      habit_id  TEXT    NOT NULL,
      date      TEXT    NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
    );
  `);
}
