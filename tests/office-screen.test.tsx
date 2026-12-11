import { fireEvent, screen } from '@testing-library/react-native';
import { emp, renderApp } from './helpers/router';

// These tests only read the roster from context. Writes are covered in set-head.test.tsx.
jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => ({}) }));

const roster = [
  emp(1, 'BRAVO', 'HRMO', { isHead: true }),
  emp(2, 'CHARLIE', 'GSO'),
  emp(3, 'DELTA', 'HRMO', { status: 'Casual' }),
  emp(4, 'GOLF', 'HRMO', { isHead: true }),
];

test('an Office lists its Heads of Office first with the Head tag, then the rest A–Z', async () => {
  await renderApp(roster, '/office/HRMO');
  const names = await screen.findAllByTestId('employee-name');
  expect(names.map((n) => n.props.accessibilityLabel)).toEqual(['BRAVO, ALFA', 'GOLF, ALFA', 'DELTA, ALFA']);
  expect(screen.getAllByText('Head')).toHaveLength(2);
  expect(screen.getByText('Casual')).toBeTruthy();
});

test("shows the Office's full name", async () => {
  await renderApp(roster, '/office/HRMO');
  expect(await screen.findByText('Human Resource Management Office')).toBeTruthy();
});

test('tapping an Employee opens their details', async () => {
  await renderApp(roster, '/office/HRMO');
  await fireEvent.press(await screen.findByLabelText('DELTA, ALFA'));
  expect(screen).toHavePathname('/employee/3');
});

test('an Office with no Employees says so', async () => {
  await renderApp(roster, '/office/SB');
  expect(await screen.findByText('No Employees in this Office')).toBeTruthy();
});
