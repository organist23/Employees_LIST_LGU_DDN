import { cleanName } from './names';
import { formatName } from './search';
import type { Employee, EmploymentStatus, SeedEmployee } from './types';

export type EmployeeForm = {
  lastName: string; firstName: string; middleName: string; suffix: string;
  office: string; status: EmploymentStatus | ''; isHead: boolean;
};
export type FormErrors = Partial<Record<'lastName' | 'firstName' | 'office' | 'status', string>>;

export function validateEmployee(f: EmployeeForm): FormErrors {
  const errors: FormErrors = {};
  if (!cleanName(f.lastName)) errors.lastName = 'Enter a last name';
  if (!cleanName(f.firstName)) errors.firstName = 'Enter a first name';
  if (!f.office) errors.office = 'Choose an Office';
  if (!f.status) errors.status = 'Choose an Employment Status';
  return errors;
}

// Call only after validateEmployee returns no errors.
export function toSeedEmployee(f: EmployeeForm): SeedEmployee {
  return {
    lastName: cleanName(f.lastName),
    firstName: cleanName(f.firstName),
    middleName: cleanName(f.middleName),
    suffix: cleanName(f.suffix),
    office: f.office,
    status: f.status as EmploymentStatus,
    isHead: f.isHead,
  };
}

export function findDuplicate(roster: Employee[], f: EmployeeForm, editingId?: number): Employee | undefined {
  const name = formatName(toSeedEmployee(f));
  return roster.find((e) => e.id !== editingId && e.office === f.office && formatName(e) === name);
}

// The form saves a new Office under this key, so the check and the save agree.
export const officeKey = (abbr: string) => abbr.replace(/\s+/g, '').toUpperCase();

export function validateOffice(abbr: string, existing: string[]): string | null {
  const key = officeKey(abbr);
  if (!key) return 'Enter an abbreviation';
  if (!/^[A-Z0-9]+$/.test(key)) return 'Use letters and numbers only';
  if (key.length > 10) return 'Use 10 characters or fewer';
  if (existing.includes(key)) return `${key} already exists`;
  return null;
}
