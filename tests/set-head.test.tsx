import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { Alert, ToastAndroid } from 'react-native';
import RootLayout from '../src/app/_layout';
import { listEmployees, migrate, seedIfEmpty, type Db } from '../src/db';
import type { SeedEmployee } from '../src/types';
import { screens } from './helpers/router';
import { openTestDb } from './helpers/sqlite';

// Native boundary only, as in employee-form.test.tsx.
// shortcut: this setup is copied from there; move both into one helper when a third full-app test file appears.
let mockDb: Db;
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

const seedRow = (lastName: string, office: string, extra: Partial<SeedEmployee> = {}): SeedEmployee => ({
  lastName, firstName: 'ALFA', middleName: '', suffix: '', office, status: 'Permanent', isHead: false, ...extra,
});

let toast: jest.SpyInstance;
let alert: jest.SpyInstance;
let dialog: { buttons: { text?: string; onPress?: () => void }[]; onDismiss?: () => void } | null = null;

async function answer(text: string) {
  await waitFor(() => expect(dialog).not.toBeNull());
  const button = dialog!.buttons.find((b) => b.text === text)!;
  dialog = null;
  await act(async () => button.onPress?.());
}

beforeEach(async () => {
  mockDb = openTestDb();
  await migrate(mockDb);
  await seedIfEmpty(mockDb, [
    seedRow('BRAVO', 'HRMO', { isHead: true }),
    seedRow('CHARLIE', 'GSO'),
    seedRow('DELTA', 'HRMO'),
    seedRow('ECHO', 'MO'),
    seedRow('GOLF', 'HRMO', { status: 'Casual' }),
  ]);
  toast = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => {});
  dialog = null;
  alert = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons, options) => {
    dialog = { buttons: (buttons ?? []) as any, onDismiss: options?.onDismiss };
  });
});
afterEach(() => jest.restoreAllMocks());

// Opens an Office from the Offices tab, as the owner does, so back returns to the tab.
async function openOffice(abbr: string) {
  await renderRouter({ _layout: RootLayout, ...screens }, { initialUrl: '/' });
  await fireEvent.press(await screen.findByLabelText(/^Offices, tab/));
  await fireEvent.press(await screen.findByLabelText(new RegExp(`^${abbr},`)));
}

async function choose(name: string) {
  await fireEvent.press(await screen.findByText(/Head of Office$/));
  await fireEvent.press(await screen.findByLabelText(`Choose ${name}`));
}

const heads = async () => (await listEmployees(mockDb)).filter((e) => e.isHead).map((e) => e.lastName);

test('an Office with a Head of Office offers Change Head of Office, one without offers Set Head of Office', async () => {
  await openOffice('HRMO');
  expect(await screen.findByText('Change Head of Office')).toBeTruthy();
  await act(async () => router.back());
  await fireEvent.press(await screen.findByLabelText(/^MO,/));
  expect(await screen.findByText('Set Head of Office')).toBeTruthy();
});

test("the Head of Office list holds only that Office's Employees, A–Z", async () => {
  await openOffice('HRMO');
  await fireEvent.press(await screen.findByText('Change Head of Office'));
  const options = await screen.findAllByLabelText(/^Choose /);
  expect(options.map((o) => o.props.accessibilityLabel)).toEqual(['Choose BRAVO, ALFA', 'Choose DELTA, ALFA', 'Choose GOLF, ALFA']);
});

test('Confirm makes the chosen Employee the only Head of Office everywhere', async () => {
  await openOffice('HRMO');
  await choose('GOLF, ALFA');
  expect(alert).toHaveBeenCalledWith('Make GOLF, ALFA Head of HRMO?', undefined, expect.any(Array), expect.anything());
  await answer('Confirm');
  await waitFor(() => expect(toast).toHaveBeenCalledWith('Head of Office updated', ToastAndroid.SHORT));
  const names = await screen.findAllByTestId('employee-name');
  expect(names[0].props.accessibilityLabel).toBe('GOLF, ALFA');
  expect(screen.getAllByText('Head')).toHaveLength(1);
  await act(async () => router.back());
  expect(await screen.findByText('Head: GOLF, ALFA')).toBeTruthy();
  expect(await heads()).toEqual(['GOLF']);
  expect((await listEmployees(mockDb)).find((e) => e.lastName === 'GOLF')!.status).toBe('Casual');
});

test('Cancel, or closing the question, changes nothing', async () => {
  await openOffice('HRMO');
  await choose('DELTA, ALFA');
  await answer('Cancel');
  await choose('DELTA, ALFA');
  await waitFor(() => expect(dialog).not.toBeNull());
  await act(async () => dialog!.onDismiss?.());
  expect(await heads()).toEqual(['BRAVO']);
  expect(toast).not.toHaveBeenCalled();
});

test('choosing the current Head of Office again keeps them as Head', async () => {
  await openOffice('HRMO');
  await choose('BRAVO, ALFA');
  await answer('Confirm');
  await waitFor(() => expect(toast).toHaveBeenCalledWith('Head of Office updated', ToastAndroid.SHORT));
  expect(await heads()).toEqual(['BRAVO']);
  expect(screen.queryByText("Couldn't save. Try again.")).toBeNull();
});

test('a failed save shows the error and keeps the old Head of Office', async () => {
  await openOffice('HRMO');
  await choose('GOLF, ALFA');
  mockDb.runAsync = jest.fn().mockRejectedValueOnce(new Error('disk full')) as any;
  await answer('Confirm');
  expect(await screen.findByText("Couldn't save. Try again.")).toBeTruthy();
  expect(screen.getAllByTestId('employee-name')[0].props.accessibilityLabel).toBe('BRAVO, ALFA');
  expect(toast).not.toHaveBeenCalled();
});

test('a double tap on Confirm saves once without an error', async () => {
  await openOffice('HRMO');
  await choose('GOLF, ALFA');
  await waitFor(() => expect(dialog).not.toBeNull());
  const confirm = dialog!.buttons.find((b) => b.text === 'Confirm')!;
  const real = mockDb.runAsync;
  const run = jest.fn((...args: any[]) => (real as any).apply(mockDb, args));
  mockDb.runAsync = run as any;
  await act(async () => {
    confirm.onPress?.();
    confirm.onPress?.();
  });
  await waitFor(() => expect(toast).toHaveBeenCalledTimes(1));
  expect(run).toHaveBeenCalledTimes(1);
  expect(screen.queryByText("Couldn't save. Try again.")).toBeNull();
  expect(await heads()).toEqual(['GOLF']);
});
