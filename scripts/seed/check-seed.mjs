// npm run build:apk: build only the seed that seed:from-export wrote, unchanged since (never the original or an empty seed).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
const seed = readFileSync('assets/seed/employees.json', 'utf8');
const mark = existsSync('assets/seed/from-export.json') && JSON.parse(readFileSync('assets/seed/from-export.json', 'utf8'));
if (!mark || mark.sha256 !== createHash('sha256').update(seed).digest('hex')) {
  console.error('The seed is not from an Expo Go export: run npm run seed:from-export <file> first');
  process.exit(1);
}
console.log(`Building with ${mark.count} Employees from ${mark.file} (converted ${mark.date})`);
