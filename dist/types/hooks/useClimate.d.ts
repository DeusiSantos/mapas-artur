import { type DailyFlood, type DailyForecast, type WeatherAlert, type WeatherAlertSeverity } from '../lib/weatherAlerts';
export declare const PAST_DAYS = 14;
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
export declare function useClimateOverview(): import("@tanstack/react-query").UseQueryResult<ClimateOverview, Error>;
/** Últimas 24 h e próximas 24 h, hora a hora, para uma província. */
export declare function useProvinceHourly(name: string): import("@tanstack/react-query").UseQueryResult<HourlyWeather, Error>;
export {};
