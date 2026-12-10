// npm run seed: reads sample_data/, writes assets/seed/employees.json and docs/seed-report.md (both git-ignored, real names).
import ExcelJS from 'exceljs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { STATUSES, type SeedEmployee } from '../../src/types';
import { formatName } from '../../src/search';
import { parseJoReceiving, parsePermCasual, type SeedProblem } from './parse';

async function sheet(file: string, name?: string) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(file);
  const ws = name ? wb.getWorksheet(name) : wb.worksheets[0];
  if (!ws) throw new Error(`sheet ${name} not found in ${file}`);
  return ws;
}

const cell = (s: string) => s.replace(/\|/g, '\\|'); // keep Markdown tables intact

async function main() {
  const jo = parseJoReceiving(await sheet('sample_data/JO  RECEIVING.xlsx'));
  const pc = parsePermCasual(await sheet('sample_data/PERMANENT AND CASUAL RECEIVING.xlsx', 'RECEIVING COPY MAIN 2026'));
  const employees = [...jo.employees, ...pc.employees].sort(
    (a, b) => a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName),
  );
  const problems: SeedProblem[] = [...jo.problems, ...pc.problems];

  mkdirSync('assets/seed', { recursive: true });
  writeFileSync('assets/seed/employees.json', JSON.stringify(employees, null, 1));

  const offices = [...new Set(employees.map((e) => e.office))].sort();
  const count = (f: (e: SeedEmployee) => boolean) => employees.filter(f).length;
  const lines = [
    '# Seed report',
    '',
    `Built ${new Date().toISOString().slice(0, 10)} from \`JO  RECEIVING.xlsx\` (${jo.employees.length} Employees) and \`PERMANENT AND CASUAL RECEIVING.xlsx\` sheet "RECEIVING COPY MAIN 2026" (${pc.employees.length} Employees).`,
    '',
    `**Total: ${employees.length} Employees in ${offices.length} Offices.**`,
    '',
    '## Counts per Office and Employment Status',
    '',
    `| Office | ${STATUSES.join(' | ')} | Total |`,
    `|---|${STATUSES.map(() => '---:').join('|')}|---:|`,
    ...offices.map(
      (o) => `| ${o} | ${STATUSES.map((s) => count((e) => e.office === o && e.status === s) || '').join(' | ')} | ${count((e) => e.office === o)} |`,
    ),
    `| **Total** | ${STATUSES.map((s) => `**${count((e) => e.status === s)}**`).join(' | ')} | **${employees.length}** |`,
    '',
    `## Needs Review (${count((e) => e.status === 'Needs Review')})`,
    '',
    'Imported with status Needs Review. Set each one in the app after the seed.',
    '',
    '| Employee | Office | Why |',
    '|---|---|---|',
    ...employees
      .filter((e) => e.status === 'Needs Review')
      .map((e) => `| ${cell(formatName(e))} | ${e.office} | ${e.isHead ? 'Head of Office color' : 'color not in the legend'} |`),
    '',
    `## Rows to check (${problems.length})`,
    '',
  ];
  for (const reason of [...new Set(problems.map((p) => p.reason))]) {
    const ps = problems.filter((p) => p.reason === reason);
    lines.push(`### ${reason} (${ps.length})`, '', '| File | Row | Cells A–E |', '|---|---:|---|');
    for (const p of ps) lines.push(`| ${p.source === 'JO' ? 'JO' : 'Permanent/Casual'} | ${p.row} | ${cell(p.cells.filter(Boolean).join(' · '))} |`);
    lines.push('');
  }
  writeFileSync('docs/seed-report.md', lines.join('\n'));
  console.log(`${employees.length} employees (${jo.employees.length} JO, ${pc.employees.length} PC), ${problems.length} problems`);
}

main();
