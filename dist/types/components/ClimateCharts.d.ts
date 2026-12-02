import { type HourlyWeather, type ProvinceClimate } from '../hooks/useClimate';
import { type TempUnit } from '../lib/weatherCodes';
export declare function HourlyTempChart({ hourly, unit, nowIndex }: {
    hourly: HourlyWeather;
    unit: TempUnit;
    nowIndex: number;
}): import("react").JSX.Element;
export declare function DailyRainChart({ province }: {
    province: ProvinceClimate;
}): import("react").JSX.Element | null;
export declare function DailyTempChart({ province, unit }: {
    province: ProvinceClimate;
    unit: TempUnit;
}): import("react").JSX.Element | null;
export declare function RiverChart({ province }: {
    province: ProvinceClimate;
}): import("react").JSX.Element;
/** Comparação nacional: chuva prevista nos próximos 7 dias por província. */
export declare function NationalRainChart({ provinces, onSelect }: {
    provinces: ProvinceClimate[];
    onSelect: (name: string) => void;
}): import("react").JSX.Element;
