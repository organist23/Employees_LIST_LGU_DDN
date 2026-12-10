import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import RootLayout from '../src/app/_layout';
import TabsLayout from '../src/app/(tabs)/_layout';
import Search from '../src/app/(tabs)/index';
import Offices from '../src/app/(tabs)/offices';
import EmployeeDetail from '../src/app/employee/[id]';
import OfficeScreen from '../src/app/office/[office]';

export const routes = {
  _layout: RootLayout,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': Search,
  '(tabs)/offices': Offices,
  'office/[office]': OfficeScreen,
  'employee/[id]': EmployeeDetail,
};

// Native boundary only: the SQLite engine and font loading. Everything above them is real.
const rows = [
  { id: 1, last_name: 'CRUZ', first_name: 'ALAN', middle_name: '', suffix: '', office: 'MTO', status: 'Permanent', is_head: 0 },
];
const mockDb = {
  execAsync: jest.fn(async () => {}),
  runAsync: jest.fn(async () => {}),
  getFirstAsync: jest.fn(async () => ({ 1: 1 })), // already seeded
  withTransactionAsync: jest.fn(async (task: () => Promise<void>) => task()),
  getAllAsync: jest.fn(),
};

jest.mock('expo-sqlite', () => {
  const React = require('react');
  return {
    SQLiteProvider: ({ children, onInit, onError }: any) => {
      const [ready, setReady] = React.useState(false);
      React.useEffect(() => {
        onInit(mockDb).then(() => setReady(true), onError);
      }, []);
      return ready ? children : null;
    },
    useSQLiteContext: () => mockDb,
  };
});
jest.mock('@expo-google-fonts/atkinson-hyperlegible', () => ({
  useFonts: () => [true],
  AtkinsonHyperlegible_400Regular: 1,
  AtkinsonHyperlegible_700Bold: 2,
}));

test('a failed roster read shows the error screen, and Retry loads the roster', async () => {
  mockDb.getAllAsync.mockRejectedValueOnce(new Error('disk I/O error')).mockResolvedValue(rows);
  await renderRouter(routes);
  expect(await screen.findByText("Couldn't load employees")).toBeTruthy();
  await fireEvent.press(screen.getByText('Retry'));
  expect(await screen.findByLabelText('CRUZ, ALAN')).toBeTruthy();
});

test('the roster appears after loading', async () => {
  mockDb.getAllAsync.mockResolvedValue(rows);
  await renderRouter(routes);
  expect(await screen.findByLabelText('CRUZ, ALAN')).toBeTruthy();
});

test('the Offices tab opens from the tab bar', async () => {
  mockDb.getAllAsync.mockResolvedValue(rows);
  await renderRouter(routes);
  await fireEvent.press(await screen.findByLabelText(/^Offices, tab/));
  expect(await screen.findByText('MTO')).toBeTruthy();
  expect(screen.getByText("Municipal Treasurer's Office")).toBeTruthy();
});

test('CW-1: a seeded Employee is found by name and opened', async () => {
  mockDb.getAllAsync.mockResolvedValue(rows);
  await renderRouter(routes);
  await fireEvent.changeText(await screen.findByLabelText('Search employees'), 'cruz');
  await fireEvent.press(screen.getByLabelText('CRUZ, ALAN'));
  expect(await screen.findByText("Municipal Treasurer's Office")).toBeTruthy();
  expect(screen.getByText('Employment Status')).toBeTruthy();
});
