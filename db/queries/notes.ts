import type { SQLiteDatabase } from 'expo-sqlite';
import type { Note } from '@/types';

type NoteRow = {
  id: string;
  title: string;
  content: string;
  tags: string; // JSON string of string[]
  created_at: string;
  updated_at: string;
};

export async function insertNote(db: SQLiteDatabase, n: Note): Promise<void> {
  await db.runAsync(
    'INSERT INTO notes (id, title, content, tags, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    [n.id, n.title, n.content, JSON.stringify(n.tags), n.createdAt, n.updatedAt],
  );
}

export async function getNotes(db: SQLiteDatabase): Promise<Note[]> {
  const rows = await db.getAllAsync<NoteRow>(
    'SELECT * FROM notes ORDER BY updated_at DESC',
  );
  return rows.map(rowToNote);
}

export async function updateNote(
  db: SQLiteDatabase,
  id: string,
  updates: Partial<Omit<Note, 'id'>>,
): Promise<void> {
  const fields: string[] = [];
  const values: (string | number)[] = [];

  if (updates.title !== undefined) {
    fields.push('title = ?');
    values.push(updates.title);
  }
  if (updates.content !== undefined) {
    fields.push('content = ?');
    values.push(updates.content);
  }
  if (updates.tags !== undefined) {
    fields.push('tags = ?');
    values.push(JSON.stringify(updates.tags));
  }
  if (updates.updatedAt !== undefined) {
    fields.push('updated_at = ?');
    values.push(updates.updatedAt);
  }

  if (fields.length === 0) return;
  values.push(id);
  await db.runAsync(`UPDATE notes SET ${fields.join(', ')} WHERE id = ?`, values);
}

export async function deleteNote(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM notes WHERE id = ?', [id]);
}

function rowToNote(r: NoteRow): Note {
  return {
    id: r.id,
    title: r.title,
    content: r.content,
    tags: JSON.parse(r.tags) as string[],
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}
