import { act, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Alert, ToastAndroid } from 'react-native';
import RootLayout from '../../src/app/_layout';
import { migrate, seedIfEmpty, type Db } from '../../src/db';
import type { SeedEmployee } from '../../src/types';
import { native } from './native';
import { screens } from './router';
import { openTestDb } from './sqlite';

// Full-app tests: the real RootLayout and routes on real SQLite (node:sqlite). Only dialogs, toasts and fonts are faked.

export const seedRow = (lastName: string, office: string, extra: Partial<SeedEmployee> = {}): SeedEmployee => ({
  lastName, firstName: 'ALFA', middleName: '', suffix: '', office, status: 'Permanent', isHead: false, ...extra,
});

// A fresh database with these Employees, handed to the app through the expo-sqlite mock.
export async function freshDb(rows: SeedEmployee[]): Promise<Db> {
  const db = openTestDb();
  await migrate(db);
  await seedIfEmpty(db, rows);
  native.db = db;
  return db;
}

type Dialog = { buttons: { text?: string; onPress?: () => void }[]; onDismiss?: () => void };
let open: Dialog | null = null;

// The dialog the app opened last and nobody answered yet.
export const dialog = () => open;

// Call in beforeEach. Dialogs stay open until a test answers them, as on the phone.
export function spyNative() {
  open = null;
  const toast = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => {});
  const alert = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons, options) => {
    open = { buttons: (buttons ?? []) as Dialog['buttons'], onDismiss: options?.onDismiss };
  });
  return { toast, alert };
}

// The owner taps a button on the open dialog.
export async function answer(text: string) {
  await waitFor(() => expect(open).not.toBeNull());
  const button = open!.buttons.find((b) => b.text === text)!;
  open = null;
  await act(async () => button.onPress?.());
}

export const openApp = (url = '/') => renderRouter({ _layout: RootLayout, ...screens }, { initialUrl: url });
