import type { Cell, Row, Worksheet } from 'exceljs';
import { EXPORT_HEADER as HEADER, STATUSES, type EmploymentStatus, type SeedEmployee } from '../../src/types';
import { cleanName, mapOffice, splitSuffix } from './names';

export type SeedProblem = { source: 'JO' | 'PC'; row: number; reason: string; cells: string[] };
type Parsed = { employees: SeedEmployee[]; problems: SeedProblem[] };

// Rows that are titles, column headings or the color legend, never Offices.
const NOT_A_HEADER = /RECEIV|^NO\.?$|LAST NAME|FIRST NAME|MIDDLE NAME|\b20\d\d\b|^HEAD OF OFFICES|^CO-TERMINOUS$|^PERMANENT$|^CASUAL$/;

const text = (c: Cell) => {
  const v = c.value as any;
  return cleanName(v && typeof v === 'object' ? (v.result ?? v.text ?? v.richText?.map((t: any) => t.text).join('') ?? '') : v);
};

// A counter column holds a number, a numeric text, or a formula (fixtures lose formula results).
const isCounter = (c: Cell) => {
  const v = c.value as any;
  return typeof v === 'number' || /^\d+$/.test(String(v ?? '').trim()) || (v && typeof v === 'object' && ('formula' in v || 'sharedFormula' in v));
};

const suspect = (name: string) => !name || name.length === 1 || /\d/.test(name);

function walk(
  ws: Worksheet,
  source: 'JO' | 'PC',
  toEmployee: (row: Row) => { last: string; first: string; middle: string; status: EmploymentStatus; isHead: boolean; problem?: string },
): Parsed {
  const employees: SeedEmployee[] = [];
  const problems: SeedProblem[] = [];
  let office: string | null = null;
  let done = false;
  ws.eachRow((row, n) => {
    if (done) return;
    const cells = [1, 2, 3, 4, 5].map((i) => text(row.getCell(i)));
    const report = (reason: string) => problems.push({ source, row: n, reason, cells });
    if (isCounter(row.getCell(1)) || isCounter(row.getCell(2))) {
      if (!office) return report('no office');
      const e = toEmployee(row);
      if (!e.last && !e.first && !e.middle) return report('no name');
      const last = splitSuffix(e.last);
      const middle = splitSuffix(e.middle);
      employees.push({
        lastName: last.name,
        firstName: e.first,
        middleName: middle.name,
        suffix: last.suffix || middle.suffix,
        office,
        status: e.status,
        isHead: e.isHead,
      });
      if (e.problem) report(e.problem);
      if (suspect(last.name) || suspect(e.first)) report('suspect name');
      return;
    }
    const header = cells[2] || cells[0];
    if (/^HEAD OF OFFICES/.test(header)) return void (done = true); // color legend: end of the roster
    if (!header || NOT_A_HEADER.test(header)) return;
    office = mapOffice(header);
    if (!office) report('unknown header');
  });
  return { employees, problems };
}

export function parseJoReceiving(ws: Worksheet): Parsed {
  return walk(ws, 'JO', (row) => ({
    first: text(row.getCell(3)),
    middle: text(row.getCell(4)),
    last: text(row.getCell(5)),
    status: 'Job Order',
    isHead: false,
  }));
}

// Legend in the Permanent/Casual sheet. Approved in spec.md Assumptions.
function statusFromFill(c: Cell): { status: EmploymentStatus; isHead: boolean; problem?: string } {
  const color = (c.fill as any)?.fgColor ?? {};
  if (color.argb === 'FFFFFF00') return { status: 'Permanent', isHead: false };
  if (color.argb === 'FF92D050') return { status: 'Co-terminous', isHead: false };
  if (color.theme === 4 && Math.abs((color.tint ?? 0) - 0.4) < 0.05) return { status: 'Casual', isHead: false };
  if (color.theme === 5 && !color.tint) return { status: 'Needs Review', isHead: true };
  return { status: 'Needs Review', isHead: false, problem: 'unknown color' };
}

export function parsePermCasual(ws: Worksheet): Parsed {
  return walk(ws, 'PC', (row) => ({
    last: text(row.getCell(3)),
    first: text(row.getCell(4)),
    middle: text(row.getCell(5)),
    ...statusFromFill(row.getCell(3)),
  }));
}

// An Expo Go export (US-9) back into the seed (US-11). Any bad row stops it: a skipped row would be a lost Employee.
export function parseExport(rows: unknown[][]): SeedEmployee[] {
  const cells = (r: unknown[]) => r.map((c) => String(c ?? '').trim());
  if (cells(rows[0] ?? []).slice(0, HEADER.length).join('|') !== HEADER.join('|')) throw new Error('This file is not an Employees export');
  const employees: SeedEmployee[] = [];
  rows.slice(1).forEach((r, i) => {
    const [lastName, firstName = '', middleName = '', suffix = '', office = '', status = '', head = ''] = cells(r);
    if (!cells(r).some(Boolean)) return;
    const row = i + 2;
    if (!lastName) throw new Error(`row ${row}: empty last name`);
    if (!office) throw new Error(`row ${row}: empty Office`);
    if (!STATUSES.includes(status as EmploymentStatus)) throw new Error(`row ${row}: unknown Employment Status "${status}"`);
    if (head !== 'Yes' && head !== '') throw new Error(`row ${row}: Head of Office must be Yes or empty, not "${head}"`);
    employees.push({ lastName, firstName, middleName, suffix, office, status: status as EmploymentStatus, isHead: head === 'Yes' });
  });
  if (!employees.length) throw new Error('The export has no Employees');
  return employees;
}
