import { fireEvent, render, screen } from '@testing-library/react-native';
import Search from '../src/app/(tabs)/index';
import { RosterContext } from '../src/employees';
import { rosterValue } from './helpers/router';
import type { Employee } from '../src/types';

const emp = (id: number, lastName: string, firstName: string, extra: Partial<Employee> = {}): Employee => ({
  id, lastName, firstName, middleName: '', suffix: '', office: 'MO', status: 'Job Order', isHead: false, ...extra,
});
const list = [
  emp(1, 'CRUZ', 'ALAN', { office: 'MTO', status: 'Permanent', isHead: true }),
  emp(2, 'DELA CRUZ', 'JUAN', { middleName: 'SANTOS' }),
  emp(3, 'REYES', 'ANA'),
];

async function renderSearch() {
  await render(
    <RosterContext.Provider value={rosterValue(list)}>
      <Search />
    </RosterContext.Provider>,
  );
}

test('lists every Employee A–Z with Office and Employment Status before typing', async () => {
  await renderSearch();
  expect(screen.getAllByTestId('employee-name').map((n) => n.props.accessibilityLabel)).toEqual([
    'CRUZ, ALAN', 'DELA CRUZ, JUAN SANTOS', 'REYES, ANA',
  ]);
  expect(screen.getByText('MTO · Permanent')).toBeTruthy();
});

test('typing narrows the list without pressing Enter', async () => {
  await renderSearch();
  await fireEvent.changeText(screen.getByLabelText('Search employees'), 'juan');
  expect(screen.getAllByTestId('employee-name').map((n) => n.props.accessibilityLabel)).toEqual(['DELA CRUZ, JUAN SANTOS']);
});

test('no match shows the no-results message', async () => {
  await renderSearch();
  await fireEvent.changeText(screen.getByLabelText('Search employees'), 'zzz');
  expect(screen.getByText('No employee found for “zzz”')).toBeTruthy();
  expect(screen.queryAllByTestId('employee-name')).toHaveLength(0);
});

test('clear search empties the box and lists everyone again', async () => {
  await renderSearch();
  const box = screen.getByLabelText('Search employees');
  expect(screen.queryByLabelText('Clear search')).toBeNull();
  await fireEvent.changeText(box, 'juan');
  await fireEvent.press(screen.getByLabelText('Clear search'));
  expect(screen.getByLabelText('Search employees').props.value).toBe('');
  expect(screen.getAllByTestId('employee-name')).toHaveLength(3);
});

test('a Head of Office shows the Head tag', async () => {
  await renderSearch();
  expect(screen.getAllByText('Head')).toHaveLength(1);
});

test('overlapping matches are highlighted to the end of both words', async () => {
  await renderSearch();
  await fireEvent.changeText(screen.getByLabelText('Search employees'), 'cru ruz');
  const name = screen.getAllByTestId('employee-name')[0];
  const highlighted = name.props.children.filter((c: any) => c.props.style).map((c: any) => c.props.children).join('');
  expect(highlighted).toBe('CRUZ');
});

test('the search box is focused on open', async () => {
  await renderSearch();
  expect(screen.getByLabelText('Search employees').props.autoFocus).toBe(true);
});
