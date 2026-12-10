import { allOffices, OFFICE_NAMES, officeMembers, officeName, officeSummaries } from '../src/offices';
import type { Employee } from '../src/types';

const emp = (id: number, lastName: string, office: string, isHead = false): Employee => ({
  id, lastName, firstName: 'ALFA', middleName: '', suffix: '', office, status: 'Permanent', isHead,
});
// Roster order as listEmployees returns it: A–Z by last name.
const roster = [
  emp(1, 'BRAVO', 'HRMO', true),
  emp(2, 'CHARLIE', 'GSO'),
  emp(3, 'DELTA', 'HRMO'),
  emp(4, 'ECHO', 'GSO', true),
  emp(5, 'FOXTROT', 'MO'),
  emp(6, 'GOLF', 'HRMO', true),
];

test('every Office has its full name from the spec', () => {
  expect(Object.keys(OFFICE_NAMES)).toHaveLength(26);
  expect(OFFICE_NAMES.GSO).toBe('General Services Office');
  expect(OFFICE_NAMES.MASSO).toBe("Municipal Assessor's Office");
  expect(officeName('MDRRMO')).toBe('Municipal Disaster Risk Reduction and Management Office');
  expect(officeName('XYZ')).toBe('');
  expect(officeName('constructor')).toBe('');
});

test('lists only Offices that have Employees, A–Z, with counts and Heads of Office', () => {
  const s = officeSummaries(roster);
  expect(s.map((o) => [o.office, o.count, o.heads.map((h) => h.lastName)])).toEqual([
    ['GSO', 2, ['ECHO']],
    ['HRMO', 3, ['BRAVO', 'GOLF']],
    ['MO', 1, []],
  ]);
  expect(s[0].fullName).toBe('General Services Office');
});

test('an empty roster has no Offices', () => {
  expect(officeSummaries([])).toEqual([]);
});

test("an Office's Employees list Heads of Office first, then the rest A–Z", () => {
  expect(officeMembers(roster, 'HRMO').map((e) => e.lastName)).toEqual(['BRAVO', 'GOLF', 'DELTA']);
  expect(officeMembers(roster, 'GSO').map((e) => e.lastName)).toEqual(['ECHO', 'CHARLIE']);
});

test('an Office with no Employees has an empty list', () => {
  expect(officeMembers(roster, 'SB')).toEqual([]);
});

test('an added Office has its full name when the names include it', () => {
  const names = { ...OFFICE_NAMES, NEWOFC: 'New Office' };
  expect(officeName('NEWOFC', names)).toBe('New Office');
  expect(officeSummaries([emp(9, 'HOTEL', 'NEWOFC')], names)[0].fullName).toBe('New Office');
});

test('the Office picker lists every named Office, empty ones included, plus Offices in use, A–Z', () => {
  const list = allOffices([emp(9, 'HOTEL', 'XYZ')], { ...OFFICE_NAMES, NEWOFC: '' });
  expect(list).toHaveLength(28);
  expect(list).toContain('NEWOFC');
  expect(list).toContain('XYZ');
  expect(list).toEqual([...list].sort());
});
