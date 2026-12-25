import { createContext, useContext } from 'react';

export const DashboardContext = createContext(null);

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) {
    throw new Error('useDashboard debe utilizarse dentro de DashboardContext.Provider');
  }
  return ctx;
}
