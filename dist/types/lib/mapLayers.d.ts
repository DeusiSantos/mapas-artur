import { type ProvinceClimate } from '../hooks/useClimate';
import { type TempUnit } from './weatherCodes';
export type MapLayerId = 'temperature' | 'rain' | 'probability' | 'humidity' | 'wind' | 'alerts';
export interface MapClass {
    /** Limite superior (exclusivo); a última classe usa Infinity */
    max: number;
    color: string;
}
export interface MapLayer {
    id: MapLayerId;
    label: string;
    title: string;
    value: (p: ProvinceClimate) => number | null;
    classes: MapClass[];
}
export declare const MAP_LAYERS: MapLayer[];
export declare const NO_DATA_COLOR = "#b6c0cc";
export declare function colorFor(layer: MapLayer, value: number | null): string;
export declare function formatLayerValue(layer: MapLayer, value: number | null, unit: TempUnit): string;
export declare function legendFor(layer: MapLayer, unit: TempUnit): {
    color: string;
    label: string;
}[];
