// npm install: create an empty seed when missing, so a fresh clone typechecks and starts. `npm run seed` fills it.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
const file = 'assets/seed/employees.json';
if (!existsSync(file)) {
  mkdirSync('assets/seed', { recursive: true });
  writeFileSync(file, '[]\n');
}
