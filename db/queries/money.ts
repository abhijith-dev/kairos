import type { SQLiteDatabase } from 'expo-sqlite';
import type { Transaction } from '@/types';

type TransactionRow = {
  id: string;
  amount: number;
  category: string;
  description: string;
  date: string;
  type: 'income' | 'expense';
};

export async function insertTransaction(
  db: SQLiteDatabase,
  t: Transaction,
): Promise<void> {
  await db.runAsync(
    'INSERT INTO transactions (id, amount, category, description, date, type) VALUES (?, ?, ?, ?, ?, ?)',
    [t.id, t.amount, t.category, t.description, t.date, t.type],
  );
}

export async function getTransactions(db: SQLiteDatabase): Promise<Transaction[]> {
  const rows = await db.getAllAsync<TransactionRow>(
    'SELECT * FROM transactions ORDER BY date DESC',
  );
  return rows;
}

export async function deleteTransaction(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM transactions WHERE id = ?', [id]);
}
