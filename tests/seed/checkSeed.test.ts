/** @jest-environment node */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const fromExport = resolve('scripts/seed/fromExport.ts');
const checkSeed = resolve('scripts/seed/check-seed.mjs');
const tsx = resolve('node_modules/tsx/dist/cli.mjs');
const xlsx = require.resolve('xlsx');

// A throwaway project folder holding only what the scripts read and write.
function folder() {
  const dir = mkdtempSync(join(tmpdir(), 'seed-'));
  mkdirSync(join(dir, 'assets/seed'), { recursive: true });
  return dir;
}
const run = (dir: string, ...args: string[]) => spawnSync(process.execPath, args, { cwd: dir, encoding: 'utf8' });
function exportFile(dir: string) {
  const X = require(xlsx);
  const book = X.utils.book_new();
  X.utils.book_append_sheet(book, X.utils.aoa_to_sheet([
    ['Last Name', 'First Name', 'Middle Name', 'Suffix', 'Office', 'Employment Status', 'Head of Office'],
    ['ZZTEST A', 'ALFA', '', '', 'GSO', 'Permanent', 'Yes'],
  ]), 'Employees');
  writeFileSync(join(dir, 'export.xlsx'), X.write(book, { type: 'buffer', bookType: 'xlsx' }));
}

test('a build is refused when the seed did not come from an export', () => {
  const dir = folder();
  writeFileSync(join(dir, 'assets/seed/employees.json'), JSON.stringify([{ lastName: 'ZZTEST' }]));
  const r = run(dir, checkSeed);
  expect(r.status).toBe(1);
  expect(r.stderr).toMatch(/seed:from-export/);
});

test('a build goes ahead with the seed an export just made, and says which', () => {
  const dir = folder();
  exportFile(dir);
  expect(run(dir, tsx, fromExport, 'export.xlsx').status).toBe(0);
  const r = run(dir, checkSeed);
  expect(r.status).toBe(0);
  expect(r.stdout).toMatch(/1 Employees from export\.xlsx/);
});

test('a build is refused when the seed changed after the export', () => {
  const dir = folder();
  exportFile(dir);
  run(dir, tsx, fromExport, 'export.xlsx');
  writeFileSync(join(dir, 'assets/seed/employees.json'), '[]');
  expect(run(dir, checkSeed).status).toBe(1);
});
