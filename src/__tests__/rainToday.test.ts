import { describe, it, expect } from 'vitest';
import { rainToday } from '../lib/rainToday';
import { PAST_DAYS, type ProvinceClimate } from '../hooks/useClimate';

function province(name: string, { now = 0, code = 0, probability = 0, total = 0 }): ProvinceClimate {
  const at = (v: number) => [...Array(PAST_DAYS).fill(99), v];
  return {
    name,
    coords: [0, 0],
    current: { precipitation: now, weather_code: code } as ProvinceClimate['current'],
    daily: { time: [], precipitation_probability_max: at(probability), precipitation_sum: at(total) },
    flood: null,
    alerts: [],
    level: null,
  };
}

describe('rainToday', () => {
  it('mostra à parte as províncias com precipitação neste momento', () => {
    const r = rainToday([
      province('Huambo', { now: 0.4, code: 61, probability: 60 }),
      province('Bié', { now: 2, code: 63, probability: 40 }),
      province('Uíge', { code: 51, probability: 80 }), // chuvisco no céu mas 0 mm
      province('Namibe', { now: 0.03, probability: 10 }), // vestígios, abaixo de 0,1 mm
    ]);
    expect(r.raining.map((p) => p.name)).toEqual(['Bié', 'Huambo']);
    expect(r.likely.map((p) => p.name)).toEqual(['Uíge', 'Namibe']);
  });

  it('ordena pela probabilidade de hoje, ignora 0 % e respeita o limite', () => {
    const r = rainToday(
      [
        province('A', { probability: 20 }),
        province('B', { probability: 90 }),
        province('C', { probability: 0 }),
        province('D', { probability: 50, total: 1 }),
        province('E', { probability: 50, total: 8 }),
      ],
      3,
    );
    expect(r.raining).toEqual([]);
    expect(r.likely.map((p) => p.name)).toEqual(['B', 'E', 'D']);
  });
});
