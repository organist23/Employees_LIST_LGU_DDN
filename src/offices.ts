import type { Employee } from './types';

// Approved in spec.md Assumptions, 2026-12-10.
export const OFFICE_NAMES: Record<string, string> = {
  MO: 'Office of the Mayor',
  SB: 'Sangguniang Bayan',
  GSO: 'General Services Office',
  MDRRMO: 'Municipal Disaster Risk Reduction and Management Office',
  MSWDO: 'Municipal Social Welfare and Development Office',
  MCDO: 'Municipal Cooperative Development Office',
  MAGRO: 'Municipal Agriculture Office',
  MPDO: 'Municipal Planning and Development Office',
  MENRO: 'Municipal Environment and Natural Resources Office',
  MASSO: "Municipal Assessor's Office",
  MHO: 'Municipal Health Office',
  TOURISM: 'Municipal Tourism Office',
  MEO: 'Municipal Engineering Office',
  MTO: "Municipal Treasurer's Office",
  MACCO: 'Municipal Accounting Office',
  MBO: 'Municipal Budget Office',
  LCR: 'Local Civil Registry Office',
  HRMO: 'Human Resource Management Office',
  PESO: 'Public Employment Service Office',
  LYDO: 'Local Youth Development Office',
  DILG: 'Department of the Interior and Local Government',
  DTI: 'Department of Trade and Industry',
  COA: 'Commission on Audit',
  PNP: 'Philippine National Police',
  DAR: 'Department of Agrarian Reform',
  COMELEC: 'Commission on Elections',
};

export const officeName = (office: string, names: Record<string, string> = OFFICE_NAMES) =>
  Object.hasOwn(names, office) ? names[office] : '';

export type OfficeSummary = { office: string; fullName: string; count: number; heads: Employee[] };

// The roster comes from listEmployees (A–Z), so grouping and stable sorts keep A–Z inside each group.
export function officeSummaries(roster: Employee[], names: Record<string, string> = OFFICE_NAMES): OfficeSummary[] {
  const by = new Map<string, OfficeSummary>();
  for (const e of roster) {
    let s = by.get(e.office);
    if (!s) by.set(e.office, (s = { office: e.office, fullName: officeName(e.office, names), count: 0, heads: [] }));
    s.count++;
    if (e.isHead) s.heads.push(e);
  }
  return [...by.values()].sort((a, b) => a.office.localeCompare(b.office));
}

export function officeMembers(roster: Employee[], office: string): Employee[] {
  return roster.filter((e) => e.office === office).sort((a, b) => Number(b.isHead) - Number(a.isHead));
}

// Picker list: every named Office (empty ones included) and any Office an Employee is in, A–Z.
export function allOffices(roster: Employee[], names: Record<string, string>): string[] {
  return [...new Set([...Object.keys(names), ...roster.map((e) => e.office)])].sort();
}
