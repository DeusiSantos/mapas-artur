import { type ProvinceClimate } from '../hooks/useClimate';
import { type TempUnit } from '../lib/weatherCodes';
/** Mapa das províncias pintadas pelo dado escolhido, com rótulos e legenda. Funciona sem mosaicos externos. */
export declare function NationalMap({ provinces, unit, onSelect }: {
    provinces: ProvinceClimate[];
    unit: TempUnit;
    onSelect: (name: string) => void;
}): import("react").JSX.Element;
