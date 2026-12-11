import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { Alert, ToastAndroid } from 'react-native';
import RootLayout from '../src/app/_layout';
import { addEmployee, addOffice, listEmployees, listOffices, migrate, seedIfEmpty, type Db } from '../src/db';
import type { SeedEmployee } from '../src/types';
import { screens } from './helpers/router';
import { openTestDb } from './helpers/sqlite';

// Native boundary only: the SQLite engine (real SQLite through node:sqlite), fonts, dialogs and toasts.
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
let dialogButtons: { text?: string; onPress?: () => void }[] = [];

// The owner taps a button on the open dialog.
async function answer(text: string) {
  await waitFor(() => expect(dialogButtons.length).toBeGreaterThan(0));
  const button = dialogButtons.find((b) => b.text === text)!;
  dialogButtons = [];
  await act(async () => button.onPress?.());
}

beforeEach(async () => {
  mockDb = openTestDb();
  await migrate(mockDb);
  await seedIfEmpty(mockDb, [seedRow('BRAVO', 'MO'), seedRow('CHARLIE', 'GSO', { status: 'Job Order' })]);
  toast = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => {});
  dialogButtons = [];
  alert = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
    dialogButtons = (buttons ?? []) as typeof dialogButtons;
  });
});
afterEach(() => jest.restoreAllMocks());

const open = (url = '/') => renderRouter({ _layout: RootLayout, ...screens }, { initialUrl: url });

// Opens the form from Search, as the owner does, so saving can go back.
async function openForm() {
  await open();
  await fireEvent.press(await screen.findByLabelText('Add employee'));
}

async function fillRequired(last = 'zulu', first = 'yankee') {
  await fireEvent.changeText(await screen.findByLabelText('Last name'), last);
  await fireEvent.changeText(screen.getByLabelText('First name'), first);
  await fireEvent.press(screen.getByLabelText('Office'));
  await fireEvent.press(await screen.findByLabelText('Choose GSO'));
  await fireEvent.press(screen.getByLabelText('Employment Status'));
  await fireEvent.press(await screen.findByLabelText('Choose Casual'));
}

test('the + button on Search opens the add form', async () => {
  await open();
  await fireEvent.press(await screen.findByLabelText('Add employee'));
  expect(await screen.findByLabelText('Last name')).toBeTruthy();
});

test('the + button on Offices opens the add form', async () => {
  await open('/offices');
  await fireEvent.press(await screen.findByLabelText('Add employee'));
  expect(await screen.findByLabelText('Last name')).toBeTruthy();
});

test('no results offers Add employee', async () => {
  await open();
  await fireEvent.changeText(await screen.findByLabelText('Search employees'), 'zzz');
  await fireEvent.press(screen.getByText('Add employee'));
  expect(await screen.findByLabelText('Last name')).toBeTruthy();
});

test('saving without the required fields shows an error under each', async () => {
  await openForm();
  await fireEvent.press(await screen.findByText('Save'));
  for (const m of ['Enter a last name', 'Enter a first name', 'Choose an Office', 'Choose an Employment Status']) {
    expect(screen.getByText(m)).toBeTruthy();
  }
  expect(await listEmployees(mockDb)).toHaveLength(2);
});

test('a new Employee is saved in uppercase and appears in search, Offices and Dashboard', async () => {
  await openForm();
  await fillRequired('  zulu ', 'yankee');
  await fireEvent.press(screen.getByText('Save'));
  expect(await screen.findByLabelText('ZULU, YANKEE')).toBeTruthy(); // back on Search
  expect(toast).toHaveBeenCalledWith('Employee added', ToastAndroid.SHORT);
  expect((await listEmployees(mockDb)).find((e) => e.lastName === 'ZULU')).toMatchObject({ office: 'GSO', status: 'Casual' });
  await fireEvent.press(screen.getByLabelText(/^Dashboard, tab/));
  expect(await screen.findByLabelText('3 Employees in total')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText(/^Offices, tab/));
  expect(await screen.findByLabelText(/^GSO, General Services Office, 2 Employees/)).toBeTruthy();
});

