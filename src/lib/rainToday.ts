import { PAST_DAYS, type ProvinceClimate } from '../hooks/useClimate';

export interface RainRow {
  name: string;
  /** Estado do céu neste momento */
  code: number | null;
  /** Precipitação neste momento (mm) */
  now: number;
  /** Probabilidade máxima de chuva hoje (%) */
  probability: number | null;
  /** Acumulado previsto para hoje (mm) */
  total: number | null;
}

/** Mínimo para contar como "a chover" (mm); abaixo disto seria mostrado como 0 mm. */
const MIN_RAIN_MM = 0.1;

export const isRainingNow = (precipitation: number | null | undefined) => (precipitation ?? 0) >= MIN_RAIN_MM;

/** Separa as províncias onde está a chover das que têm maior probabilidade de chuva hoje. */
export function rainToday(provinces: ProvinceClimate[], limit = 5): { raining: RainRow[]; likely: RainRow[] } {
  const rows = provinces.map((p) => {
    const code = p.current?.weather_code ?? null;
    const now = p.current?.precipitation ?? 0;
    return {
      name: p.name,
      code,
      now,
      probability: p.daily?.precipitation_probability_max?.[PAST_DAYS] ?? null,
      total: p.daily?.precipitation_sum?.[PAST_DAYS] ?? null,
      // Só com precipitação: o código do céu pode indicar chuvisco com 0 mm.
      isRaining: isRainingNow(now),
    };
  });
  const byChance = (a: RainRow, b: RainRow) => (b.probability ?? 0) - (a.probability ?? 0) || (b.total ?? 0) - (a.total ?? 0);
  return {
    raining: rows.filter((r) => r.isRaining).sort((a, b) => b.now - a.now || byChance(a, b)),
    likely: rows.filter((r) => !r.isRaining && (r.probability ?? 0) > 0).sort(byChance).slice(0, limit),
  };
}
