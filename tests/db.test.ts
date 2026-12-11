/** @jest-environment node */
import { addEmployee, addOffice, listEmployees, listOffices, migrate, seedIfEmpty, setHead, updateEmployee, deleteEmployee } from '../src/db';
import type { SeedEmployee } from '../src/types';
import { openTestDb } from './helpers/sqlite';

const emp = (lastName: string, firstName: string, extra: Partial<SeedEmployee> = {}): SeedEmployee => ({
  lastName, firstName, middleName: '', suffix: '', office: 'MO', status: 'Job Order', isHead: false, ...extra,
});
const three = [emp('SANTOS', 'ANA'), emp('CRUZ', 'BEN', { suffix: 'JR.', isHead: true }), emp('CRUZ', 'ALAN')];

async function fresh() {
  const db = openTestDb();
  await migrate(db);
  return db;
}

test('seeds the roster on first launch', async () => {
  const db = await fresh();
  expect(await seedIfEmpty(db, three)).toBe(true);
  const list = await listEmployees(db);
  expect(list.map((e) => `${e.lastName}, ${e.firstName}`)).toEqual(['CRUZ, ALAN', 'CRUZ, BEN', 'SANTOS, ANA']);
  expect(list[1]).toMatchObject({ suffix: 'JR.', isHead: true, office: 'MO', status: 'Job Order' });
  expect(typeof list[0].id).toBe('number');
});

test('never seeds twice', async () => {
  const db = await fresh();
  await seedIfEmpty(db, three);
  expect(await seedIfEmpty(db, three)).toBe(false);
  expect(await listEmployees(db)).toHaveLength(3);
});

test('migrating again keeps the roster', async () => {
  const db = await fresh();
  await seedIfEmpty(db, three);
  await migrate(db);
  expect(await listEmployees(db)).toHaveLength(3);
});

test('does not re-seed after every Employee is deleted', async () => {
  const db = await fresh();
  await seedIfEmpty(db, three);
  await db.execAsync('DELETE FROM employees');
  expect(await seedIfEmpty(db, three)).toBe(false);
  expect(await listEmployees(db)).toHaveLength(0);
});

test('an empty seed loads nothing and does not block a later seed', async () => {
  const db = await fresh();
  expect(await seedIfEmpty(db, [])).toBe(false);
  expect(await seedIfEmpty(db, three)).toBe(true);
  expect(await listEmployees(db)).toHaveLength(3);
});

test('a failed seed leaves nothing behind', async () => {
  const db = await fresh();
  const bad = [...three.slice(0, 2), emp('BAD', 'ROW', { status: 'Bogus' as any })];
  await expect(seedIfEmpty(db, bad)).rejects.toThrow();
  expect(await listEmployees(db)).toHaveLength(0);
  expect(await seedIfEmpty(db, three)).toBe(true);
  expect(await listEmployees(db)).toHaveLength(3);
});

test('adding an Employee stores it and returns its id', async () => {
  const db = await fresh();
  const id = await addEmployee(db, emp('ZULU', 'YANKEE', { isHead: true, office: 'GSO' }));
  const [e] = await listEmployees(db);
  expect(e).toMatchObject({ id, lastName: 'ZULU', firstName: 'YANKEE', office: 'GSO', isHead: true });
});

test('editing an Employee changes only that Employee', async () => {
  const db = await fresh();
  await seedIfEmpty(db, three);
  const [alan] = await listEmployees(db);
  await updateEmployee(db, alan.id, emp('CRUZ', 'ALAN', { office: 'GSO', status: 'Permanent' }));
  const list = await listEmployees(db);
  expect(list.find((e) => e.id === alan.id)).toMatchObject({ office: 'GSO', status: 'Permanent' });
  expect(list.filter((e) => e.office === 'MO')).toHaveLength(2);
});

