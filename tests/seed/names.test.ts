import { cleanName, mapOffice, splitSuffix } from '../../scripts/seed/names';

test('names are trimmed, uppercase, with single spaces', () => {
  expect(cleanName('  dela  cruz ')).toBe('DELA CRUZ');
  expect(cleanName(null)).toBe('');
});

test('a suffix at the end of a name moves to the suffix field', () => {
  expect(splitSuffix('SANTOS JR.')).toEqual({ name: 'SANTOS', suffix: 'JR.' });
  expect(splitSuffix('REYES III')).toEqual({ name: 'REYES', suffix: 'III' });
  expect(splitSuffix('CRUZ SR')).toEqual({ name: 'CRUZ', suffix: 'SR' });
});

test('a name that only ends in suffix letters keeps them', () => {
  expect(splitSuffix('AGUINALDO')).toEqual({ name: 'AGUINALDO', suffix: '' });
  expect(splitSuffix('MARII')).toEqual({ name: 'MARII', suffix: '' });
});

test('source headers map to the approved Offices', () => {
  const cases: [string, string | null][] = [
    ['MAYORS OFFICE ', 'MO'],
    ["MAYOR'S OFFICE", 'MO'],
    ['SUB OFFICE/MO', 'MO'],
    ['OFFICE OF THE MAYOR', 'MO'],
    ['MARKET/MTO', 'MTO'],
    ['SLAUGHTER/MTO', 'MTO'],
    ['RHU', 'MHO'],
    ['MCR', 'LCR'],
    ['MPDC', 'MPDO'],
    ['ACCOUNTING OFFICE', 'MACCO'],
    ['PNP', 'PNP'],
    ['MSWDO', 'MSWDO'],
    ['XYZ OFFICE', null],
    ['LAST NAME', null],
  ];
  for (const [header, office] of cases) expect([header, mapOffice(header)]).toEqual([header, office]);
});
