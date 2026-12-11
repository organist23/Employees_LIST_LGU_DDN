import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { ToastAndroid } from 'react-native';
import { answer, freshDb, openApp, seedRow, spyNative } from './helpers/app';

jest.mock('expo-sqlite', () => require('./helpers/native').sqliteMock());
jest.mock('@expo-google-fonts/atkinson-hyperlegible', () => require('./helpers/native').fontsMock());

let toast: jest.SpyInstance;

beforeEach(async () => {
  await freshDb([seedRow('BRAVO', 'MO'), seedRow('CHARLIE', 'GSO', { status: 'Job Order' })]);
  ({ toast } = spyNative());
});
afterEach(() => jest.restoreAllMocks());

const toasted = (text: string) => waitFor(() => expect(toast).toHaveBeenLastCalledWith(text, ToastAndroid.SHORT));

test('CW-2: an Employee is added, found, edited, counted and deleted', async () => {
  await openApp();

  // US-6 add
  await fireEvent.press(await screen.findByLabelText('Add employee'));
  await fireEvent.changeText(await screen.findByLabelText('Last name'), 'zztest cw2');
  await fireEvent.changeText(screen.getByLabelText('First name'), 'alpha');
  await fireEvent.press(screen.getByLabelText('Office'));
  await fireEvent.press(await screen.findByLabelText('Choose GSO'));
  await fireEvent.press(screen.getByLabelText('Employment Status'));
  await fireEvent.press(await screen.findByLabelText('Choose Casual'));
  await fireEvent.press(screen.getByText('Save'));
  await toasted('Employee added');

  // US-2 search
  await fireEvent.changeText(await screen.findByLabelText('Search employees'), 'zztest');
  await fireEvent.press(await screen.findByLabelText('ZZTEST CW2, ALPHA'));
  expect(await screen.findByText('Casual')).toBeTruthy();

  // US-7 edit
  await fireEvent.press(screen.getByText('Edit'));
  await fireEvent.press(await screen.findByLabelText('Employment Status'));
  await fireEvent.press(await screen.findByLabelText('Choose Permanent'));
  await fireEvent.press(screen.getByText('Save'));
  await toasted('Changes saved');
  expect(await screen.findByText('Permanent')).toBeTruthy();

  // US-5 dashboard
  await act(async () => router.back());
  await fireEvent.press(await screen.findByLabelText(/^Dashboard, tab/));
  expect(await screen.findByLabelText('Permanent, 2 Employees')).toBeTruthy();
  expect(screen.getByLabelText('Casual, 0 Employees')).toBeTruthy();
  expect(screen.getByLabelText('3 Employees in total')).toBeTruthy();

  // US-8 delete
  await fireEvent.press(screen.getByLabelText(/^Search, tab/));
  await fireEvent.press(await screen.findByLabelText('ZZTEST CW2, ALPHA'));
  await fireEvent.press(await screen.findByText('Delete'));
  await answer('Delete');
  await toasted('Employee deleted');
  expect(await screen.findByText('No employee found for “zztest”')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText(/^Dashboard, tab/));
  expect(await screen.findByLabelText('2 Employees in total')).toBeTruthy();
  expect(screen.getByLabelText('Permanent, 1 Employee')).toBeTruthy();
});
