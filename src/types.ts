export const STATUSES = [
  'Permanent',
  'Casual',
  'Co-terminous',
  'Job Order',
  'Contract of Service',
  'Needs Review',
] as const;

export type EmploymentStatus = (typeof STATUSES)[number];

export type SeedEmployee = {
  lastName: string;
  firstName: string;
  middleName: string;
  suffix: string;
  office: string;
  status: EmploymentStatus;
  isHead: boolean;
};

export type Employee = SeedEmployee & { id: number };
