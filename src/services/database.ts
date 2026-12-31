import * as SQLite from 'expo-sqlite';
import type { AIProvider, ChatMessage, ChatThread, MessageRole } from '@/types/chat';

const DATABASE_NAME = 'klien_ai_multi_model.db';
let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

function createId(): string {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
}

async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = (async () => {
      const database = await SQLite.openDatabaseAsync(DATABASE_NAME);
      await database.execAsync('PRAGMA foreign_keys = ON;');
      await database.execAsync(
        'CREATE TABLE IF NOT EXISTS threads (' +
          'id TEXT PRIMARY KEY NOT NULL, ' +
          'title TEXT NOT NULL, ' +
          'createdAt TEXT NOT NULL, ' +
          'updatedAt TEXT NOT NULL' +
        ');'
      );
      await database.execAsync(
        'CREATE TABLE IF NOT EXISTS messages (' +
          'id TEXT PRIMARY KEY NOT NULL, ' +
          'threadId TEXT NOT NULL, ' +
          "role TEXT NOT NULL CHECK (role IN ('user', 'assistant')), " +
          'content TEXT NOT NULL, ' +
          "provider TEXT NOT NULL CHECK (provider IN ('openai', 'anthropic', 'google')), " +
          'model TEXT NOT NULL, ' +
          'createdAt TEXT NOT NULL, ' +
          'FOREIGN KEY (threadId) REFERENCES threads(id) ON DELETE CASCADE' +
        ');'
      );
      await database.execAsync(
        'CREATE INDEX IF NOT EXISTS idx_messages_thread_created ' +
        'ON messages(threadId, createdAt);'
      );
      return database;
    })();
  }
  return databasePromise;
}

export async function createThread(): Promise<string> {
  const database = await getDatabase();
  const id = createId();
  const now = new Date().toISOString();
  await database.runAsync(
    'INSERT INTO threads (id, title, createdAt, updatedAt) VALUES (?, ?, ?, ?)',
    id,
    'Percakapan baru',
    now,
    now
  );
  return id;
}

export async function listThreads(): Promise<ChatThread[]> {
  const database = await getDatabase();
  return database.getAllAsync<ChatThread>(
    'SELECT t.id, t.title, t.createdAt, t.updatedAt, ' +
      'COUNT(m.id) AS messageCount, ' +
      '(SELECT content FROM messages WHERE threadId = t.id ORDER BY createdAt DESC LIMIT 1) AS preview, ' +
      '(SELECT provider FROM messages WHERE threadId = t.id ORDER BY createdAt DESC LIMIT 1) AS lastProvider ' +
      'FROM threads t LEFT JOIN messages m ON m.threadId = t.id ' +
      'GROUP BY t.id ORDER BY t.updatedAt DESC'
  );
}

export async function listMessages(threadId: string): Promise<ChatMessage[]> {
  const database = await getDatabase();
  return database.getAllAsync<ChatMessage>(
    'SELECT id, threadId, role, content, provider, model, createdAt ' +
      'FROM messages WHERE threadId = ? ORDER BY createdAt ASC',
    threadId
  );
}

export async function saveMessage(
  threadId: string,
  role: MessageRole,
  content: string,
  provider: AIProvider,
  model: string
): Promise<ChatMessage> {
  const database = await getDatabase();
  const message: ChatMessage = {
    id: createId(),
    threadId,
    role,
    content,
    provider,
    model,
    createdAt: new Date().toISOString(),
  };
  await database.runAsync(
    'INSERT INTO messages (id, threadId, role, content, provider, model, createdAt) ' +
      'VALUES (?, ?, ?, ?, ?, ?, ?)',
    message.id,
    message.threadId,
    message.role,
    message.content,
    message.provider,
    message.model,
    message.createdAt
  );
  await database.runAsync(
    'UPDATE threads SET updatedAt = ? WHERE id = ?',
    message.createdAt,
    threadId
  );
  return message;
}

export async function renameThread(threadId: string, title: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(
    'UPDATE threads SET title = ?, updatedAt = ? WHERE id = ?',
    title.trim().slice(0, 80) || 'Percakapan baru',
    new Date().toISOString(),
    threadId
  );
}

export async function deleteThread(threadId: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM threads WHERE id = ?', threadId);
}
