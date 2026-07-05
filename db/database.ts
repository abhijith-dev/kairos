import * as SQLite from 'expo-sqlite';
import { initializeDatabase } from './schema';

let _dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

/**
 * Returns the singleton SQLiteDatabase instance.
 * Opens the DB and runs all schema migrations on first call.
 */
export function getDB(): Promise<SQLite.SQLiteDatabase> {
  if (!_dbPromise) {
    _dbPromise = SQLite.openDatabaseAsync('kairos.db').then(async (db) => {
      // Run base schema from schema.ts
      await initializeDatabase(db);
      // Additional tables not covered by schema.ts
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS water_intake (
          date    TEXT PRIMARY KEY,
          glasses INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS workout_history (
          id               TEXT PRIMARY KEY,
          name             TEXT NOT NULL,
          date             TEXT NOT NULL,
          duration_seconds INTEGER NOT NULL,
          exercises        TEXT NOT NULL,
          total_volume     REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS personal_records (
          exercise_id   TEXT PRIMARY KEY,
          exercise_name TEXT NOT NULL,
          muscle_group  TEXT NOT NULL,
          best_weight   REAL NOT NULL,
          best_reps     INTEGER NOT NULL,
          date          TEXT NOT NULL,
          history       TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS _meta (
          key   TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );
      `);
      return db;
    });
  }
  return _dbPromise;
}
