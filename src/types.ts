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

// The columns of the Excel export (US-9), which the seed script also reads back (US-11).
export const EXPORT_HEADER = ['Last Name', 'First Name', 'Middle Name', 'Suffix', 'Office', 'Employment Status', 'Head of Office'];
