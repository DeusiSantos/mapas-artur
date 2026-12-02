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
export declare const PROVINCE_COORDS: Record<string, [number, number]>;
export declare const WEATHER_THRESHOLDS: {
    /** Nível "leve" (atenção) */
    readonly rainMinor: 20;
    readonly heatMinor: 35;
    readonly windMinor: 45;
    readonly floodMinorRatio: 1.25;
    readonly dryPastMinor: 20;
    readonly dryNextMinor: 20;
    /** Precipitação diária (mm) */
    readonly rainWarning: 50;
    readonly rainCritical: 100;
    /** Temperatura máxima (°C) */
    readonly heatWarning: 38;
    readonly heatCritical: 42;
    /** Rajadas de vento (km/h) */
    readonly windWarning: 60;
    readonly windCritical: 90;
    /** Razão pico/caudal actual do rio */
    readonly floodWarningRatio: 1.5;
    readonly floodCriticalRatio: 2.5;
    /** Caudal de pico mínimo (m³/s): evita alertas em rios minúsculos onde a razão é enganadora */
    readonly floodMinPeak: 50;
    /** Veranico: precipitação acumulada (mm) nos últimos 14 dias e nos próximos 7 */
    readonly dryPastWarning: 10;
    readonly dryNextWarning: 10;
    readonly dryPastCritical: 2;
    readonly dryNextCritical: 5;
};
/** Época das chuvas (Nov–Abr). `month` é 0-11 (Date#getMonth). */
export declare function isRainySeason(month: number): boolean;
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
/**
 * Avalia a previsão diária de uma província.
 * @param pastDays nº de dias passados incluídos no início das séries (índice de "hoje" = pastDays)
 */
export declare function evaluateForecast(province: string, daily: DailyForecast, pastDays: number, month: number): WeatherAlert[];
/** Avalia o caudal previsto do rio principal junto à província (indicativo). */
export declare function evaluateFlood(province: string, daily: DailyFlood): WeatherAlert[];
export declare function sortAlerts(alerts: WeatherAlert[]): WeatherAlert[];
export {};
