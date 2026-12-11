import { File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';
import * as XLSX from 'xlsx';
import type { Employee } from './types';

const HEADER = ['Last Name', 'First Name', 'Middle Name', 'Suffix', 'Office', 'Employment Status', 'Head of Office'];

// The roster is A–Z by name, and a stable sort on Office alone keeps that order inside each Office.
export function exportRows(roster: Employee[]): string[][] {
  const sorted = [...roster].sort((a, b) => (a.office < b.office ? -1 : a.office > b.office ? 1 : 0));
  return [
    HEADER,
    ...sorted.map((e) => [e.lastName, e.firstName, e.middleName, e.suffix, e.office, e.status, e.isHead ? 'Yes' : '']),
  ];
}

const two = (n: number) => String(n).padStart(2, '0');

// The phone's local date, so an export at 11 PM carries today's date.
export const exportFileName = (now: Date) =>
  `lgu-employees-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}.xlsx`;

export function buildXlsx(rows: string[][]): Uint8Array {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows), 'Employees');
  return new Uint8Array(XLSX.write(book, { type: 'array', bookType: 'xlsx' }));
}

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

// Writes today's file to the app's cache, replacing an earlier export of the same day, then opens the share sheet.
export async function shareRoster(roster: Employee[]): Promise<void> {
  const file = new File(Paths.cache, exportFileName(new Date()));
  file.create({ overwrite: true });
  await file.write(buildXlsx(exportRows(roster)));
  await shareAsync(file.uri, { mimeType: XLSX_MIME, dialogTitle: 'Export to Excel' });
}
