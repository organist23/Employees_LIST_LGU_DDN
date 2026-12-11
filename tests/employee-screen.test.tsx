import { screen } from '@testing-library/react-native';
import { emp, renderApp } from './helpers/router';

// These tests only read the roster from context. Delete is covered in delete.test.tsx.
jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => ({}) }));

const roster = [
  emp(1, 'CRUZ', 'MTO', { firstName: 'ALAN', middleName: 'BAUTISTA', suffix: 'JR.', isHead: true }),
  emp(2, 'REYES', 'GSO', { firstName: 'ANA', status: 'Job Order' }),
  emp(3, 'SANTOS', 'XYZ'),
];

test('shows full name, Office with its full name, and Employment Status', async () => {
  await renderApp(roster, '/employee/1');
  expect(await screen.findByText('CRUZ, ALAN BAUTISTA JR.')).toBeTruthy();
  expect(screen.getByText('MTO')).toBeTruthy();
  expect(screen.getByText("Municipal Treasurer's Office")).toBeTruthy();
  expect(screen.getByText('Permanent')).toBeTruthy();
});

test('empty middle name and suffix leave no stray space or comma', async () => {
  await renderApp(roster, '/employee/2');
  expect(await screen.findByText('REYES, ANA')).toBeTruthy();
  expect(screen.getByText('Job Order')).toBeTruthy();
});

test('a Head of Office shows which Office they head', async () => {
  await renderApp(roster, '/employee/1');
  expect(await screen.findByText('Head of MTO')).toBeTruthy();
});

test('an Employee who is not a Head of Office shows no Head line', async () => {
  await renderApp(roster, '/employee/2');
  await screen.findByText('REYES, ANA');
  expect(screen.queryByText(/^Head/)).toBeNull();
});

test('an Employee in an unknown Office shows only its abbreviation', async () => {
  await renderApp(roster, '/employee/3');
  expect(await screen.findByText('XYZ')).toBeTruthy();
});

test('an Employee that no longer exists shows not found', async () => {
  await renderApp(roster, '/employee/999');
  expect(await screen.findByText('Employee not found')).toBeTruthy();
});
