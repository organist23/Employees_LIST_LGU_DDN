import { fireEvent, render, screen } from '@testing-library/react-native';
import Dashboard from '../src/app/(tabs)/dashboard';
import { RosterContext } from '../src/employees';
import { STATUSES } from '../src/types';
import { emp, renderApp, rosterValue } from './helpers/router';

// These tests only read the roster from context. Delete is covered in delete.test.tsx.
jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => ({}) }));

const roster = [
  emp(1, 'BRAVO', 'GSO', { status: 'Job Order' }),
  emp(2, 'CHARLIE', 'MO', { status: 'Permanent' }),
  emp(3, 'DELTA', 'MTO', { status: 'Job Order' }),
  emp(4, 'ECHO', 'HRMO', { status: 'Casual' }),
  emp(5, 'FOXTROT', 'SB', { status: 'Needs Review' }),
];

test('shows the total and every Employment Status count, zeros included', async () => {
  await renderApp(roster, '/dashboard');
  expect(await screen.findByLabelText('5 Employees in total')).toBeTruthy();
  for (const s of STATUSES) expect(screen.getByText(s)).toBeTruthy();
  expect(screen.getByLabelText('Job Order, 2 Employees')).toBeTruthy();
  expect(screen.getByLabelText('Contract of Service, 0 Employees')).toBeTruthy();
  expect(screen.getByLabelText('Co-terminous, 0 Employees')).toBeTruthy();
  expect(screen.getByLabelText('Casual, 1 Employee')).toBeTruthy();
});

test('tapping a status lists its Employees A–Z with their Office', async () => {
  await renderApp(roster, '/dashboard');
  await fireEvent.press(await screen.findByLabelText('Job Order, 2 Employees'));
  const names = await screen.findAllByTestId('employee-name');
  expect(names.map((n) => n.props.accessibilityLabel)).toEqual(['BRAVO, ALFA', 'DELTA, ALFA']);
  expect(screen.getByText('GSO')).toBeTruthy();
});

test('a status with 0 Employees opens an empty list', async () => {
  await renderApp(roster, '/status/Contract%20of%20Service');
  expect(await screen.findByText('No Employees with this status')).toBeTruthy();
});

test('an unknown status shows the empty list', async () => {
  await renderApp(roster, '/status/Foo');
  expect(await screen.findByText('No Employees with this status')).toBeTruthy();
});

test('tapping an Employee in a status list opens their details', async () => {
  await renderApp(roster, '/status/Casual');
  await fireEvent.press(await screen.findByLabelText('ECHO, ALFA'));
  expect(screen).toHavePathname('/employee/4');
});

test('counts follow the roster without a restart', async () => {
  const ui = (list: typeof roster) => (
    <RosterContext.Provider value={rosterValue(list)}>
      <Dashboard />
    </RosterContext.Provider>
  );
  await render(ui(roster));
  await screen.rerender(ui([...roster, emp(6, 'GOLF', 'MO', { status: 'Job Order' })]));
  expect(screen.getByLabelText('6 Employees in total')).toBeTruthy();
  expect(screen.getByLabelText('Job Order, 3 Employees')).toBeTruthy();
});
