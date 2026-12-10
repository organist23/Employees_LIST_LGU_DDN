import { statusCounts } from '../src/status';
import type { Employee, EmploymentStatus } from '../src/types';

const emp = (id: number, status: EmploymentStatus): Employee => ({
  id, lastName: 'ALFA', firstName: 'BRAVO', middleName: '', suffix: '', office: 'MO', status, isHead: false,
});
const roster = [emp(1, 'Permanent'), emp(2, 'Job Order'), emp(3, 'Permanent'), emp(4, 'Needs Review')];

test('counts every Employment Status, zeros included, in the fixed order', () => {
  expect(statusCounts(roster).map((s) => [s.status, s.count])).toEqual([
    ['Permanent', 2], ['Casual', 0], ['Co-terminous', 0], ['Job Order', 1], ['Contract of Service', 0], ['Needs Review', 1],
  ]);
});

test('the status counts add up to the total', () => {
  expect(statusCounts(roster).reduce((n, s) => n + s.count, 0)).toBe(roster.length);
});

test('an empty roster has every status at 0', () => {
  expect(statusCounts([]).every((s) => s.count === 0)).toBe(true);
  expect(statusCounts([])).toHaveLength(6);
});
