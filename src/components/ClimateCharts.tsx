import type { ReactElement } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PAST_DAYS, type HourlyWeather, type ProvinceClimate } from '../hooks/useClimate';
import { toUnit, type TempUnit } from '../lib/weatherCodes';
import { WEATHER_THRESHOLDS } from '../lib/weatherAlerts';
import { Panel } from './ClimateUi';
import { formatDay } from './levels';

const GREEN = 'var(--ma-chart-green)';
const AMBER = 'var(--ma-chart-amber)';
const GRID = 'hsl(var(--ma-border))';
const MUTED = 'hsl(var(--ma-muted-foreground))';
const axis = { tick: { fill: MUTED, fontSize: 11 }, tickLine: false, axisLine: false } as const;
const tooltipStyle = { borderRadius: 8, border: '1px solid hsl(var(--ma-border))', background: 'hsl(var(--ma-popover))', color: 'hsl(var(--ma-popover-foreground))', fontSize: 12 };

const round1 = (v: number | null | undefined) => (v == null ? null : Math.round(v * 10) / 10);

function ChartCard({ title, note, children }: { title: string; note?: string; children: ReactElement }) {
  return (
    <Panel title={title}>
      {note && <p className="mb-2 text-xs text-muted-foreground">{note}</p>}
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
      </div>
    </Panel>
  );
}