test('the Office picker lists empty Offices and can add a new Office with a full name', async () => {
  await openForm();
  await fireEvent.press(await screen.findByLabelText('Office'));
  expect(await screen.findByLabelText('Choose SB')).toBeTruthy(); // no Employees in SB
  await fireEvent.press(screen.getByText('Add new Office'));
  await fireEvent.changeText(screen.getByLabelText('New Office abbreviation'), 'newofc');
  await fireEvent.changeText(screen.getByLabelText('New Office full name'), 'New Office');
  await fireEvent.press(screen.getByText('Add Office'));
  expect(await screen.findByText('NEWOFC · New Office')).toBeTruthy(); // selected in the form
  expect(await listOffices(mockDb)).toEqual([{ abbr: 'NEWOFC', fullName: 'New Office' }]);
});

test('a new Office that already exists is refused', async () => {
  await openForm();
  await fireEvent.press(await screen.findByLabelText('Office'));
  await fireEvent.press(await screen.findByText('Add new Office'));
  await fireEvent.changeText(screen.getByLabelText('New Office abbreviation'), ' mo');
  await fireEvent.press(screen.getByText('Add Office'));
  expect(await screen.findByText('MO already exists')).toBeTruthy();
  expect(await listOffices(mockDb)).toEqual([]);
});

test('a possible duplicate asks before saving, and Cancel saves nothing', async () => {
  await openForm();
  await fillRequired('charlie', 'alfa');
  const saving = fireEvent.press(screen.getByText('Save'));
  await answer('Cancel');
  await saving;
  expect(alert).toHaveBeenCalledWith('Possible duplicate', 'CHARLIE, ALFA already works in GSO.', expect.any(Array), expect.anything());
  expect(await listEmployees(mockDb)).toHaveLength(2);
  expect(screen.getByLabelText('Last name').props.value).toBe('charlie');
});

test('Save anyway saves the possible duplicate once', async () => {
  await openForm();
  await fillRequired('charlie', 'alfa');
  const saving = fireEvent.press(screen.getByText('Save'));
  await answer('Save anyway');
  await saving;
  await screen.findByLabelText('Search employees');
  expect((await listEmployees(mockDb)).filter((e) => e.lastName === 'CHARLIE')).toHaveLength(2);
});

test('a double tap on Save writes one Employee', async () => {
  await openForm();
  await fillRequired();
  const save = screen.getByText('Save');
  await act(async () => {
    fireEvent.press(save);
    fireEvent.press(save);
  });
  await screen.findByLabelText('Search employees');
  expect((await listEmployees(mockDb)).filter((e) => e.lastName === 'ZULU')).toHaveLength(1);
});

test('a failed save keeps the form and shows the error', async () => {
  await openForm();
  await fillRequired();
  const real = mockDb.getFirstAsync;
  mockDb.getFirstAsync = jest.fn().mockRejectedValueOnce(new Error('disk full')) as any;
  await fireEvent.press(screen.getByText('Save'));
  expect(await screen.findByText("Couldn't save. Try again.")).toBeTruthy();
  expect(screen.getByLabelText('Last name').props.value).toBe('zulu');
  mockDb.getFirstAsync = real;
  expect(await listEmployees(mockDb)).toHaveLength(2);
  expect(toast).not.toHaveBeenCalled();
});

test('Employment Status offers only the six fixed values', async () => {
  await openForm();
  await fireEvent.press(await screen.findByLabelText('Employment Status'));
  const options = await screen.findAllByLabelText(/^Choose /);
  expect(options.map((o) => o.props.accessibilityLabel)).toEqual([
    'Choose Permanent', 'Choose Casual', 'Choose Co-terminous', 'Choose Job Order', 'Choose Contract of Service', 'Choose Needs Review',
  ]);
});

test('an added Office stays in the picker with no Employees', async () => {
  await addOffice(mockDb, { abbr: 'NEWOFC', fullName: '' });
  await openForm();
  await fireEvent.press(await screen.findByLabelText('Office'));
  expect(await screen.findByLabelText('Choose NEWOFC')).toBeTruthy();
});

// Opens an Employee's Edit form from Search → detail, as the owner does.
async function openEdit(name = 'BRAVO, ALFA') {
  await open();
  await fireEvent.press(await screen.findByLabelText(name));
  await fireEvent.press(await screen.findByText('Edit'));
  await screen.findByLabelText('Last name');
}

test('Edit opens the form filled with the current values', async () => {
  await openEdit();
  expect(screen.getByLabelText('Last name').props.value).toBe('BRAVO');
  expect(screen.getByLabelText('First name').props.value).toBe('ALFA');
  expect(screen.getByText('MO · Office of the Mayor')).toBeTruthy();
  expect(screen.getByText('Permanent')).toBeTruthy();
});

