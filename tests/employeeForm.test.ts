import { findDuplicate, toSeedEmployee, validateEmployee, validateOffice, type EmployeeForm } from '../src/employeeForm';
import type { Employee } from '../src/types';

const form = (f: Partial<EmployeeForm> = {}): EmployeeForm => ({
  lastName: 'zulu', firstName: 'yankee', middleName: '', suffix: '', office: 'MO', status: 'Job Order', isHead: false, ...f,
});
const roster: Employee[] = [
  { id: 1, lastName: 'DELA CRUZ', firstName: 'YANKEE', middleName: '', suffix: '', office: 'MO', status: 'Job Order', isHead: false },
];

test('a complete form has no errors', () => {
  expect(validateEmployee(form())).toEqual({});
});

test('each missing required field has its own message', () => {
  expect(validateEmployee(form({ lastName: '', firstName: '', office: '', status: '' }))).toEqual({
    lastName: 'Enter a last name',
    firstName: 'Enter a first name',
    office: 'Choose an Office',
    status: 'Choose an Employment Status',
  });
});

test('a name of spaces only counts as missing', () => {
  expect(validateEmployee(form({ lastName: '   ' })).lastName).toBe('Enter a last name');
});

test('names are saved in uppercase with single spaces', () => {
  expect(toSeedEmployee(form({ lastName: '  dela   cruz ', middleName: ' ii ' }))).toEqual({
    lastName: 'DELA CRUZ', firstName: 'YANKEE', middleName: 'II', suffix: '', office: 'MO', status: 'Job Order', isHead: false,
  });
});

test('a possible duplicate is found ignoring case and spacing', () => {
  expect(findDuplicate(roster, form({ lastName: ' dela  cruz' }))?.id).toBe(1);
});

test('the same name in another Office is not a duplicate', () => {
  expect(findDuplicate(roster, form({ lastName: 'dela cruz', office: 'GSO' }))).toBeUndefined();
});

test('an Employee being edited is not a duplicate of themselves', () => {
  expect(findDuplicate(roster, form({ lastName: 'DELA CRUZ' }), 1)).toBeUndefined();
});

test('a new Office abbreviation is checked', () => {
  expect(validateOffice('', ['MO'])).toBe('Enter an abbreviation');
  expect(validateOffice('M.O.', ['MO'])).toBe('Use letters and numbers only');
  expect(validateOffice('ABCDEFGHIJK', ['MO'])).toBe('Use 10 characters or fewer');
  expect(validateOffice(' mo ', ['MO'])).toBe('MO already exists');
  expect(validateOffice('m o', ['MO'])).toBe('MO already exists');
  expect(validateOffice('newofc', ['MO'])).toBeNull();
});
