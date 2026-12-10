/** @jest-environment node */
import ExcelJS from 'exceljs';
import { parseJoReceiving, parsePermCasual } from '../../scripts/seed/parse';

// Expected values counted by hand from an openpyxl dump of the fixtures, not from the parser.
async function sheet(file: string) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(`tests/fixtures/${file}`);
  return wb.worksheets[0];
}

const countBy = <T,>(xs: T[], key: (x: T) => string) =>
  xs.reduce<Record<string, number>>((m, x) => ((m[key(x)] = (m[key(x)] ?? 0) + 1), m), {});

describe('JO receiving', () => {
  test('imports every Employee under its Office as Job Order', async () => {
    const { employees } = await parseJoReceiving(await sheet('jo-receiving.xlsx'));
    expect(countBy(employees, (e) => e.office)).toEqual({ MO: 23, MPDO: 1 });
    expect(employees.every((e) => e.status === 'Job Order' && !e.isHead)).toBe(true);
  });

  test('reads first, middle and last name from their columns', async () => {
    const { employees } = await parseJoReceiving(await sheet('jo-receiving.xlsx'));
    expect(employees[0]).toEqual({
      lastName: 'DELTAALPHA', firstName: 'BRAVOALPHA', middleName: 'CHARLIEALPHA',
      suffix: '', office: 'MO', status: 'Job Order', isHead: false,
    });
    expect(employees[1].lastName).toBe('PEÑA');
    expect(employees[2].middleName).toBe('');
    expect(employees[10].middleName).toBe('Q.');
    // row 21: formula counter plus a second counter column
    expect(employees[15]).toMatchObject({ firstName: 'GOLFDELTA', lastName: 'INDIADELTA', office: 'MO' });
  });

  test('a row under an unknown header is reported, not imported', async () => {
    const { employees, problems } = await parseJoReceiving(await sheet('jo-receiving.xlsx'));
    expect(employees.some((e) => e.lastName === 'TANGO')).toBe(false);
    expect(problems).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ source: 'JO', row: 32, reason: 'unknown header' }),
        expect.objectContaining({ source: 'JO', row: 33, reason: 'no office' }),
      ]),
    );
  });

  test('never stores the ID No.', async () => {
    const { employees } = await parseJoReceiving(await sheet('jo-receiving.xlsx'));
    expect(JSON.stringify(employees)).not.toMatch(/90\d|91\d|92\d|999/);
  });

  test('a numbered row with no names is reported, not imported', async () => {
    const { employees, problems } = await parseJoReceiving(await sheet('jo-receiving.xlsx'));
    expect(employees.filter((e) => e.office === 'MPDO')).toHaveLength(1);
    expect(employees.some((e) => !e.lastName && !e.firstName)).toBe(false);
    expect(problems).toEqual(expect.arrayContaining([expect.objectContaining({ row: 31, reason: 'no name' })]));
  });

  test('a name stored as a link is still read', async () => {
    const { employees } = await parseJoReceiving(await sheet('jo-receiving.xlsx'));
    expect(employees[4]).toMatchObject({ firstName: 'ALPHABRAVO', lastName: 'HYPERLINKED' });
  });
});

describe('Permanent/Casual receiving', () => {
  test('imports every Employee under its Office', async () => {
    const { employees } = await parsePermCasual(await sheet('perm-casual.xlsx'));
    expect(countBy(employees, (e) => e.office)).toEqual({ MO: 15, HRMO: 2, MPDO: 6 });
  });

  test('Employment Status comes from the row color', async () => {
    const { employees } = await parsePermCasual(await sheet('perm-casual.xlsx'));
    expect(countBy(employees, (e) => e.status)).toEqual({
      'Co-terminous': 2, Permanent: 4, Casual: 9, 'Needs Review': 8,
    });
  });

  test('Head of Office rows are marked and need review', async () => {
    const { employees } = await parsePermCasual(await sheet('perm-casual.xlsx'));
    const heads = employees.filter((e) => e.isHead);
    expect(heads.map((e) => [e.lastName, e.office, e.status])).toEqual([
      ['MIKEINDIA', 'HRMO', 'Needs Review'],
      ['FOXTROTJULIET', 'MPDO', 'Needs Review'],
    ]);
  });

  test('a color outside the legend is reported and needs review', async () => {
    const { employees, problems } = await parsePermCasual(await sheet('perm-casual.xlsx'));
    const unknown = problems.filter((p) => p.reason === 'unknown color').map((p) => p.row);
    expect(unknown).toEqual([8, 9, 10, 25, 26, 27]);
    expect(employees.find((e) => e.lastName === 'DELTAGOLF')?.status).toBe('Needs Review');
  });

  test('a suffix written in the last name moves to the suffix field', async () => {
    const { employees } = await parsePermCasual(await sheet('perm-casual.xlsx'));
    expect(employees[0]).toMatchObject({ lastName: 'HOTELFOXTROT', suffix: 'JR.', firstName: 'INDIAFOXTROT' });
  });

  test('the legend rows are not imported or reported', async () => {
    const { employees, problems } = await parsePermCasual(await sheet('perm-casual.xlsx'));
    expect(employees.some((e) => /PERMANENT|CASUAL|HEAD OF/.test(e.lastName))).toBe(false);
    expect(problems.some((p) => p.row >= 194)).toBe(false);
    expect(employees.some((e) => e.lastName === 'AFTERLEGEND')).toBe(false);
  });
});
