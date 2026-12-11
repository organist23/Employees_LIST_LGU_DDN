/** @jest-environment node */
import * as XLSX from 'xlsx';
import { parseExport } from '../../scripts/seed/parse';
import { buildXlsx, exportRows } from '../../src/exportRoster';
import { EXPORT_HEADER as HEADER } from '../../src/types';
import type { Employee } from '../../src/types';

const e = (id: number, lastName: string, office: string, extra: Partial<Employee> = {}): Employee => ({
  id, lastName, firstName: 'ALFA', middleName: '', suffix: '', office, status: 'Permanent', isHead: false, ...extra,
});

// The rows as the script reads them back from a file the app exported.
const readBack = (rows: string[][]) => {
  const book = XLSX.read(buildXlsx(rows), { type: 'array' });
  return XLSX.utils.sheet_to_json<unknown[]>(book.Sheets[book.SheetNames[0]], { header: 1, defval: '' });
};

test('an export converts back into the same Employees', () => {
  const roster = [
    e(1, 'BRAVO', 'GSO', { isHead: true, status: 'Casual' }),
    e(2, 'CHARLIE', 'GSO', { middleName: 'CRUZ', suffix: 'JR.', status: 'Job Order' }),
    e(3, 'PEÑA', 'NEWOFC', { status: 'Needs Review' }),
  ];
  expect(parseExport(readBack(exportRows(roster)))).toEqual([
    { lastName: 'BRAVO', firstName: 'ALFA', middleName: '', suffix: '', office: 'GSO', status: 'Casual', isHead: true },
    { lastName: 'CHARLIE', firstName: 'ALFA', middleName: 'CRUZ', suffix: 'JR.', office: 'GSO', status: 'Job Order', isHead: false },
    { lastName: 'PEÑA', firstName: 'ALFA', middleName: '', suffix: '', office: 'NEWOFC', status: 'Needs Review', isHead: false },
  ]);
});

test('a row with an unknown Employment Status stops the conversion and names the row', () => {
  const rows = exportRows([e(1, 'BRAVO', 'GSO'), e(2, 'CHARLIE', 'GSO')]);
  rows[2][5] = 'Retired';
  expect(() => parseExport(readBack(rows))).toThrow(/row 3.*Retired/);
});

test('a row with an empty last name stops the conversion', () => {
  const rows = exportRows([e(1, 'BRAVO', 'GSO')]);
  rows[1][0] = '  ';
  expect(() => parseExport(readBack(rows))).toThrow(/row 2.*last name/i);
});

test('a file without the export header is refused', () => {
  expect(() => parseExport([['NO.', 'NAME'], ['1', 'BRAVO']])).toThrow(/not an Employees export/);
});

test('an export with no Employees is refused', () => {
  expect(() => parseExport(readBack([[...HEADER]]))).toThrow(/no Employees/);
});
