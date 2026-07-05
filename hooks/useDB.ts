import { useEffect, useState } from 'react';
import { getDB } from '@/db/database';
import { useAppStore } from '@/store';

async function clearLegacySeedData(): Promise<void> {
  const db = await getDB();
  const legacySeeded = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM _meta WHERE key = 'seeded'",
  );
  const legacyCleared = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM _meta WHERE key = 'legacy_dummy_data_cleared'",
  );

  if (!legacySeeded || legacyCleared) {
    return;
  }

  await db.execAsync(`
    DELETE FROM transactions;
    DELETE FROM workout_sets;
    DELETE FROM workouts;
    DELETE FROM meals;
    DELETE FROM notes;
    DELETE FROM milestones;
    DELETE FROM goals;
    DELETE FROM habits;
    DELETE FROM habit_logs;
    DELETE FROM water_intake;
    DELETE FROM workout_history;
    DELETE FROM personal_records;
  `);

  await db.runAsync(
    "INSERT OR REPLACE INTO _meta (key, value) VALUES ('legacy_dummy_data_cleared', '1')",
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

/**
 * Initializes the SQLite database on app start.
 * Loads all persisted data into the Zustand store.
 * Returns `isReady` — true once the DB is initialized and store is hydrated.
 */
export function useDB(): { isReady: boolean } {
  const [isReady, setIsReady] = useState(false);
  const loadAllData = useAppStore((s) => s.loadAllData);

  useEffect(() => {
    async function initialize(): Promise<void> {
      await getDB();
      await clearLegacySeedData();
      await loadAllData();
      setIsReady(true);
    }

    initialize().catch(console.error);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { isReady };
}
