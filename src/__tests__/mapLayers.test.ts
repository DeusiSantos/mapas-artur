import { describe, it, expect } from 'vitest';
import { MAP_LAYERS, NO_DATA_COLOR, colorFor, formatLayerValue, legendFor } from '../lib/mapLayers';

const layer = (id: string) => MAP_LAYERS.find((l) => l.id === id)!;

describe('mapLayers', () => {
  it('classifica nos limites e acima do máximo', () => {
    const t = layer('temperature');
    expect(colorFor(t, 10)).toBe(t.classes[0].color);
    expect(colorFor(t, 18)).toBe(t.classes[1].color);
    expect(colorFor(t, 50)).toBe(t.classes[t.classes.length - 1].color);
    expect(colorFor(t, null)).toBe(NO_DATA_COLOR);
  });

  it('cada camada tem uma legenda por classe', () => {
    for (const l of MAP_LAYERS) expect(legendFor(l, 'C')).toHaveLength(l.classes.length);
  });

  it('converte a temperatura para °F no valor e na legenda', () => {
    expect(formatLayerValue(layer('temperature'), 20, 'F')).toBe('68°F');
    expect(legendFor(layer('temperature'), 'F')[0].label).toBe('menos de 64°F');
  });

  it('níveis de alerta usam os nomes', () => {
    const a = layer('alerts');
    expect(formatLayerValue(a, 0, 'C')).toBe('Normal');
    expect(formatLayerValue(a, 3, 'C')).toBe('Crítico');
    expect(colorFor(a, 3)).toBe(a.classes[3].color);
  });
});