test('an Employment Status outside the fixed list is refused', async () => {
  const db = await fresh();
  await expect(addEmployee(db, emp('ZULU', 'YANKEE', { status: 'Intern' as any }))).rejects.toThrow();
  expect(await listEmployees(db)).toHaveLength(0);
});

test('an added Office is listed and survives with no Employees', async () => {
  const db = await fresh();
  await addOffice(db, { abbr: 'NEWOFC', fullName: 'New Office' });
  expect(await listOffices(db)).toEqual([{ abbr: 'NEWOFC', fullName: 'New Office' }]);
});

test('migrating again keeps added Offices', async () => {
  const db = await fresh();
  await addOffice(db, { abbr: 'NEWOFC', fullName: '' });
  await migrate(db);
  expect(await listOffices(db)).toHaveLength(1);
});

test('setting the Head of Office marks only the chosen Employee of that Office', async () => {
  const db = await fresh();
  await seedIfEmpty(db, [
    emp('BRAVO', 'ALFA', { office: 'HRMO', isHead: true }),
    emp('DELTA', 'ALFA', { office: 'HRMO', isHead: true }),
    emp('GOLF', 'ALFA', { office: 'HRMO', status: 'Casual' }),
    emp('CHARLIE', 'ALFA', { office: 'GSO', isHead: true }),
  ]);
  const golf = (await listEmployees(db)).find((e) => e.lastName === 'GOLF')!;
  await setHead(db, 'HRMO', golf.id);
  const list = await listEmployees(db);
  expect(list).toHaveLength(4);
  expect(list.filter((e) => e.office === 'HRMO' && e.isHead).map((e) => e.lastName)).toEqual(['GOLF']);
  expect(list.find((e) => e.lastName === 'CHARLIE')!.isHead).toBe(true);
  expect(list.find((e) => e.lastName === 'GOLF')!.status).toBe('Casual');
});

test('setting a Head of Office with an Employee from another Office changes nothing and fails', async () => {
  const db = await fresh();
  await seedIfEmpty(db, [emp('BRAVO', 'ALFA', { office: 'HRMO', isHead: true }), emp('CHARLIE', 'ALFA', { office: 'GSO' })]);
  const charlie = (await listEmployees(db)).find((e) => e.lastName === 'CHARLIE')!;
  await expect(setHead(db, 'HRMO', charlie.id)).rejects.toThrow();
  expect((await listEmployees(db)).filter((e) => e.isHead).map((e) => e.lastName)).toEqual(['BRAVO']);
});

test('deleting an Employee removes only that Employee', async () => {
  const db = await fresh();
  await seedIfEmpty(db, three);
  const [alan] = await listEmployees(db);
  await deleteEmployee(db, alan.id);
  const list = await listEmployees(db);
  expect(list.map((e) => e.firstName)).toEqual(['BEN', 'ANA']);
});

test('deleting an Employee who is already gone changes nothing and fails', async () => {
  const db = await fresh();
  await seedIfEmpty(db, three);
  const [alan] = await listEmployees(db);
  await deleteEmployee(db, alan.id);
  await expect(deleteEmployee(db, alan.id)).rejects.toThrow();
  expect(await listEmployees(db)).toHaveLength(2);
});

test('the roster lists names with Ñ among the N names, then by first and middle name', async () => {
  const db = await fresh();
  await seedIfEmpty(db, [
    emp('PEZ', 'ANA'), emp('PEÑA', 'BEN'), emp('PENA', 'ANA'),
    emp('PEÑA', 'ANA', { middleName: 'REYES' }), emp('PEÑA', 'ANA', { middleName: 'CRUZ' }),
  ]);
  const list = await listEmployees(db);
  expect(list.map((e) => `${e.lastName}, ${e.firstName} ${e.middleName}`.trim())).toEqual([
    'PENA, ANA', 'PEÑA, ANA CRUZ', 'PEÑA, ANA REYES', 'PEÑA, BEN', 'PEZ, ANA',
  ]);
});
