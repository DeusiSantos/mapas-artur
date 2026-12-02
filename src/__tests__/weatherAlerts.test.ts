import { describe, it, expect } from 'vitest';
import {
  evaluateFlood,
  evaluateForecast,
  isRainySeason,
  sortAlerts,
  type DailyForecast,
} from '../lib/weatherAlerts';

const PAST = 14;
const days = (n: number) => Array.from({ length: n }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`);

/** 14 dias passados + 7 de previsão. */
function build(over: Partial<{ past: number; next: number[]; tmax: number; gust: number }> = {}): DailyForecast {
  const past = Array(PAST).fill(over.past ?? 8);
  const next = over.next ?? Array(7).fill(5);
  return {
    time: days(PAST + 7),
    precipitation_sum: [...past, ...next],
    temperature_2m_max: Array(PAST + 7).fill(over.tmax ?? 30),
    wind_gusts_10m_max: Array(PAST + 7).fill(over.gust ?? 20),
  };
}

describe('evaluateForecast', () => {
  it('não gera alertas em tempo normal', () => {
    expect(evaluateForecast('Huambo', build(), PAST, 11)).toEqual([]);
  });

  it('chuva ≥50 mm é aviso e ≥100 mm é crítico, só a partir de hoje', () => {
    const warn = evaluateForecast('Luanda', build({ next: [0, 0, 60, 0, 0, 0, 0] }), PAST, 11);
    expect(warn).toHaveLength(1);
    expect(warn[0]).toMatchObject({ kind: 'heavy_rain', severity: 'warning', date: '2026-12-17' });

    const crit = evaluateForecast('Luanda', build({ next: [120, 0, 0, 0, 0, 0, 0] }), PAST, 11);
    expect(crit[0]).toMatchObject({ kind: 'heavy_rain', severity: 'critical' });

    // chuva forte no passado não conta
    const d = build();
    d.precipitation_sum![2] = 200;
    expect(evaluateForecast('Luanda', d, PAST, 11).some((a) => a.kind === 'heavy_rain')).toBe(false);
  });

  it('nível leve para valores intermédios', () => {
    const r = evaluateForecast('Huambo', build({ next: [25, 5, 5, 5, 5, 5, 5], tmax: 36, gust: 50 }), PAST, 11);
    expect(r.map((a) => [a.kind, a.severity])).toEqual([
      ['heavy_rain', 'minor'],
      ['heat', 'minor'],
      ['wind', 'minor'],
    ]);
  });

  it('calor e vento respeitam os limiares', () => {
    const r = evaluateForecast('Cunene', build({ tmax: 43, gust: 65 }), PAST, 11);
    expect(r.find((a) => a.kind === 'heat')?.severity).toBe('critical');
    expect(r.find((a) => a.kind === 'wind')?.severity).toBe('warning');
  });

  it('veranico só em época de chuvas e fora de províncias áridas', () => {
    const dry = build({ past: 0.1, next: Array(7).fill(0) });
    expect(evaluateForecast('Huambo', dry, PAST, 11).find((a) => a.kind === 'dry_spell')?.severity).toBe('critical');
    expect(evaluateForecast('Huambo', dry, PAST, 6)).toEqual([]); // Julho: época seca
    expect(evaluateForecast('Namibe', dry, PAST, 11)).toEqual([]);
  });

  it('ignora valores nulos', () => {
    const d = build();
    d.precipitation_sum = d.precipitation_sum!.map(() => null);
    expect(() => evaluateForecast('Huambo', d, PAST, 11)).not.toThrow();
  });
});

describe('evaluateFlood', () => {
  const time = days(7);
  it('compara o pico com o caudal actual', () => {
    expect(evaluateFlood('Zaire', { time, river_discharge: [100, 105, 110, 120, 110, 105, 100] })).toEqual([]);
    expect(evaluateFlood('Zaire', { time, river_discharge: [100, 110, 120, 130, 120, 110, 100] })[0].severity).toBe('minor');
    expect(evaluateFlood('Zaire', { time, river_discharge: [100, 120, 160, 170, 150, 120, 100] })[0].severity).toBe('warning');
    expect(evaluateFlood('Zaire', { time, river_discharge: [100, 150, 260, 300, 200, 150, 100] })[0].severity).toBe('critical');
  });

  it('ignora subidas em rios minúsculos (caudal de pico < 50 m³/s)', () => {
    expect(evaluateFlood('Luanda', { time, river_discharge: [0.29, 0.45, 0.35, 0.29, 0.25, 0.23, 0.21] })).toEqual([]);
  });

  it('não falha com rios secos ou sem dados', () => {
    expect(evaluateFlood('Namibe', { time, river_discharge: [0, 0, 0, 0, 0, 0, 0] })).toEqual([]);
    expect(evaluateFlood('Namibe', { time, river_discharge: [null, null, null, null, null, null, null] })).toEqual([]);
    expect(evaluateFlood('Namibe', { time })).toEqual([]);
  });
});

describe('helpers', () => {
  it('isRainySeason', () => {
    expect([10, 11, 0, 3].every(isRainySeason)).toBe(true);
    expect([4, 6, 9].some(isRainySeason)).toBe(false);
  });

  it('sortAlerts põe críticos primeiro', () => {
    const base = { kind: 'wind' as const, title: '', detail: '' };
    const sorted = sortAlerts([
      { ...base, id: 'a', severity: 'warning', province: 'Bengo' },
      { ...base, id: 'b', severity: 'critical', province: 'Zaire' },
    ]);
    expect(sorted.map((a) => a.id)).toEqual(['b', 'a']);
  });
});
