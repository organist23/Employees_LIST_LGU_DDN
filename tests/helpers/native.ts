import type { Db } from '../../src/db';

// Mock factories for the native boundary, used as
//   jest.mock('expo-sqlite', () => require('./helpers/native').sqliteMock());
// Kept apart from app.tsx, which imports the app: a factory requiring it would load the app mid-mock.
export const native: { db: Db } = { db: null as unknown as Db };

export function sqliteMock() {
  const React = require('react');
  return {
    SQLiteProvider: ({ children, onInit, onError }: any) => {
      const [ready, setReady] = React.useState(false);
      React.useEffect(() => {
        onInit(native.db).then(() => setReady(true), onError);
      }, []);
      return ready ? children : null;
    },
    useSQLiteContext: () => native.db,
  };
}

export const fontsMock = () => ({
  useFonts: () => [true],
  AtkinsonHyperlegible_400Regular: 1,
  AtkinsonHyperlegible_700Bold: 2,
});
