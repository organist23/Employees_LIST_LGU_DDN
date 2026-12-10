import type { Employee, SeedEmployee } from './types';

export type Match = { employee: Employee; ranges: [number, number][] };

export function formatName(e: SeedEmployee): string {
  return `${e.lastName}, ${[e.firstName, e.middleName, e.suffix].filter(Boolean).join(' ')}`;
}

// Same length as the input, so match positions are positions in the displayed name.
function fold(s: string): string {
  return Array.from(s, (c) => c.normalize('NFD')[0].toLowerCase()).join(''); // Ñ → n
}

function normalize(s: string): string {
  return fold(s).replace(/\s+/g, ' ').trim();
}

// Folding every name on every keystroke measured ~6 ms per search on this PC under load; fold each Employee once.
const cache = new WeakMap<Employee, { name: string; hay: string }>();
function folded(e: Employee) {
  let v = cache.get(e);
  if (!v) cache.set(e, (v = { name: formatName(e), hay: fold(formatName(e)) }));
  return v;
}

export function searchEmployees(all: Employee[], query: string): Match[] {
  const words = normalize(query).split(' ').filter(Boolean);
  if (words.length === 0) return all.map((employee) => ({ employee, ranges: [] }));
  const matches: Match[] = [];
  for (const employee of all) {
    const { name, hay } = folded(employee);
    const ranges: [number, number][] = [];
    for (const w of words) {
      const at = hay.indexOf(w);
      if (at < 0) break;
      ranges.push([at, at + w.length]);
    }
    if (ranges.length === words.length) matches.push({ employee, ranges: ranges.sort((a, b) => a[0] - b[0]) });
  }
  return matches;
}
