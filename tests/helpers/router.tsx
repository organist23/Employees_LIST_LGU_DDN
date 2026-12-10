import { Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import TabsLayout from '../../src/app/(tabs)/_layout';
import Search from '../../src/app/(tabs)/index';
import Offices from '../../src/app/(tabs)/offices';
import EmployeeDetail from '../../src/app/employee/[id]';
import OfficeScreen from '../../src/app/office/[office]';
import { EmployeesContext } from '../../src/employees';
import type { Employee } from '../../src/types';

export const emp = (id: number, lastName: string, office: string, extra: Partial<Employee> = {}): Employee => ({
  id, lastName, firstName: 'ALFA', middleName: '', suffix: '', office, status: 'Permanent', isHead: false, ...extra,
});

export const screens = {
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': Search,
  '(tabs)/offices': Offices,
  'office/[office]': OfficeScreen,
  'employee/[id]': EmployeeDetail,
};

// The real screens and router, with the roster provided directly instead of loaded from SQLite.
export function renderApp(roster: Employee[], initialUrl: string) {
  const Root = () => (
    <EmployeesContext.Provider value={roster}>
      <Stack />
    </EmployeesContext.Provider>
  );
  return renderRouter(
    { _layout: Root, ...screens },
    { initialUrl },
  );
}