test('saving edits shows Changes saved and the detail screen shows the new values', async () => {
  await openEdit();
  await fireEvent.changeText(screen.getByLabelText('First name'), 'delta');
  await fireEvent.press(screen.getByText('Save'));
  expect(await screen.findByText('BRAVO, DELTA')).toBeTruthy();
  expect(screen.getByText('Employment Status')).toBeTruthy(); // back on the detail screen
  expect(toast).toHaveBeenCalledWith('Changes saved', ToastAndroid.SHORT);
  expect(await listEmployees(mockDb)).toHaveLength(2);
});

test('saving an Employee unchanged does not warn about themselves', async () => {
  await openEdit();
  await fireEvent.press(screen.getByText('Save'));
  await screen.findByText('Employment Status');
  expect(alert).not.toHaveBeenCalled();
});

test("editing into another Employee's name and Office warns", async () => {
  await openEdit();
  await fireEvent.changeText(screen.getByLabelText('Last name'), 'charlie');
  await fireEvent.press(screen.getByLabelText('Office'));
  await fireEvent.press(await screen.findByLabelText('Choose GSO'));
  const saving = fireEvent.press(screen.getByText('Save'));
  await answer('Cancel');
  await saving;
  expect(alert).toHaveBeenCalledWith('Possible duplicate', 'CHARLIE, ALFA already works in GSO.', expect.any(Array), expect.anything());
  expect((await listEmployees(mockDb)).find((e) => e.firstName === 'ALFA' && e.lastName === 'BRAVO')).toBeTruthy();
});

test('leaving with unsaved changes asks Discard changes?, and Cancel stays', async () => {
  await openEdit();
  await fireEvent.changeText(screen.getByLabelText('First name'), 'delta');
  await act(async () => router.back());
  expect(alert).toHaveBeenCalledWith('Discard changes?', undefined, expect.any(Array));
  await answer('Cancel');
  expect(screen.getByLabelText('First name').props.value).toBe('delta');
});

test('Discard leaves without saving', async () => {
  await openEdit();
  await fireEvent.changeText(screen.getByLabelText('First name'), 'delta');
  await act(async () => router.back());
  await answer('Discard');
  expect(await screen.findByText('Employment Status')).toBeTruthy();
  expect(screen.getByText('BRAVO, ALFA')).toBeTruthy();
});

test('leaving the form unchanged does not ask', async () => {
  await openEdit();
  await act(async () => router.back());
  expect(await screen.findByText('Employment Status')).toBeTruthy();
  expect(alert).not.toHaveBeenCalled();
});

test('going back while saving does not offer Discard, and the save completes', async () => {
  await openEdit();
  await fireEvent.changeText(screen.getByLabelText('First name'), 'delta');
  const real = mockDb.runAsync;
  let finish!: () => void;
  mockDb.runAsync = jest.fn((...args: any[]) => new Promise((r) => { finish = () => r((real as any).apply(mockDb, args)); })) as any;
  const saving = fireEvent.press(screen.getByText('Save'));
  await waitFor(() => expect(mockDb.runAsync).toHaveBeenCalled());
  await act(async () => router.back());
  expect(alert).not.toHaveBeenCalledWith('Discard changes?', undefined, expect.any(Array));
  mockDb.runAsync = real;
  await act(async () => finish());
  await saving;
  expect(await screen.findByText('BRAVO, DELTA')).toBeTruthy();
});

test('leaving after saving does not ask', async () => {
  await openEdit();
  await fireEvent.changeText(screen.getByLabelText('First name'), 'delta');
  await fireEvent.press(screen.getByText('Save'));
  await screen.findByText('BRAVO, DELTA');
  expect(alert).not.toHaveBeenCalledWith('Discard changes?', undefined, expect.any(Array));
});

test('moving a Head of Office to another Office turns the switch off with a note', async () => {
  await addEmployee(mockDb, seedRow('ECHO', 'MTO', { isHead: true }));
  await openEdit('ECHO, ALFA');
  expect(screen.getByLabelText('Head of Office').props.value).toBe(true);
  await fireEvent.press(screen.getByLabelText('Office'));
  await fireEvent.press(await screen.findByLabelText('Choose GSO'));
  expect(screen.getByLabelText('Head of Office').props.value).toBe(false);
  expect(screen.getByText('Head of Office removed: moved to another Office')).toBeTruthy();
  await fireEvent(screen.getByLabelText('Head of Office'), 'valueChange', true);
  expect(screen.queryByText('Head of Office removed: moved to another Office')).toBeNull();
});

