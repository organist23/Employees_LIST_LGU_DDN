// One-off: copy the real receiving workbooks into tests/fixtures with every name replaced.
// Keeps the real layout, merged headers and fills. Run: npx tsx scripts/seed/make-fixtures.ts
import ExcelJS from 'exceljs';

const WORDS = ['ALPHA', 'BRAVO', 'CHARLIE', 'DELTA', 'ECHO', 'FOXTROT', 'GOLF', 'HOTEL', 'INDIA', 'JULIET', 'KILO', 'LIMA', 'MIKE'];
let n = 0;
const fake = (orig: unknown) => {
  const s = String(orig ?? '').trim();
  if (!s) return s;
  if (s.replace('.', '').length === 1) return 'Q.'.slice(0, s.length); // keep middle initials as initials
  const suffix = s.match(/\s+(JR\.?|SR\.?|II|III|IV)$/)?.[0] ?? '';
  n++;
  return WORDS[n % WORDS.length] + WORDS[Math.floor(n / WORDS.length) % WORDS.length] + suffix;
};

function keepOnly(ws: ExcelJS.Worksheet, keep: (row: number) => boolean, nameCols: number[]) {
  ws.eachRow({ includeEmpty: true }, (row, i) => {
    if (!keep(i)) {
      row.eachCell({ includeEmpty: true }, (c) => {
        c.value = null;
        c.style = {};
      });
      return;
    }
    const isData = /^\d+$/.test(String((row.getCell(1).value as any)?.result ?? row.getCell(1).value ?? '').trim());
    if (isData) {
      for (const col of nameCols) row.getCell(col).value = fake(row.getCell(col).value);
      row.getCell(6).value = 900 + i; // ID No. column: fake value, the parser must ignore it
      row.getCell(7).value = null;
    }
  });
}

async function main() {
  const jo = new ExcelJS.Workbook();
  await jo.xlsx.readFile('sample_data/JO  RECEIVING.xlsx');
  const joWs = jo.worksheets[0];
  jo.worksheets.slice(1).forEach((w) => jo.removeWorksheet(w.id));
  keepOnly(joWs, (i) => i <= 30, [3, 4, 5]); // MAYORS OFFICE, SUB OFFICE/MO, start of MPDO
  // Planted: an unknown header with one row under it, and a name with ñ.
  joWs.getRow(32).getCell(3).value = 'XYZ OFFICE';
  joWs.getRow(33).values = ['1', null, 'ROMEO', 'S', 'TANGO', 999];
  joWs.getRow(6).getCell(5).value = 'PEÑA';
  joWs.getRow(7).getCell(4).value = null; // empty middle name
  joWs.getRow(31).values = ['2', null, null, null, null, 931]; // numbered row with no names, under MPDO
  joWs.getRow(9).getCell(5).value = { text: 'HYPERLINKED', hyperlink: 'mailto:x@example.com' };
  Object.assign(jo, { creator: 'fixture', lastModifiedBy: 'fixture', company: '', manager: '' });
  await jo.xlsx.writeFile('tests/fixtures/jo-receiving.xlsx');

  const pc = new ExcelJS.Workbook();
  await pc.xlsx.readFile('sample_data/PERMANENT AND CASUAL RECEIVING.xlsx');
  pc.worksheets.filter((w) => w.name !== 'RECEIVING COPY MAIN 2026').forEach((w) => pc.removeWorksheet(w.id));
  const pcWs = pc.getWorksheet('RECEIVING COPY MAIN 2026')!;
  let legend = 0;
  pcWs.eachRow((row, i) => {
    if (!legend && String(row.getCell(1).value ?? row.getCell(3).value ?? '').includes('HEAD OF OFFICES')) legend = i;
  });
  keepOnly(pcWs, (i) => i <= 30 || (legend > 0 && i >= legend), [3, 4, 5]);
  // Planted: one row with a fill outside the legend.
  pcWs.getRow(8).eachCell((c) => (c.fill = { type: 'pattern', pattern: 'solid', fgColor: { theme: 8 } }));
  // Planted: a numbered row after the legend, which must not be imported.
  pcWs.getRow(legend + 5).values = ['1', null, 'AFTERLEGEND', 'ROW', 'X', 999];
  pcWs.getRow(legend + 5).getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFF00' } };
  Object.assign(pc, { creator: 'fixture', lastModifiedBy: 'fixture', company: '', manager: '' });
  await pc.xlsx.writeFile('tests/fixtures/perm-casual.xlsx');
  console.log('fixtures written; PC legend at row', legend);
}

main();
