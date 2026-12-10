import { formatName, searchEmployees } from '../src/search';
import type { Employee } from '../src/types';

let nextId = 1;
const emp = (lastName: string, firstName: string, middleName = '', suffix = ''): Employee => ({
  id: nextId++, lastName, firstName, middleName, suffix, office: 'MO', status: 'Job Order', isHead: false,
});

const all = [
  emp('DELA CRUZ', 'JUAN'),
  emp('PEÑA', 'MARIA', 'LOPEZ'),
  emp('STA. MARIA', 'ANA', 'B'),
  emp('SANTOS', 'JOSE', 'REYES', 'JR.'),
  emp('DE-LEON', 'ROSA', 'GARCIA'),
  emp('CRUZADO', 'LUIS', 'TAN'),
];
const names = (q: string) => searchEmployees(all, q).map((m) => formatName(m.employee));

test('an empty or blank search lists every Employee unhighlighted', () => {
  for (const q of ['', '   ']) {
    const ms = searchEmployees(all, q);
    expect(ms.map((m) => m.employee)).toEqual(all);
    expect(ms.every((m) => m.ranges.length === 0)).toBe(true);
  }
});

test('words match any part of the name in any order, ignoring case', () => {
  expect(names('dela cruz juan')).toEqual(['DELA CRUZ, JUAN']);
  expect(names('JUAN dela')).toEqual(['DELA CRUZ, JUAN']);
  expect(names('cruz')).toEqual(['DELA CRUZ, JUAN', 'CRUZADO, LUIS TAN']);
  expect(names('  jose   jr ')).toEqual(['SANTOS, JOSE REYES JR.']);
});

test('ñ matches n, and periods or hyphens match spaces', () => {
  expect(names('pena')).toEqual(['PEÑA, MARIA LOPEZ']);
  expect(names('sta maria')).toEqual(['STA. MARIA, ANA B']);
  expect(names('de leon')).toEqual(['DE-LEON, ROSA GARCIA']);
});

test('no match or a very long search returns nothing without failing', () => {
  expect(names('zzz')).toEqual([]);
  expect(names('a'.repeat(200))).toEqual([]);
});

test('full names have no stray spaces when parts are empty', () => {
  expect(formatName(all[0])).toBe('DELA CRUZ, JUAN');
  expect(formatName(all[3])).toBe('SANTOS, JOSE REYES JR.');
});

test('matched characters are reported as ranges of the full name', () => {
  expect(searchEmployees(all, 'cruz')[0].ranges).toEqual([[5, 9]]);
  expect(searchEmployees(all, 'juan dela')[0].ranges).toEqual([[0, 4], [11, 15]]);
  expect(searchEmployees(all, 'pena')[0].ranges).toEqual([[0, 4]]);
});

test('a character that lowercases to two characters does not shift the highlight', () => {
  const dotted = emp('İLAGAN', 'JUAN');
  expect(searchEmployees([dotted], 'juan')[0].ranges).toEqual([[8, 12]]);
});

test('searching about 410 Employees takes well under 5 ms per keystroke in Node', () => {
  const words = ['ALPHA', 'BRAVO', 'CHARLIE', 'DELTA', 'ECHO', 'FOXTROT', 'GOLF', 'HOTEL'];
  const big = Array.from({ length: 412 }, (_, i) =>
    emp(`${words[i % 8]}${words[(i >> 3) % 8]}`, words[(i * 3) % 8], words[(i * 5) % 8]),
  );
  const queries = ['a', 'al', 'alp', 'alpha b', 'echo go', 'del', 'x', 'hotel charlie'];
  const start = performance.now();
  for (let i = 0; i < 1000; i++) searchEmployees(big, queries[i % queries.length]);
  expect((performance.now() - start) / 1000).toBeLessThan(5);
});
