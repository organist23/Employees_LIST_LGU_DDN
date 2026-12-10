import { DatabaseSync } from 'node:sqlite';
import type { Db } from '../../src/db';

// Real SQLite (Node's built-in) behind the expo-sqlite methods src/db.ts uses.
export function openTestDb(): Db {
  const sqlite = new DatabaseSync(':memory:');
  const db: Db = {
    execAsync: async (sql) => void sqlite.exec(sql),
    runAsync: async (sql, params = []) => sqlite.prepare(sql).run(...(params as any[])) as any,
    getAllAsync: async (sql, params = []) => sqlite.prepare(sql).all(...(params as any[])) as any,
    getFirstAsync: async (sql, params = []) => (sqlite.prepare(sql).get(...(params as any[])) ?? null) as any,
    withTransactionAsync: async (task) => {
      sqlite.exec('BEGIN');
      try {
        await task();
        sqlite.exec('COMMIT');
      } catch (e) {
        sqlite.exec('ROLLBACK');
        throw e;
      }
    },
  };
  return db;
}
