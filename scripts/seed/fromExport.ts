// npm run seed:from-export <file>: turns an Expo Go export (Dashboard → Export to Excel) into assets/seed/employees.json (git-ignored, real names).
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import * as XLSX from 'xlsx';
import { STATUSES } from '../../src/types';
import { parseExport } from './parse';

const file = process.argv[2];
if (!file) throw new Error('Usage: npm run seed:from-export <export.xlsx>');
const book = XLSX.read(readFileSync(file));
const employees = parseExport(XLSX.utils.sheet_to_json<unknown[]>(book.Sheets[book.SheetNames[0]], { header: 1, defval: '' }));
const seed = JSON.stringify(employees, null, 1);
writeFileSync('assets/seed/employees.json', seed);
// check-seed.mjs builds only this exact seed, so a stale or hand-made seed never ships.
const sha256 = createHash('sha256').update(seed).digest('hex');
writeFileSync('assets/seed/from-export.json', JSON.stringify({ file: basename(file), date: new Date().toISOString().slice(0, 10), count: employees.length, sha256 }));
console.log(`${employees.length} Employees, ${employees.filter((e) => e.isHead).length} Heads of Office`);
for (const s of STATUSES) console.log(`  ${s}: ${employees.filter((e) => e.status === s).length}`);
