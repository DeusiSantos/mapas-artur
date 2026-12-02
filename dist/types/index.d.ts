import { type ClimaConfig } from './config';
export type ClimaProps = Partial<ClimaConfig>;
/** Todas as rotas do clima. Montar em `${basePath}/*`. */
export declare const ClimaRoutes: (props: ClimaProps) => import("react").JSX.Element;
export declare const SalaCritica: (props: ClimaProps) => import("react").JSX.Element;
export declare const TempoPorProvincia: (props: ClimaProps) => import("react").JSX.Element;
export declare const AlertasClimaticos: (props: ClimaProps) => import("react").JSX.Element;
/** Cartão resumido para o dashboard. */
export declare const ChuvaHoje: (props: ClimaProps) => import("react").JSX.Element;
export declare const MapaClima: (props: ClimaProps) => import("react").JSX.Element;
export { ClimaProvider, DEFAULT_CONFIG, type ClimaConfig } from './config';
export { climaMenu, type ClimaMenuItem } from './menu';
export { useClimateOverview, useProvinceHourly, type ClimateOverview, type ProvinceClimate } from './hooks/useClimate';
export { PROVINCE_COORDS, WEATHER_THRESHOLDS, type WeatherAlert, type WeatherAlertKind, type WeatherAlertSeverity } from './lib/weatherAlerts';
