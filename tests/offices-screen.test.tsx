import { render, screen } from '@testing-library/react-native';
import Offices from '../src/app/(tabs)/offices';
import { RosterContext } from '../src/employees';
import { rosterValue } from './helpers/router';
import type { Employee } from '../src/types';

const emp = (id: number, lastName: string, office: string, isHead = false): Employee => ({
  id, lastName, firstName: 'ALFA', middleName: '', suffix: '', office, status: 'Permanent', isHead,
});
const roster = [
  emp(1, 'BRAVO', 'HRMO', true),
  emp(2, 'CHARLIE', 'GSO'),
  emp(3, 'DELTA', 'HRMO'),
  emp(4, 'ECHO', 'GSO', true),
  emp(5, 'FOXTROT', 'MO'),
  emp(6, 'GOLF', 'HRMO', true),
];

const ui = (list: Employee[]) => (
  <RosterContext.Provider value={rosterValue(list)}>
    <Offices />
  </RosterContext.Provider>
);

test('lists Offices A–Z with full name and Employee count', async () => {
  await render(ui(roster));
  expect(screen.getAllByTestId('office-abbr').map((t) => t.props.children)).toEqual(['GSO', 'HRMO', 'MO']);
  expect(screen.getByText('General Services Office')).toBeTruthy();
  expect(screen.getByText('2 Employees')).toBeTruthy();
  expect(screen.getByText('1 Employee')).toBeTruthy();
});

test('each Office shows its Head of Office', async () => {
  await render(ui(roster));
  expect(screen.getByText('Head: ECHO, ALFA')).toBeTruthy();
});

test('an Office with two Heads of Office lists both, comma-separated', async () => {
  await render(ui(roster));
  expect(screen.getByText('Head: BRAVO, ALFA, GOLF, ALFA')).toBeTruthy();
});

test('an Office with no Head of Office says so', async () => {
  await render(ui(roster));
  expect(screen.getAllByText('No Head of Office')).toHaveLength(1);
});

test('an Office with no Employees is not listed', async () => {
  await render(ui(roster));
  expect(screen.queryByText('SB')).toBeNull();
});

test('an unknown Office shows only its abbreviation', async () => {
  await render(ui([emp(9, 'HOTEL', 'XYZ')]));
  expect(screen.getByText('XYZ')).toBeTruthy();
  expect(screen.getByText('1 Employee')).toBeTruthy();
});

test('no Employees shows the empty state', async () => {
  await render(ui([]));
  expect(screen.getByText('No Employees yet')).toBeTruthy();
});

test('counts and Heads of Office follow the roster without a restart', async () => {
  await render(ui(roster));
  expect(screen.getByText('No Head of Office')).toBeTruthy();
  await screen.rerender(ui([...roster, emp(7, 'INDIA', 'MO', true)]));
  expect(screen.getByText('Head: INDIA, ALFA')).toBeTruthy();
  expect(screen.queryByText('No Head of Office')).toBeNull();
  expect(screen.getAllByText('3 Employees')).toHaveLength(1);
  expect(screen.getAllByText('2 Employees')).toHaveLength(2);
});
