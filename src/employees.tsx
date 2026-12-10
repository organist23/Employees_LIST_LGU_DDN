import { createContext, useContext } from 'react';
import type { Employee } from './types';

export const EmployeesContext = createContext<Employee[]>([]);

export const useEmployees = () => useContext(EmployeesContext);
