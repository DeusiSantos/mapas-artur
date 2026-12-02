import { PAST_DAYS, type ProvinceClimate } from '../hooks/useClimate';
import { formatNumber, toUnit, type TempUnit } from './weatherCodes';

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

const ramp = (limits: number[], colors: string[]): MapClass[] =>
  colors.map((color, i) => ({ color, max: limits[i] ?? Infinity }));

const BLUES = ['#d9e0e8', '#cfe8fb', '#9bd0f5', '#5aaee8', '#3b8fd9', '#2f6fbd'];
const ALERT_RANK = { minor: 1, warning: 2, critical: 3 } as const;

export const MAP_LAYERS: MapLayer[] = [
  {
    id: 'temperature',
    label: 'Temperatura',
    title: 'Temperatura actual',
    value: (p) => p.current?.temperature_2m ?? null,
    classes: ramp([18, 22, 26, 30, 34], ['#5b9bd5', '#9ecbf0', '#a8e6a1', '#f9e27d', '#f6ad49', '#ef6a5a']),
  },
  {
    id: 'rain',
    label: 'Chuva hoje',
    title: 'Chuva acumulada hoje',
    value: (p) => p.daily?.precipitation_sum?.[PAST_DAYS] ?? null,
    classes: ramp([1, 5, 10, 20, 50], BLUES),
  },
  {
    id: 'probability',
    label: 'Prob. de chuva',
    title: 'Probabilidade de chuva hoje',
    value: (p) => p.daily?.precipitation_probability_max?.[PAST_DAYS] ?? null,
    classes: ramp([20, 40, 60, 80], BLUES.slice(0, 5)),
  },
  {
    id: 'humidity',
    label: 'Humidade',
    title: 'Humidade actual',
    value: (p) => p.current?.relative_humidity_2m ?? null,
    classes: ramp([40, 55, 70, 85], ['#fbf1d3', '#dcefc9', '#a9dba4', '#72c083', '#46a06a']),
  },
  {
    id: 'wind',
    label: 'Vento',
    title: 'Rajadas actuais',
    value: (p) => p.current?.wind_gusts_10m ?? null,
    classes: ramp([20, 30, 45, 60], ['#e4e0f7', '#d2c9fb', '#c4b5fd', '#a78bfa', '#8b6ee0']),
  },
  {
    id: 'alerts',
    label: 'Alertas',
    title: 'Nível de alerta (7 dias)',
    value: (p) => (p.level ? ALERT_RANK[p.level] : 0),
    classes: ramp([1, 2, 3], ['#a7dfc0', '#8cc4ee', '#f8c35a', '#ee7168']),
  },
];

export const NO_DATA_COLOR = '#b6c0cc';

export function colorFor(layer: MapLayer, value: number | null): string {
  if (value == null) return NO_DATA_COLOR;
  return (layer.classes.find((c) => value < c.max) ?? layer.classes[layer.classes.length - 1]).color;
}

const ALERT_LABELS = ['Normal', 'Leve', 'Aviso', 'Crítico'];

export function formatLayerValue(layer: MapLayer, value: number | null, unit: TempUnit): string {
  if (value == null) return '—';
  switch (layer.id) {
    case 'temperature': return `${Math.round(toUnit(value, unit))}°${unit}`;
    case 'rain': return `${formatNumber(value, 1)} mm`;
    case 'probability':
    case 'humidity': return `${formatNumber(value)}%`;
    case 'wind': return `${formatNumber(value)} km/h`;
    case 'alerts': return ALERT_LABELS[value] ?? '—';
  }
}

export function legendFor(layer: MapLayer, unit: TempUnit): { color: string; label: string }[] {
  if (layer.id === 'alerts') return layer.classes.map((c, i) => ({ color: c.color, label: ALERT_LABELS[i] }));
  const show = (v: number) => (layer.id === 'temperature' ? Math.round(toUnit(v, unit)) : v);
  const suffix = { temperature: `°${unit}`, rain: ' mm', probability: '%', humidity: '%', wind: ' km/h', alerts: '' }[layer.id];
  return layer.classes.map((c, i) => {
    const min = i === 0 ? null : layer.classes[i - 1].max;
    let label: string;
    if (min == null) label = `menos de ${show(c.max)}${suffix}`;
    else if (c.max === Infinity) label = `${show(min)}${suffix} ou mais`;
    else label = `${show(min)} a ${show(c.max)}${suffix}`;
    return { color: c.color, label };
  });
}
