import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Alert, ToastAndroid } from 'react-native';
import RootLayout from '../src/app/_layout';
import { addOffice, listEmployees, listOffices, migrate, seedIfEmpty, type Db } from '../src/db';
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
// Which button the next Alert presses, by its text.
let answer: string;

beforeEach(async () => {
  mockDb = openTestDb();
  await migrate(mockDb);
  await seedIfEmpty(mockDb, [seedRow('BRAVO', 'MO'), seedRow('CHARLIE', 'GSO', { status: 'Job Order' })]);
  toast = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => {});
  answer = 'Cancel';
  alert = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
    buttons?.find((b) => b.text === answer)?.onPress?.();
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
  await fireEvent.press(screen.getByText('Save'));
  expect(alert).toHaveBeenCalledWith('Possible duplicate', 'CHARLIE, ALFA already works in GSO.', expect.any(Array), expect.anything());
  expect(await listEmployees(mockDb)).toHaveLength(2);
  expect(screen.getByLabelText('Last name').props.value).toBe('charlie');
});

test('Save anyway saves the possible duplicate once', async () => {
  answer = 'Save anyway';
  await openForm();
  await fillRequired('charlie', 'alfa');
  await fireEvent.press(screen.getByText('Save'));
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
