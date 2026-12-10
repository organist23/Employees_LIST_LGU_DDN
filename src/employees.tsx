import { createContext, useContext } from 'react';
import { OFFICE_NAMES } from './offices';
import type { Employee } from './types';

export type RosterValue = { employees: Employee[]; officeNames: Record<string, string>; refresh: () => Promise<void> };

export const RosterContext = createContext<RosterValue>({ employees: [], officeNames: OFFICE_NAMES, refresh: async () => {} });

export const useEmployees = () => useContext(RosterContext).employees;
// The 26 Offices plus those added on this phone.
export const useOfficeNames = () => useContext(RosterContext).officeNames;
// Reload the roster after a write, so every screen shows it at once.
export const useRefresh = () => useContext(RosterContext).refresh;
