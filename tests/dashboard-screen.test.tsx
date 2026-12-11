import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { shareAsync } from 'expo-sharing';
import * as XLSX from 'xlsx';
import Dashboard from '../src/app/(tabs)/dashboard';
import { RosterContext } from '../src/employees';
import { STATUSES } from '../src/types';
import { emp, renderApp, rosterValue } from './helpers/router';

// These tests only read the roster from context. Delete is covered in delete.test.tsx.
jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => ({}) }));

// Native boundary for export: the file written and the share sheet.
const mockFiles: { name: string; uri: string; bytes?: Uint8Array }[] = [];
jest.mock('expo-file-system', () => ({
  Paths: { cache: 'cache' },
  File: class {
    name: string;
    uri: string;
    bytes?: Uint8Array;
    constructor(_dir: unknown, name: string) {
      this.name = name;
      this.uri = `file:///cache/${name}`;
      mockFiles.push(this);
    }
    create() {}
    write(bytes: Uint8Array) {
      this.bytes = bytes;
    }
  },
}));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn() }));
const share = shareAsync as jest.Mock;
beforeEach(() => {
  mockFiles.length = 0;
  share.mockReset().mockResolvedValue(undefined);
});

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

test('Export to Excel writes the dated file with every Employee and opens the share sheet', async () => {
  await renderApp(roster, '/dashboard');
  const button = await screen.findByText('Export to Excel');
  await act(() => fireEvent.press(button));
  expect(share).toHaveBeenCalledTimes(1);
  const [file] = mockFiles;
  expect(file.name).toMatch(/^lgu-employees-\d{4}-\d{2}-\d{2}\.xlsx$/);
  const book = XLSX.read(file.bytes!, { type: 'array' });
  expect(XLSX.utils.sheet_to_json(book.Sheets.Employees, { header: 1 })).toHaveLength(6);
  expect(share).toHaveBeenCalledWith(file.uri, expect.objectContaining({
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  }));
});

test('a double tap exports once', async () => {
  await renderApp(roster, '/dashboard');
  const button = await screen.findByText('Export to Excel');
  // Both taps land before the screen re-renders as disabled, which is what the guard is for.
  await act(async () => {
    await Promise.all([fireEvent.press(button), fireEvent.press(button)]);
  });
  expect(share).toHaveBeenCalledTimes(1);
});

test('a failed export says so', async () => {
  share.mockRejectedValueOnce(new Error('no app'));
  await renderApp(roster, '/dashboard');
  const button = await screen.findByText('Export to Excel');
  await act(() => fireEvent.press(button));
  expect(await screen.findByText("Couldn't export. Try again.")).toBeTruthy();
  await act(() => fireEvent.press(screen.getByText('Export to Excel')));
  expect(share).toHaveBeenCalledTimes(2);
  expect(screen.queryByText("Couldn't export. Try again.")).toBeNull();
});
