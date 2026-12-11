import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { ToastAndroid } from 'react-native';
import { deleteEmployee, listEmployees, type Db } from '../src/db';
import { answer, dialog, freshDb, openApp, seedRow, spyNative } from './helpers/app';

jest.mock('expo-sqlite', () => require('./helpers/native').sqliteMock());
jest.mock('@expo-google-fonts/atkinson-hyperlegible', () => require('./helpers/native').fontsMock());

let mockDb: Db;
let toast: jest.SpyInstance;
let alert: jest.SpyInstance;

beforeEach(async () => {
  mockDb = await freshDb([
    seedRow('BRAVO', 'MO'),
    seedRow('CHARLIE', 'GSO', { isHead: true }),
    seedRow('DELTA', 'GSO'),
    seedRow('ECHO', 'HRMO', { isHead: true }),
    seedRow('GOLF', 'HRMO', { isHead: true }),
  ]);
  ({ toast, alert } = spyNative());
});
afterEach(() => jest.restoreAllMocks());

// Opens an Employee from Search, as the owner does, so back returns to Search.
async function openEmployee(last: string) {
  await openApp();
  await fireEvent.changeText(await screen.findByLabelText('Search employees'), last);
  await fireEvent.press(await screen.findByLabelText(`${last}, ALFA`));
  await screen.findByText('Employment Status');
}

const question = () => alert.mock.calls.at(-1)![0] as string;
const count = async () => (await listEmployees(mockDb)).length;

test('Delete asks with the full name, and Delete removes the Employee everywhere', async () => {
  await openEmployee('DELTA');
  await fireEvent.press(screen.getByText('Delete'));
  expect(question()).toBe('Delete DELTA, ALFA? This permanently removes them from the app.');
  const back = jest.spyOn(router, 'back');
  const read = jest.spyOn(mockDb, 'getAllAsync');
  await answer('Delete');
  await waitFor(() => expect(toast).toHaveBeenCalledWith('Employee deleted', ToastAndroid.SHORT));
  // Leaves before the roster reloads, so the detail never shows "Employee not found".
  expect(back.mock.invocationCallOrder[0]).toBeLessThan(read.mock.invocationCallOrder[0]);
  expect(await screen.findByText('No employee found for “DELTA”')).toBeTruthy();
  expect(screen.queryByText('Employment Status')).toBeNull();
  await fireEvent.press(screen.getByLabelText(/^Dashboard, tab/));
  expect(await screen.findByLabelText('4 Employees in total')).toBeTruthy();
  expect(await count()).toBe(4);
});

test('deleting the only Head of Office says the Office will have no Head of Office', async () => {
  await openEmployee('CHARLIE');
  await fireEvent.press(screen.getByText('Delete'));
  expect(question()).toBe('Delete CHARLIE, ALFA? This permanently removes them from the app. GSO will have no Head of Office.');
  await answer('Cancel');
});

test('deleting one of two Heads of Office does not warn about the Office', async () => {
  await openEmployee('ECHO');
  await fireEvent.press(screen.getByText('Delete'));
  expect(question()).toBe('Delete ECHO, ALFA? This permanently removes them from the app.');
  await answer('Cancel');
});

test('Cancel, or closing the question, changes nothing', async () => {
  await openEmployee('BRAVO');
  await fireEvent.press(screen.getByText('Delete'));
  await answer('Cancel');
  await fireEvent.press(screen.getByText('Delete'));
  await waitFor(() => expect(dialog()).not.toBeNull());
  await act(async () => dialog()!.onDismiss?.());
  expect(await count()).toBe(5);
  expect(toast).not.toHaveBeenCalled();
  expect(screen.getByText('Employment Status')).toBeTruthy();
});

test('an Office left with no Employees leaves the Offices list but stays in the Office picker', async () => {
  await openEmployee('BRAVO');
  await fireEvent.press(screen.getByText('Delete'));
  await answer('Delete');
  await waitFor(() => expect(toast).toHaveBeenCalledWith('Employee deleted', ToastAndroid.SHORT));
  await fireEvent.press(screen.getByLabelText(/^Offices, tab/));
  await screen.findByLabelText(/^GSO,/);
  expect(screen.queryByLabelText(/^MO,/)).toBeNull();
  await fireEvent.press(screen.getByLabelText('Add employee'));
  await fireEvent.press(await screen.findByLabelText('Office'));
  expect(await screen.findByLabelText('Choose MO')).toBeTruthy();
});

test('a failed delete shows the error and changes nothing', async () => {
  await openEmployee('BRAVO');
  const real = mockDb.runAsync;
  mockDb.runAsync = jest.fn().mockRejectedValueOnce(new Error('disk full')).mockImplementation(real) as any;
  await fireEvent.press(screen.getByText('Delete'));
  await answer('Delete');
  expect(await screen.findByText("Couldn't delete. Try again.")).toBeTruthy();
  expect(screen.getByText('Employment Status')).toBeTruthy();
  expect(toast).not.toHaveBeenCalled();
  mockDb.runAsync = real;
  expect(await count()).toBe(5);
});

test('a double tap on Delete deletes once without an error', async () => {
  await openEmployee('BRAVO');
  await fireEvent.press(screen.getByText('Delete'));
  await waitFor(() => expect(dialog()).not.toBeNull());
  const del = dialog()!.buttons.find((b) => b.text === 'Delete')!;
  const real = mockDb.runAsync;
  const run = jest.fn((...args: any[]) => (real as any).apply(mockDb, args));
  mockDb.runAsync = run as any;
  await act(async () => {
    del.onPress?.();
    del.onPress?.();
  });
  await waitFor(() => expect(toast).toHaveBeenCalledTimes(1));
  expect(run).toHaveBeenCalledTimes(1);
  expect(screen.queryByText("Couldn't delete. Try again.")).toBeNull();
  mockDb.runAsync = real;
  expect(await count()).toBe(4);
});

test('deleting an Employee who is already gone reloads the list instead of failing on every retry', async () => {
  await openEmployee('BRAVO');
  const bravo = (await listEmployees(mockDb)).find((e) => e.lastName === 'BRAVO')!;
  await deleteEmployee(mockDb, bravo.id); // gone from the database, still on the screen's list
  await fireEvent.press(screen.getByText('Delete'));
  await answer('Delete');
  expect(await screen.findByText('Employee not found')).toBeTruthy();
  expect(toast).not.toHaveBeenCalled();
});
