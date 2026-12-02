/** Códigos de tempo WMO usados pelo Open-Meteo. */
export type SkyKind = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'heavy_rain' | 'storm';

export function describeWeather(code: number | null | undefined): { kind: SkyKind; label: string } {
  if (code == null) return { kind: 'cloudy', label: 'Sem dados' };
  if (code === 0) return { kind: 'clear', label: 'Céu limpo' };
  if (code === 1 || code === 2) return { kind: 'partly', label: 'Parcialmente nublado' };
  if (code === 3) return { kind: 'cloudy', label: 'Nublado' };
  if (code === 45 || code === 48) return { kind: 'fog', label: 'Nevoeiro' };
  if (code >= 51 && code <= 57) return { kind: 'drizzle', label: 'Chuvisco' };
  if (code === 65 || code === 67 || code === 82) return { kind: 'heavy_rain', label: 'Chuva forte' };
  if ((code >= 61 && code <= 66) || code === 80 || code === 81) return { kind: 'rain', label: 'Chuva' };
  if (code >= 95) return { kind: 'storm', label: 'Trovoada' };
  return { kind: 'cloudy', label: 'Nublado' };
}

export type TempUnit = 'C' | 'F';

export const toUnit = (celsius: number, unit: TempUnit) => (unit === 'C' ? celsius : (celsius * 9) / 5 + 32);

export function formatTemp(celsius: number | null | undefined, unit: TempUnit): string {
  return celsius == null ? '—' : `${Math.round(toUnit(celsius, unit))}°`;
}

export function formatNumber(value: number | null | undefined, digits = 0): string {
  return value == null ? '—' : value.toLocaleString('pt-PT', { maximumFractionDigits: digits });
}
