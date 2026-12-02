/**
 * Alertas meteorológicos automáticos (FASE DE TESTE).
 *
 * Fonte: Open-Meteo (previsão) e Open-Meteo Flood API (caudal de rios, GloFAS).
 * Os limiares abaixo são INDICATIVOS e devem ser substituídos pelos limiares
 * oficiais do INAMET quando forem acordados.
 */

export type WeatherAlertKind = 'heavy_rain' | 'flood_risk' | 'dry_spell' | 'heat' | 'wind';
export type WeatherAlertSeverity = 'critical' | 'warning' | 'minor';

export interface WeatherAlert {
  id: string;
  kind: WeatherAlertKind;
  severity: WeatherAlertSeverity;
  province: string;
  title: string;
  detail: string;
  /** Data (YYYY-MM-DD) do pico previsto, quando aplicável. */
  date?: string;
}

/** Coordenadas aproximadas das capitais provinciais [lat, lng]. */
export const PROVINCE_COORDS: Record<string, [number, number]> = {
  'Bengo': [-8.83, 13.83],
  'Benguela': [-12.58, 13.4],
  'Bié': [-12.58, 17.67],
  'Cabinda': [-5.55, 12.19],
  'Cuando Cubango': [-16.17, 18.67],
  'Cuanza Norte': [-9.25, 15.17],
  'Cuanza Sul': [-10.92, 15.17],
  'Cunene': [-16.5, 16.0],
  'Huambo': [-12.78, 15.73],
  'Huíla': [-14.92, 14.92],
  'Luanda': [-8.84, 13.23],
  'Lunda Norte': [-8.42, 19.17],
  'Lunda Sul': [-10.33, 20.0],
  'Malanje': [-9.53, 16.33],
  'Moxico': [-13.42, 21.42],
  'Namibe': [-15.2, 12.0],
  'Uíge': [-7.62, 15.08],
  'Zaire': [-6.5, 13.0],
};

export const WEATHER_THRESHOLDS = {
  /** Nível "leve" (atenção) */
  rainMinor: 20,
  heatMinor: 35,
  windMinor: 45,
  floodMinorRatio: 1.25,
  dryPastMinor: 20,
  dryNextMinor: 20,
  /** Precipitação diária (mm) */
  rainWarning: 50,
  rainCritical: 100,
  /** Temperatura máxima (°C) */
  heatWarning: 38,
  heatCritical: 42,
  /** Rajadas de vento (km/h) */
  windWarning: 60,
  windCritical: 90,
  /** Razão pico/caudal actual do rio */
  floodWarningRatio: 1.5,
  floodCriticalRatio: 2.5,
  /** Caudal de pico mínimo (m³/s): evita alertas em rios minúsculos onde a razão é enganadora */
  floodMinPeak: 50,
  /** Veranico: precipitação acumulada (mm) nos últimos 14 dias e nos próximos 7 */
  dryPastWarning: 10,
  dryNextWarning: 10,
  dryPastCritical: 2,
  dryNextCritical: 5,
} as const;

/** Províncias onde a ausência de chuva é normal e não deve gerar alerta de seca. */
const ARID_PROVINCES = new Set(['Namibe']);

/** Época das chuvas (Nov–Abr). `month` é 0-11 (Date#getMonth). */
export function isRainySeason(month: number): boolean {
  return month >= 10 || month <= 3;
}

type Series = (number | null)[];

export interface DailyForecast {
  time: string[];
  precipitation_sum?: Series;
  temperature_2m_max?: Series;
  wind_gusts_10m_max?: Series;
}

export interface DailyFlood {
  time: string[];
  river_discharge?: Series;
}

function peak(values: Series | undefined, from: number): { value: number; index: number } | null {
  if (!values) return null;
  let best: { value: number; index: number } | null = null;
  for (let i = from; i < values.length; i++) {
    const v = values[i];
    if (v == null || Number.isNaN(v)) continue;
    if (!best || v > best.value) best = { value: v, index: i };
  }
  return best;
}

function sum(values: Series | undefined, from: number, to: number): number | null {
  if (!values) return null;
  let total = 0;
  let count = 0;
  for (let i = Math.max(from, 0); i < Math.min(to, values.length); i++) {
    const v = values[i];
    if (v == null || Number.isNaN(v)) continue;
    total += v;
    count++;
  }
  return count === 0 ? null : total;
}

const fmt = (n: number) => Math.round(n).toString();
const fmt1 = (n: number) => (Math.round(n * 10) / 10).toString().replace('.', ',');

function levelFor(
  value: number,
  minor: number,
  warning: number,
  critical: number,
): WeatherAlertSeverity | null {
  if (value >= critical) return 'critical';
  if (value >= warning) return 'warning';
  if (value >= minor) return 'minor';
  return null;
}

