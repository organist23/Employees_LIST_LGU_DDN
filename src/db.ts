import type { SQLiteDatabase } from 'expo-sqlite';
import { STATUSES, type Employee, type SeedEmployee } from './types';

export type Db = Pick<SQLiteDatabase, 'execAsync' | 'withTransactionAsync'> & {
  runAsync(sql: string, params: (string | number)[]): Promise<{ changes: number }>;
  getAllAsync<T>(sql: string, params: (string | number)[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, params: (string | number)[]): Promise<T | null>;
};

export async function migrate(db: Db): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY,
      last_name TEXT NOT NULL,
      first_name TEXT NOT NULL,
      middle_name TEXT NOT NULL DEFAULT '',
      suffix TEXT NOT NULL DEFAULT '',
      office TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN (${STATUSES.map((s) => `'${s}'`).join(', ')})),
      is_head INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
    CREATE TABLE IF NOT EXISTS offices (abbr TEXT PRIMARY KEY, full_name TEXT NOT NULL DEFAULT '');
  `);
}

// Runs once per install: the meta flag outlives deleting every Employee, and a failed seed rolls back with it.
export async function seedIfEmpty(db: Db, seed: SeedEmployee[]): Promise<boolean> {
  // An empty seed (fresh clone before `npm run seed`) must not mark the install as seeded.
  if (seed.length === 0 || (await db.getFirstAsync("SELECT 1 FROM meta WHERE key = 'seeded'", []))) return false;
  await db.withTransactionAsync(async () => {
    for (const e of seed) {
      await db.runAsync(
        'INSERT INTO employees (last_name, first_name, middle_name, suffix, office, status, is_head) VALUES (?, ?, ?, ?, ?, ?, ?)',
        values(e),
      );
    }
    await db.runAsync("INSERT INTO meta (key, value) VALUES ('seeded', '1')", []);
  });
  return true;
}

type Row = {
  id: number; last_name: string; first_name: string; middle_name: string;
  suffix: string; office: string; status: Employee['status']; is_head: number;
};

export async function listEmployees(db: Db): Promise<Employee[]> {
  const rows = await db.getAllAsync<Row>('SELECT * FROM employees', []);
  // Sorted here, not in SQL: SQLite's BINARY order puts Ñ after Z.
  rows.sort((a, b) =>
    a.last_name.localeCompare(b.last_name) || a.first_name.localeCompare(b.first_name) || a.middle_name.localeCompare(b.middle_name));
  return rows.map((r) => ({
    id: r.id,
    lastName: r.last_name,
    firstName: r.first_name,
    middleName: r.middle_name,
    suffix: r.suffix,
    office: r.office,
    status: r.status,
    isHead: r.is_head === 1,
  }));
}

const values = (e: SeedEmployee) => [e.lastName, e.firstName, e.middleName, e.suffix, e.office, e.status, e.isHead ? 1 : 0];

export async function addEmployee(db: Db, e: SeedEmployee): Promise<number> {
  const row = await db.getFirstAsync<{ id: number }>(
    'INSERT INTO employees (last_name, first_name, middle_name, suffix, office, status, is_head) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id',
    values(e),
  );
  return row!.id;
}

export async function updateEmployee(db: Db, id: number, e: SeedEmployee): Promise<void> {
  await db.runAsync(
    'UPDATE employees SET last_name = ?, first_name = ?, middle_name = ?, suffix = ?, office = ?, status = ?, is_head = ? WHERE id = ?',
    [...values(e), id],
  );
}

export type AddedOffice = { abbr: string; fullName: string };

export async function listOffices(db: Db): Promise<AddedOffice[]> {
  const rows = await db.getAllAsync<{ abbr: string; full_name: string }>('SELECT abbr, full_name FROM offices ORDER BY abbr', []);
  return rows.map((r) => ({ abbr: r.abbr, fullName: r.full_name }));
}

export async function addOffice(db: Db, o: AddedOffice): Promise<void> {
  await db.runAsync('INSERT INTO offices (abbr, full_name) VALUES (?, ?)', [o.abbr, o.fullName]);
}

// One statement, so it is atomic: the chosen Employee becomes the only Head of Office of that Office.
// If they are no longer in that Office (a stale list), nothing changes and it throws.
export async function setHead(db: Db, office: string, id: number): Promise<void> {
  const { changes } = await db.runAsync(
    'UPDATE employees SET is_head = (id = ?) WHERE office = ? AND EXISTS (SELECT 1 FROM employees WHERE id = ? AND office = ?)',
    [id, office, id, office],
  );
  if (changes === 0) throw new Error('Employee is not in this Office');
}

// Permanent. Throws when nothing was deleted (a stale list), so the screen never reports a delete that didn't happen.
export async function deleteEmployee(db: Db, id: number): Promise<void> {
  const { changes } = await db.runAsync('DELETE FROM employees WHERE id = ?', [id]);
  if (changes === 0) throw new Error('Employee not found');
}
