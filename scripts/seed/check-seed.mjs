// npm run build:apk: never upload a build whose seed is the empty placeholder.
import { readFileSync } from 'node:fs';
if (!JSON.parse(readFileSync('assets/seed/employees.json', 'utf8')).length) {
  console.error('Seed is empty: run npm run seed:from-export <file> first');
  process.exit(1);
}
