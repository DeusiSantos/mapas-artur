import { useEffect, useState } from 'react';
import type { TempUnit } from '../lib/weatherCodes';

const UNIT_KEY = 'mapas-artur:unidade';

export function useTempUnit(): [TempUnit, (u: TempUnit) => void] {
  const [unit, setUnit] = useState<TempUnit>(() => {
    try { return localStorage.getItem(UNIT_KEY) === 'F' ? 'F' : 'C'; } catch { return 'C'; }
  });
  useEffect(() => {
    try { localStorage.setItem(UNIT_KEY, unit); } catch { /* sem armazenamento */ }
  }, [unit]);
  return [unit, setUnit];
}
