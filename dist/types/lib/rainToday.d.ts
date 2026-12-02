import { type ProvinceClimate } from '../hooks/useClimate';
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
export declare const isRainingNow: (precipitation: number | null | undefined) => boolean;
/** Separa as províncias onde está a chover das que têm maior probabilidade de chuva hoje. */
export declare function rainToday(provinces: ProvinceClimate[], limit?: number): {
    raining: RainRow[];
    likely: RainRow[];
};