export function HourlyTempChart({ hourly, unit, nowIndex }: { hourly: HourlyWeather; unit: TempUnit; nowIndex: number }) {
  const data = hourly.time.map((t, i) => {
    const v = hourly.temperature_2m[i];
    return { time: `${t.slice(8, 10)}/${t.slice(5, 7)} ${t.slice(11, 13)}h`, temp: v == null ? null : round1(toUnit(v, unit)) };
  });
  return (
    <ChartCard title={`Temperatura hora a hora (°${unit})`} note="24 h anteriores e 24 h seguintes">
      <AreaChart data={data} margin={{ top: 16, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="time" {...axis} interval={7} tickFormatter={(v: string) => v.slice(6)} />
        <YAxis {...axis} allowDecimals={false} domain={[(min: number) => Math.floor(min - 1), (max: number) => Math.ceil(max + 1)]} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v}°${unit}`, 'Temperatura']} />
        {data[nowIndex] && <ReferenceLine x={data[nowIndex].time} stroke={MUTED} strokeDasharray="4 4" label={{ value: 'Agora', position: 'top', fill: MUTED, fontSize: 11 }} />}
        <Area type="monotone" dataKey="temp" stroke={AMBER} strokeWidth={2} fill={AMBER} fillOpacity={0.12} />
      </AreaChart>
    </ChartCard>
  );
}

export function DailyRainChart({ province }: { province: ProvinceClimate }) {
  const daily = province.daily;
  if (!daily) return null;
  const data = daily.time.map((t, i) => ({ day: t, rain: round1(daily.precipitation_sum?.[i]), forecast: i >= PAST_DAYS }));
  const max = Math.max(0, ...data.map((d) => d.rain ?? 0));
  return (
    <ChartCard title="Chuva diária (mm)" note="Barras claras: últimos 14 dias · barras escuras: hoje e previsão">
      <BarChart data={data} margin={{ top: 16, right: 8, left: -16, bottom: 0 }} barCategoryGap={2}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="day" {...axis} interval={3} tickFormatter={(v: string) => formatDay(v, 'd/MM')} />
        <YAxis {...axis} />
        <Tooltip contentStyle={tooltipStyle} labelFormatter={(v: string) => formatDay(v)} formatter={(v: number, _n, item) => [`${v} mm`, item.payload.forecast ? 'Previsão' : 'Passado']} />
        {max >= WEATHER_THRESHOLDS.rainWarning * 0.6 && <ReferenceLine y={WEATHER_THRESHOLDS.rainWarning} stroke="hsl(var(--ma-destructive))" strokeDasharray="4 4" label={{ value: 'Aviso', fill: MUTED, fontSize: 11 }} />}
        <Bar dataKey="rain" radius={[4, 4, 0, 0]} isAnimationActive={false}>
          {data.map((d) => <Cell key={d.day} fill={GREEN} fillOpacity={d.forecast ? 1 : 0.4} />)}
        </Bar>
      </BarChart>
    </ChartCard>
  );
}

export function DailyTempChart({ province, unit }: { province: ProvinceClimate; unit: TempUnit }) {
  const daily = province.daily;
  if (!daily) return null;
  const conv = (v: number | null | undefined) => (v == null ? null : round1(toUnit(v, unit)));
  const data = daily.time.map((t, i) => ({ day: t, max: conv(daily.temperature_2m_max?.[i]), min: conv(daily.temperature_2m_min?.[i]) }));
  return (
    <ChartCard title={`Máximas e mínimas (°${unit})`} note="Últimos 14 dias e próximos 7">
      <LineChart data={data} margin={{ top: 16, right: 20, left: -16, bottom: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="day" {...axis} interval={3} tickFormatter={(v: string) => formatDay(v, 'd/MM')} />
        <YAxis {...axis} allowDecimals={false} domain={[(min: number) => Math.floor(min - 1), (max: number) => Math.ceil(max + 1)]} />
        <Tooltip contentStyle={tooltipStyle} labelFormatter={(v: string) => formatDay(v)} />
        <Legend wrapperStyle={{ fontSize: 12 }} formatter={(v) => <span style={{ color: MUTED }}>{v}</span>} />
        {data[PAST_DAYS] && <ReferenceLine x={data[PAST_DAYS].day} stroke={MUTED} strokeDasharray="4 4" />}
        <Line type="monotone" dataKey="max" name="Máxima" stroke={AMBER} strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="min" name="Mínima" stroke={GREEN} strokeWidth={2} dot={false} />
      </LineChart>
    </ChartCard>
  );
}

export function RiverChart({ province }: { province: ProvinceClimate }) {
  const flood = province.flood;
  const data = flood?.time.map((t, i) => ({ day: t, flow: round1(flood.river_discharge?.[i]) })) ?? [];
  if (!data.some((d) => d.flow != null)) {
    return (
      <Panel title="Caudal do rio (m³/s)">
        <p className="py-16 text-center text-sm text-muted-foreground">Sem previsão de caudal para este local.</p>
      </Panel>
    );
  }
  return (
    <ChartCard title="Caudal do rio (m³/s)" note="Rio principal junto à capital, próximos 7 dias">
      <AreaChart data={data} margin={{ top: 16, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="day" {...axis} tickFormatter={(v: string) => formatDay(v, 'd/MM')} />
        <YAxis {...axis} />
        <Tooltip contentStyle={tooltipStyle} labelFormatter={(v: string) => formatDay(v)} formatter={(v: number) => [`${v} m³/s`, 'Caudal']} />
        <Area type="monotone" dataKey="flow" stroke={GREEN} strokeWidth={2} fill={GREEN} fillOpacity={0.12} />
      </AreaChart>
    </ChartCard>
  );
}

/** Comparação nacional: chuva prevista nos próximos 7 dias por província. */
export function NationalRainChart({ provinces, onSelect }: { provinces: ProvinceClimate[]; onSelect: (name: string) => void }) {
  const data = provinces
    .map((p) => ({ name: p.name, rain: Math.round((p.daily?.precipitation_sum?.slice(PAST_DAYS) ?? []).reduce<number>((a, v) => a + (v ?? 0), 0)) }))
    .sort((a, b) => b.rain - a.rain);
  return (
    <Panel title="Chuva prevista nos próximos 7 dias (mm)">
      <div className="h-[26rem]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 24, left: 8, bottom: 0 }} barCategoryGap={3}>
            <CartesianGrid stroke={GRID} horizontal={false} />
            <XAxis type="number" {...axis} />
            <YAxis type="category" dataKey="name" width={116} interval={0} {...axis} />
            <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v} mm`, '7 dias']} />
            <Bar dataKey="rain" fill={GREEN} radius={[0, 4, 4, 0]} isAnimationActive={false} className="cursor-pointer" onClick={(d: { name: string }) => onSelect(d.name)} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}