/**
 * Avalia a previsão diária de uma província.
 * @param pastDays nº de dias passados incluídos no início das séries (índice de "hoje" = pastDays)
 */
export function evaluateForecast(
  province: string,
  daily: DailyForecast,
  pastDays: number,
  month: number,
): WeatherAlert[] {
  const t = WEATHER_THRESHOLDS;
  const alerts: WeatherAlert[] = [];

  const rain = peak(daily.precipitation_sum, pastDays);
  const rainLevel = rain && levelFor(rain.value, t.rainMinor, t.rainWarning, t.rainCritical);
  if (rain && rainLevel) {
    alerts.push({
      id: `${province}-heavy_rain`,
      kind: 'heavy_rain',
      severity: rainLevel,
      province,
      title: {
        minor: 'Chuva moderada prevista',
        warning: 'Chuva intensa prevista',
        critical: 'Chuva muito intensa prevista',
      }[rainLevel],
      detail: `${fmt(rain.value)} mm em 24 h`,
      date: daily.time[rain.index],
    });
  }

  const heat = peak(daily.temperature_2m_max, pastDays);
  const heatLevel = heat && levelFor(heat.value, t.heatMinor, t.heatWarning, t.heatCritical);
  if (heat && heatLevel) {
    alerts.push({
      id: `${province}-heat`,
      kind: 'heat',
      severity: heatLevel,
      province,
      title: {
        minor: 'Tempo quente previsto',
        warning: 'Calor intenso previsto',
        critical: 'Calor extremo previsto',
      }[heatLevel],
      detail: `Máxima de ${fmt(heat.value)} °C`,
      date: daily.time[heat.index],
    });
  }

  const wind = peak(daily.wind_gusts_10m_max, pastDays);
  const windLevel = wind && levelFor(wind.value, t.windMinor, t.windWarning, t.windCritical);
  if (wind && windLevel) {
    alerts.push({
      id: `${province}-wind`,
      kind: 'wind',
      severity: windLevel,
      province,
      title: {
        minor: 'Vento moderado previsto',
        warning: 'Ventos fortes previstos',
        critical: 'Ventos muito fortes previstos',
      }[windLevel],
      detail: `Rajadas até ${fmt(wind.value)} km/h`,
      date: daily.time[wind.index],
    });
  }

  if (isRainySeason(month) && !ARID_PROVINCES.has(province)) {
    const past = sum(daily.precipitation_sum, pastDays - 14, pastDays);
    const next = sum(daily.precipitation_sum, pastDays, pastDays + 7);
    if (past != null && next != null) {
      let level: WeatherAlertSeverity | null = null;
      if (past < t.dryPastCritical && next < t.dryNextCritical) level = 'critical';
      else if (past < t.dryPastWarning && next < t.dryNextWarning) level = 'warning';
      else if (past < t.dryPastMinor && next < t.dryNextMinor) level = 'minor';
      if (level) {
        alerts.push({
          id: `${province}-dry_spell`,
          kind: 'dry_spell',
          severity: level,
          province,
          title: {
            minor: 'Pouca chuva em época de chuvas',
            warning: 'Veranico em época de chuvas',
            critical: 'Seca em época de chuvas',
          }[level],
          detail: `${fmt1(past)} mm nos últimos 14 dias; ${fmt1(next)} mm previstos em 7 dias`,
        });
      }
    }
  }

  return alerts;
}

/** Avalia o caudal previsto do rio principal junto à província (indicativo). */
export function evaluateFlood(province: string, daily: DailyFlood): WeatherAlert[] {
  const t = WEATHER_THRESHOLDS;
  const series = daily.river_discharge;
  if (!series) return [];

  const baseIdx = series.findIndex((v) => v != null && v > 0);
  if (baseIdx < 0) return [];
  const base = series[baseIdx] as number;

  const top = peak(series, baseIdx);
  if (!top || top.value < t.floodMinPeak) return [];

  const ratio = top.value / base;
  const level = levelFor(ratio, t.floodMinorRatio, t.floodWarningRatio, t.floodCriticalRatio);
  if (!level) return [];

  return [
    {
      id: `${province}-flood_risk`,
      kind: 'flood_risk',
      severity: level,
      province,
      title: {
        minor: 'Ligeira subida do caudal do rio',
        warning: 'Subida do caudal do rio',
        critical: 'Risco de cheia: caudal a subir muito',
      }[level],
      detail: `Caudal previsto ×${ratio.toFixed(1)} (${fmt(base)} → ${fmt(top.value)} m³/s)`,
      date: daily.time[top.index],
    },
  ];
}

export function sortAlerts(alerts: WeatherAlert[]): WeatherAlert[] {
  const rank = { critical: 0, warning: 1, minor: 2 } as const;
  return [...alerts].sort(
    (a, b) => rank[a.severity] - rank[b.severity] || a.province.localeCompare(b.province, 'pt'),
  );
}
