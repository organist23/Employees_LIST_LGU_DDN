import { STATUSES, type Employee, type EmploymentStatus } from './types';

export function statusCounts(roster: Employee[]): { status: EmploymentStatus; count: number }[] {
  return STATUSES.map((status) => ({ status, count: roster.filter((e) => e.status === status).length }));
}

export const employeeCount = (n: number) => `${n} ${n === 1 ? 'Employee' : 'Employees'}`;
