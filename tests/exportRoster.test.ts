import * as XLSX from 'xlsx';
import { buildXlsx, exportFileName, exportRows } from '../src/exportRoster';
import type { Employee } from '../src/types';

const e = (id: number, lastName: string, office: string, extra: Partial<Employee> = {}): Employee => ({
  id, lastName, firstName: 'ALFA', middleName: '', suffix: '', office, status: 'Permanent', isHead: false, ...extra,
});

const HEADER = ['Last Name', 'First Name', 'Middle Name', 'Suffix', 'Office', 'Employment Status', 'Head of Office'];

test('export rows have the header, then every Employee by Office and last name', () => {
  // The roster arrives A–Z by name, as listEmployees returns it.
  const roster = [
    e(1, 'BRAVO', 'MO'),
    e(2, 'CHARLIE', 'GSO', { isHead: true, suffix: 'JR.' }),
    e(3, 'DELTA', 'GSO', { middleName: 'CRUZ', status: 'Job Order' }),
  ];
  expect(exportRows(roster)).toEqual([
    HEADER,
    ['CHARLIE', 'ALFA', '', 'JR.', 'GSO', 'Permanent', 'Yes'],
    ['DELTA', 'ALFA', 'CRUZ', '', 'GSO', 'Job Order', ''],
    ['BRAVO', 'ALFA', '', '', 'MO', 'Permanent', ''],
  ]);
});

test('an empty roster exports only the header', () => {
  expect(exportRows([])).toEqual([HEADER]);
});

test('the file name uses the local date', () => {
  expect(exportFileName(new Date(2026, 0, 5, 23, 59))).toBe('lgu-employees-2026-01-05.xlsx');
});

test('the xlsx file holds the rows as written, Ñ included', () => {
  const rows = [HEADER, ['PEÑA', 'ALFA', '', '', 'GSO', 'Casual', '']];
  const book = XLSX.read(buildXlsx(rows), { type: 'array' });
  expect(book.SheetNames).toEqual(['Employees']);
  expect(XLSX.utils.sheet_to_json(book.Sheets.Employees, { header: 1, defval: '' })).toEqual(rows);
});
