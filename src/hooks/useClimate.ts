import { QueryClient, useQuery } from '@tanstack/react-query';
import { useClimaConfig, type ClimaConfig } from '../config';
import {
  PROVINCE_COORDS,
  evaluateFlood,
  evaluateForecast,
  sortAlerts,
  type DailyFlood,
  type DailyForecast,
  type WeatherAlert,
  type WeatherAlertSeverity,
} from '../lib/weatherAlerts';

/** Cache própria: o projecto de destino não precisa de configurar o React Query. */
const client = new QueryClient();

const withKey = (url: string, apiKey?: string) => (apiKey ? `${url}&apikey=${encodeURIComponent(apiKey)}` : url);
export const PAST_DAYS = 14;
const FORECAST_DAYS = 7;
const REFRESH_MS = 15 * 60 * 1000;

type Series = (number | null)[];

export interface CurrentWeather {
  time: string;
  temperature_2m: number | null;
  apparent_temperature: number | null;
  relative_humidity_2m: number | null;
  precipitation: number | null;
  weather_code: number | null;
  wind_speed_10m: number | null;
  wind_gusts_10m: number | null;
  pressure_msl: number | null;
  is_day: number | null;
}

export interface ClimateDaily extends DailyForecast {
  weather_code?: Series;
  temperature_2m_min?: Series;
  precipitation_probability_max?: Series;
  uv_index_max?: Series;
}

export interface ProvinceClimate {
  name: string;
  coords: [number, number];
  current: CurrentWeather | null;
  daily: ClimateDaily | null;
  flood: DailyFlood | null;
  alerts: WeatherAlert[];
  /** Nível do alerta mais grave, ou null se não houver alertas */
  level: WeatherAlertSeverity | null;
}

export interface ClimateOverview {
  provinces: ProvinceClimate[];
  alerts: WeatherAlert[];
  /** Milissegundos. Número e não `Date`: a cache é guardada em JSON no localStorage. */
  fetchedAt: number;
  /** true se a previsão de caudal falhou mas a previsão meteorológica funcionou */
  floodUnavailable: boolean;
}

export interface HourlyWeather {
  time: string[];
  temperature_2m: Series;
  weather_code: Series;
  precipitation: Series;
  precipitation_probability: Series;
  pressure_msl: Series;
  wind_speed_10m: Series;
  relative_humidity_2m: Series;
  is_day: Series;
}

/** Open-Meteo devolve um objeto para 1 local e um array para vários. */
const asArray = <T,>(v: T | T[]): T[] => (Array.isArray(v) ? v : [v]);

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
  return res.json() as Promise<T>;
}

type ForecastLocation = { current?: CurrentWeather; daily?: ClimateDaily };
type FloodLocation = { daily?: DailyFlood };

async function fetchOverview(config: ClimaConfig): Promise<ClimateOverview> {
  const names = Object.keys(PROVINCE_COORDS);
  const lat = names.map((p) => PROVINCE_COORDS[p][0]).join(',');
  const lon = names.map((p) => PROVINCE_COORDS[p][1]).join(',');

  const forecastUrl =
    `${config.forecastUrl}?latitude=${lat}&longitude=${lon}` +
    '&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,pressure_msl,is_day' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_gusts_10m_max,uv_index_max' +
    `&past_days=${PAST_DAYS}&forecast_days=${FORECAST_DAYS}&timezone=Africa%2FLuanda`;
  const floodUrl =
    `${config.floodUrl}?latitude=${lat}&longitude=${lon}` +
    `&daily=river_discharge&forecast_days=${FORECAST_DAYS}`;

  const [forecastRes, floodRes] = await Promise.allSettled([
    getJson<ForecastLocation | ForecastLocation[]>(withKey(forecastUrl, config.apiKey)),
    getJson<FloodLocation | FloodLocation[]>(withKey(floodUrl, config.apiKey)),
  ]);
  if (forecastRes.status === 'rejected') throw forecastRes.reason;

  const forecast = asArray(forecastRes.value);
  const flood = floodRes.status === 'fulfilled' ? asArray(floodRes.value) : [];
  const month = new Date().getMonth();

  const provinces: ProvinceClimate[] = names.map((name, i) => {
    const daily = forecast[i]?.daily ?? null;
    const river = flood[i]?.daily ?? null;
    const alerts = sortAlerts([
      ...(daily ? evaluateForecast(name, daily, PAST_DAYS, month) : []),
      ...(river ? evaluateFlood(name, river) : []),
    ]);
    return {
      name,
      coords: PROVINCE_COORDS[name],
      current: forecast[i]?.current ?? null,
      daily,
      flood: river,
      alerts,
      level: alerts[0]?.severity ?? null,
    };
  });

  return {
    provinces,
    alerts: sortAlerts(provinces.flatMap((p) => p.alerts)),
    fetchedAt: Date.now(),
    floodUnavailable: floodRes.status === 'rejected',
  };
}

export function useClimateOverview() {
  const config = useClimaConfig();
  return useQuery({
    queryKey: ['climate', 'overview', config.forecastUrl, config.floodUrl, config.apiKey],
    queryFn: () => fetchOverview(config),
    staleTime: REFRESH_MS,
    refetchInterval: REFRESH_MS,
    gcTime: 60 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  }, client);
}

/** Últimas 24 h e próximas 24 h, hora a hora, para uma província. */
export function useProvinceHourly(name: string) {
  const config = useClimaConfig();
  return useQuery({
    queryKey: ['climate', 'hourly', name, config.forecastUrl, config.apiKey],
    queryFn: async () => {
      const [lat, lon] = PROVINCE_COORDS[name];
      const url =
        `${config.forecastUrl}?latitude=${lat}&longitude=${lon}` +
        '&hourly=temperature_2m,weather_code,precipitation,precipitation_probability,pressure_msl,wind_speed_10m,relative_humidity_2m,is_day' +
        '&past_hours=24&forecast_hours=24&timezone=Africa%2FLuanda';
      const res = await getJson<{ hourly: HourlyWeather }>(withKey(url, config.apiKey));
      return res.hourly;
    },
    staleTime: REFRESH_MS,
    refetchInterval: REFRESH_MS,
    retry: 1,
    refetchOnWindowFocus: false,
  }, client);
}
