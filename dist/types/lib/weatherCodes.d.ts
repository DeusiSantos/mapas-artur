/** Códigos de tempo WMO usados pelo Open-Meteo. */
export type SkyKind = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'heavy_rain' | 'storm';
export declare function describeWeather(code: number | null | undefined): {
    kind: SkyKind;
    label: string;
};
export type TempUnit = 'C' | 'F';
export declare const toUnit: (celsius: number, unit: TempUnit) => number;
export declare function formatTemp(celsius: number | null | undefined, unit: TempUnit): string;
export declare function formatNumber(value: number | null | undefined, digits?: number): string;