test('choosing the original Office again gives the Head of Office mark back', async () => {
  await addEmployee(mockDb, seedRow('ECHO', 'MTO', { isHead: true }));
  await openEdit('ECHO, ALFA');
  await fireEvent.press(screen.getByLabelText('Office'));
  await fireEvent.press(await screen.findByLabelText('Choose GSO'));
  await fireEvent.press(screen.getByLabelText('Office'));
  await fireEvent.press(await screen.findByLabelText('Choose MTO'));
  expect(screen.getByLabelText('Head of Office').props.value).toBe(true);
  expect(screen.queryByText('Head of Office removed: moved to another Office')).toBeNull();
});

test('a Head of Office switched back on elsewhere keeps the mark on returning to their Office', async () => {
  await addEmployee(mockDb, seedRow('ECHO', 'MTO', { isHead: true }));
  await openEdit('ECHO, ALFA');
  await fireEvent.press(screen.getByLabelText('Office'));
  await fireEvent.press(await screen.findByLabelText('Choose GSO'));
  await fireEvent(screen.getByLabelText('Head of Office'), 'valueChange', true);
  await fireEvent.press(screen.getByLabelText('Office'));
  await fireEvent.press(await screen.findByLabelText('Choose MTO'));
  expect(screen.getByLabelText('Head of Office').props.value).toBe(true);
  expect(screen.queryByText('Head of Office removed: moved to another Office')).toBeNull();
});

test('a saved Employee is not reported as failed when reloading the roster fails', async () => {
  await openForm();
  await fillRequired();
  const real = mockDb.getAllAsync;
  mockDb.getAllAsync = jest.fn().mockRejectedValueOnce(new Error('busy')).mockImplementation(real) as any;
  await fireEvent.press(screen.getByText('Save'));
  await waitFor(() => expect(toast).toHaveBeenCalledWith('Employee added', ToastAndroid.SHORT));
  expect(screen.queryByText("Couldn't save. Try again.")).toBeNull();
  mockDb.getAllAsync = real;
  expect((await listEmployees(mockDb)).filter((e) => e.lastName === 'ZULU')).toHaveLength(1);
});

test('a saved Office is chosen even when reloading the roster fails', async () => {
  await openForm();
  await fireEvent.press(await screen.findByLabelText('Office'));
  await fireEvent.press(await screen.findByText('Add new Office'));
  await fireEvent.changeText(screen.getByLabelText('New Office abbreviation'), 'newofc');
  const real = mockDb.getAllAsync;
  mockDb.getAllAsync = jest.fn().mockRejectedValueOnce(new Error('busy')).mockImplementation(real) as any;
  await fireEvent.press(screen.getByText('Add Office'));
  expect(await screen.findByText('NEWOFC')).toBeTruthy(); // chosen in the form
  expect(screen.queryByText("Couldn't save. Try again.")).toBeNull();
  mockDb.getAllAsync = real;
  expect(await listOffices(mockDb)).toHaveLength(1);
  // The reload failed, so the picker doesn't know NEWOFC yet: adding it again names the real problem.
  await fireEvent.press(screen.getByLabelText('Office'));
  await fireEvent.press(await screen.findByText('Add new Office'));
  await fireEvent.changeText(screen.getByLabelText('New Office abbreviation'), 'newofc');
  await fireEvent.press(screen.getByText('Add Office'));
  expect(await screen.findByText('NEWOFC already exists')).toBeTruthy();
});

test('a double tap on Add Office saves the Office once without an error', async () => {
  await openForm();
  await fireEvent.press(await screen.findByLabelText('Office'));
  await fireEvent.press(await screen.findByText('Add new Office'));
  await fireEvent.changeText(screen.getByLabelText('New Office abbreviation'), 'newofc');
  const add = screen.getByText('Add Office');
  await act(async () => {
    fireEvent.press(add);
    fireEvent.press(add);
  });
  expect(await screen.findByText('NEWOFC')).toBeTruthy();
  expect(screen.queryByText("Couldn't save. Try again.")).toBeNull();
  expect(await listOffices(mockDb)).toHaveLength(1);
});
