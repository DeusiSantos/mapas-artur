import { type TempUnit } from '../lib/weatherCodes';
import type { HourlyWeather } from '../hooks/useClimate';
/** Faixa hora a hora: hora, ícone, temperatura, chuva e pressão. */
export declare function HourStrip({ hourly, indexes, nowIndex, unit, label, anchor, }: {
    hourly: HourlyWeather;
    indexes: number[];
    nowIndex: number;
    unit: TempUnit;
    label: string;
    /** 'end' mostra primeiro as horas mais recentes (histórico) */
    anchor: 'start' | 'end';
}): import("react").JSX.Element;
