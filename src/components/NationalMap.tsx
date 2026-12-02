import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Button } from './ui';
import { PAST_DAYS, type ProvinceClimate } from '../hooks/useClimate';
import { formatNumber, formatTemp, type TempUnit } from '../lib/weatherCodes';
import { MAP_LAYERS, colorFor, formatLayerValue, legendFor, type MapLayerId } from '../lib/mapLayers';
import { LEVELS } from './levels';

/** Centro de cada polígono provincial [lat, lng], para pousar o rótulo. */
const LABEL_POSITIONS: Record<string, [number, number]> = {
  'Bengo': [-8.3, 14.03], 'Benguela': [-12.93, 13.99], 'Bié': [-12.32, 17.36], 'Cabinda': [-5.05, 12.47],
  'Cunene': [-16.5, 15.58], 'Huambo': [-12.57, 15.75], 'Huíla': [-14.74, 14.95], 'Cuando Cubango': [-16.12, 19.52],
  'Cuanza Norte': [-8.95, 15.0], 'Cuanza Sul': [-10.83, 15.04], 'Luanda': [-9.62, 13.79], 'Lunda Norte': [-8.52, 19.58],
  'Lunda Sul': [-10.17, 20.6], 'Malanje': [-9.54, 17.05], 'Moxico': [-12.88, 21.04], 'Namibe': [-15.49, 12.73],
  'Uíge': [-7.02, 15.47], 'Zaire': [-6.6, 13.56],
};

function tooltipHtml(p: ProvinceClimate, unit: TempUnit): string {
  const c = p.current;
  const rows: [string, string][] = [
    ['Temperatura', `${formatTemp(c?.temperature_2m, unit)}${unit}`],
    ['Sensação', `${formatTemp(c?.apparent_temperature, unit)}${unit}`],
    ['Chuva hoje', `${formatNumber(p.daily?.precipitation_sum?.[PAST_DAYS], 1)} mm`],
    ['Prob. de chuva', `${formatNumber(p.daily?.precipitation_probability_max?.[PAST_DAYS])}%`],
    ['Humidade', `${formatNumber(c?.relative_humidity_2m)}%`],
    ['Rajadas', `${formatNumber(c?.wind_gusts_10m)} km/h`],
    ['Alerta', LEVELS[p.level ?? 'none'].label],
  ];
  return `<strong>${p.name}</strong>${rows.map(([k, v]) => `<div class="wx-tip-row"><span>${k}</span><b>${v}</b></div>`).join('')}`;
}

/** Mapa das províncias pintadas pelo dado escolhido, com rótulos e legenda. Funciona sem mosaicos externos. */
export function NationalMap({ provinces, unit, onSelect }: { provinces: ProvinceClimate[]; unit: TempUnit; onSelect: (name: string) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const shapes = useRef<L.GeoJSON | null>(null);
  const labels = useRef<L.LayerGroup | null>(null);
  const select = useRef(onSelect);
  select.current = onSelect;

  const [layerId, setLayerId] = useState<MapLayerId>('temperature');
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const layer = MAP_LAYERS.find((l) => l.id === layerId) ?? MAP_LAYERS[0];

  useEffect(() => {
    const el = container.current;
    if (!el) return;
    let active = true;
    const m = L.map(el, { zoomSnap: 0.1, scrollWheelZoom: false, zoomControl: false, minZoom: 4, maxZoom: 9 });
    L.control.zoom({ position: 'bottomleft' }).addTo(m);
    m.setView([-11.2, 17.9], 5.5);
    m.attributionControl.addAttribution('Clima: <a href="https://open-meteo.com/">Open-Meteo.com</a>');
    map.current = m;
    labels.current = L.layerGroup().addTo(m);

    const fit = () => {
      m.invalidateSize();
      const bounds = shapes.current?.getBounds();
      if (bounds?.isValid()) m.fitBounds(bounds, { padding: [12, 12] });
    };
    const observer = new ResizeObserver(fit);
    observer.observe(el);

    // os contornos vão num ficheiro à parte, carregado só quando há um mapa no ecrã
    import('../data/angolaProvinces.json')
      .then((geo) => {
        if (!active) return;
        shapes.current = L.geoJSON(geo.default as unknown as GeoJSON.FeatureCollection, { style: { color: '#ffffff', weight: 2.5, dashArray: '6 5', fillOpacity: 1 } }).addTo(m);
        fit();
        setReady(true);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      observer.disconnect();
      m.remove();
      map.current = null;
      shapes.current = null;
    };
  }, []);

  useEffect(() => {
    const group = labels.current;
    if (!group || !ready) return;
    const byName = new Map(provinces.map((p) => [p.name, p]));
    group.clearLayers();

    shapes.current?.eachLayer((shape) => {
      const path = shape as L.Path & { feature?: { properties?: { shapeName?: string } } };
      const p = byName.get(path.feature?.properties?.shapeName ?? '');
      if (!p) return;
      const value = layer.value(p);
      path.setStyle({ fillColor: colorFor(layer, value) });
      path.unbindTooltip().bindTooltip(tooltipHtml(p, unit), { sticky: true, className: 'wx-tip' });
      path.off('click').on('click', () => select.current(p.name));

      const position = LABEL_POSITIONS[p.name] ?? p.coords;
      L.marker(position, {
        icon: L.divIcon({ className: 'wx-label', iconSize: [0, 0], html: `<div><span>${p.name}</span><strong>${formatLayerValue(layer, value, unit)}</strong></div>` }),
        alt: p.name,
      })
        // o rótulo tapa o centro do polígono: mostra o mesmo resumo
        .bindTooltip(tooltipHtml(p, unit), { className: 'wx-tip', direction: 'top', offset: [0, -16] })
        .on('click', () => select.current(p.name))
        .addTo(group);
    });
  }, [provinces, unit, layer, ready]);

  const legend = (
    <div className="rounded-md border border-border bg-card/95 p-3 text-xs shadow-sm">
      <p className="mb-2 font-semibold text-foreground">{layer.title}</p>
      <ul className="space-y-1">
        {legendFor(layer, unit).map((item) => (
          <li key={item.label} className="flex items-center gap-2 text-foreground">
            <span className="h-3.5 w-5 shrink-0 rounded-sm border border-black/10" style={{ background: item.color }} />
            {item.label}
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1" role="group" aria-label="Dado mostrado no mapa">
        {MAP_LAYERS.map((l) => (
          <Button key={l.id} size="sm" variant={l.id === layerId ? 'default' : 'outline'} aria-pressed={l.id === layerId} onClick={() => setLayerId(l.id)}>
            {l.label}
          </Button>
        ))}
      </div>
      <div className="relative">
        <div ref={container} className="wx-map relative z-0 h-[26rem] w-full overflow-hidden rounded-md border border-border sm:h-[40rem]" role="application" aria-label={`Mapa de Angola: ${layer.title}`} />
        {failed && <p className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">Não foi possível carregar o mapa das províncias.</p>}
        <div className="mt-3 sm:absolute sm:right-3 sm:top-3 sm:mt-0">{legend}</div>
      </div>
    </div>
  );
}
