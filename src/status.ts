import { STATUSES, type Employee, type EmploymentStatus } from './types';

export function statusCounts(roster: Employee[]): { status: EmploymentStatus; count: number }[] {
  return STATUSES.map((status) => ({ status, count: roster.filter((e) => e.status === status).length }));
}
