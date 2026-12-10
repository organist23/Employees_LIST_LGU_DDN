export function cleanName(s: unknown): string {
  return String(s ?? '').replace(/\s+/g, ' ').trim().toUpperCase();
}

const SUFFIX = /\s+(JR\.?|SR\.?|II|III|IV)$/;

export function splitSuffix(name: string): { name: string; suffix: string } {
  const m = name.match(SUFFIX);
  return m ? { name: name.slice(0, m.index).trim(), suffix: m[1] } : { name, suffix: '' };
}

// Source header (apostrophes dropped, spaces collapsed) → Office. Approved in spec.md Assumptions.
const ALIASES: Record<string, string> = {
  'MAYORS OFFICE': 'MO',
  'SUB OFFICE/MO': 'MO',
  'OFFICE OF THE MAYOR': 'MO',
  'MARKET/MTO': 'MTO',
  'SLAUGHTER/MTO': 'MTO',
  MPDC: 'MPDO',
  RHU: 'MHO',
  MCR: 'LCR',
  'ACCOUNTING OFFICE': 'MACCO',
};

export const OFFICES = [
  'MO', 'MTO', 'MPDO', 'MHO', 'LCR', 'MACCO', 'HRMO', 'PESO', 'TOURISM', 'MENRO', 'MASSO',
  'MBO', 'SB', 'MCDO', 'LYDO', 'GSO', 'MAGRO', 'MSWDO', 'MDRRMO', 'MEO',
  'DTI', 'DAR', 'DILG', 'COA', 'PNP', 'COMELEC',
];

export function mapOffice(header: string): string | null {
  const key = cleanName(header).replace(/'/g, '');
  if (ALIASES[key]) return ALIASES[key];
  return OFFICES.includes(key) ? key : null;
}
