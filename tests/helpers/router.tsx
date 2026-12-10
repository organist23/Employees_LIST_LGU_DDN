import { Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import TabsLayout from '../../src/app/(tabs)/_layout';
import Search from '../../src/app/(tabs)/index';
import Dashboard from '../../src/app/(tabs)/dashboard';
import Offices from '../../src/app/(tabs)/offices';
import EmployeeDetail from '../../src/app/employee/[id]';
import EmployeeFormScreen from '../../src/app/employee-form';
import OfficeScreen from '../../src/app/office/[office]';
import StatusScreen from '../../src/app/status/[status]';
import { RosterContext } from '../../src/employees';
import { OFFICE_NAMES } from '../../src/offices';
import type { Employee } from '../../src/types';

export const emp = (id: number, lastName: string, office: string, extra: Partial<Employee> = {}): Employee => ({
  id, lastName, firstName: 'ALFA', middleName: '', suffix: '', office, status: 'Permanent', isHead: false, ...extra,
});

export const screens = {
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': Search,
  '(tabs)/offices': Offices,
  '(tabs)/dashboard': Dashboard,
  'office/[office]': OfficeScreen,
  'status/[status]': StatusScreen,
  'employee/[id]': EmployeeDetail,
  'employee-form': EmployeeFormScreen,
};

export const rosterValue = (employees: Employee[]) => ({ employees, officeNames: OFFICE_NAMES, refresh: async () => {} });

// The real screens and router, with the roster provided directly instead of loaded from SQLite.
export function renderApp(roster: Employee[], initialUrl: string) {
  const Root = () => (
    <RosterContext.Provider value={rosterValue(roster)}>
      <Stack />
    </RosterContext.Provider>
  );
  return renderRouter(
    { _layout: Root, ...screens },
    { initialUrl },
  );
}
