import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, ArrowDownUp, CalendarDays, Clock, CloudRain, Droplets, History, MapPin, Sun, Thermometer, Wind } from 'lucide-react';
import { PAST_DAYS, useClimateOverview, useProvinceHourly, type ProvinceClimate } from '../hooks/useClimate';
import { cn } from '../lib/cn';
import { PROVINCE_COORDS } from '../lib/weatherAlerts';
import { isRainingNow } from '../lib/rainToday';
import { describeWeather, formatNumber, formatTemp, type TempUnit } from '../lib/weatherCodes';
import { AlertList, LevelBadge, LoadState, Panel, RefreshButton, SourceNote, UnitToggle } from '../components/ClimateUi';
import { formatDay } from '../components/levels';
import { PageHeader, Select, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Tabs } from '../components/ui';
import { useTempUnit } from '../components/useTempUnit';
import { WeatherIcon } from '../components/WeatherIcon';
import { HourStrip } from '../components/HourStrip';
import { DailyRainChart, DailyTempChart, HourlyTempChart, RiverChart } from '../components/ClimateCharts';

const NAMES = Object.keys(PROVINCE_COORDS);
const DEFAULT = 'Luanda';

function CurrentPanel({ province, unit, className }: { province: ProvinceClimate; unit: TempUnit; className?: string }) {
  const c = province.current;
  const d = province.daily;
  const stats = [
    { icon: Thermometer, label: 'Sensação', value: `${formatTemp(c?.apparent_temperature, unit)}${unit}` },
    { icon: Droplets, label: 'Humidade', value: `${formatNumber(c?.relative_humidity_2m)} %` },
    { icon: CloudRain, label: 'Chuva agora', value: `${formatNumber(c?.precipitation, 1)} mm` },
    { icon: Wind, label: 'Vento / rajadas', value: `${formatNumber(c?.wind_speed_10m)} / ${formatNumber(c?.wind_gusts_10m)} km/h` },
    { icon: ArrowDownUp, label: 'Pressão', value: `${formatNumber(c?.pressure_msl)} hPa` },
    { icon: Sun, label: 'Índice UV máx.', value: formatNumber(d?.uv_index_max?.[PAST_DAYS], 1) },
  ];
  return (
    <Panel title={`Tempo actual em ${province.name}`} icon={<MapPin className="h-5 w-5" />} action={<LevelBadge level={province.level} />} className={cn(className, isRainingNow(c?.precipitation) && 'rain-bg')}>
      <div className="flex items-center gap-4">
        <WeatherIcon code={c?.weather_code} isDay={c?.is_day !== 0} className="h-14 w-14" />
        <p className="font-display text-5xl font-bold text-foreground">{formatTemp(c?.temperature_2m, unit)}</p>
        <div>
          <p className="font-medium text-foreground">{describeWeather(c?.weather_code).label}</p>
          <p className="text-sm text-muted-foreground">Máx. {formatTemp(d?.temperature_2m_max?.[PAST_DAYS], unit)} · Mín. {formatTemp(d?.temperature_2m_min?.[PAST_DAYS], unit)}</p>
        </div>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-border pt-4 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="flex items-center gap-3">
            <span className="ma-icon h-9 w-9 shrink-0"><s.icon className="h-4 w-4" /></span>
            <div>
              <dt className="text-xs text-muted-foreground">{s.label}</dt>
              <dd className="text-sm font-semibold text-foreground">{s.value}</dd>
            </div>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

function WeekForecast({ province, unit }: { province: ProvinceClimate; unit: TempUnit }) {
  const d = province.daily;
  if (!d) return null;
  return (
    <Panel title="Previsão para 7 dias" icon={<CalendarDays className="h-5 w-5" />} flush>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Dia</TableHead>
            <TableHead>Tempo</TableHead>
            <TableHead className="text-right">Mín.</TableHead>
            <TableHead className="text-right">Máx.</TableHead>
            <TableHead className="text-right">Chuva</TableHead>
            <TableHead className="text-right">Probab.</TableHead>
            <TableHead className="text-right">Rajadas</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {d.time.slice(PAST_DAYS).map((t, n) => {
            const i = n + PAST_DAYS;
            return (
              <TableRow key={t}>
                <TableCell className="whitespace-nowrap font-medium"><span className="block first-letter:uppercase">{n === 0 ? 'Hoje' : formatDay(t, 'EEEE, d/MM')}</span></TableCell>
                <TableCell>
                  <span className="flex items-center gap-2 whitespace-nowrap">
                    <WeatherIcon code={d.weather_code?.[i]} className="h-5 w-5" />
                    {describeWeather(d.weather_code?.[i]).label}
                  </span>
                </TableCell>
                <TableCell className="text-right text-muted-foreground">{formatTemp(d.temperature_2m_min?.[i], unit)}</TableCell>
                <TableCell className="text-right font-semibold">{formatTemp(d.temperature_2m_max?.[i], unit)}</TableCell>
                <TableCell className="whitespace-nowrap text-right">{formatNumber(d.precipitation_sum?.[i], 1)} mm</TableCell>
                <TableCell className="text-right">{formatNumber(d.precipitation_probability_max?.[i])} %</TableCell>
                <TableCell className="whitespace-nowrap text-right">{formatNumber(d.wind_gusts_10m_max?.[i])} km/h</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Panel>
  );
}

export default function ProvinciaClimaPage() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('p');
  const name = requested && NAMES.includes(requested) ? requested : DEFAULT;
  const [unit, setUnit] = useTempUnit();
  const overview = useClimateOverview();
  const hourly = useProvinceHourly(name);

  const province = overview.data?.provinces.find((p) => p.name === name);
  const h = hourly.data;
  // Com past_hours=24, os índices 0-23 são passado e o 24 é a hora actual.
  const nowIndex = h ? Math.min(24, h.time.length - 1) : 0;
  const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);
  const hourlyMessage = hourly.isError ? 'Não foi possível obter os dados horários.' : 'A carregar…';

  return (
      <div className="space-y-6">
        <PageHeader title="Clima por Província" subtitle="Condições actuais, histórico de 24 horas e previsão" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Select value={name} onChange={(e) => setParams({ p: e.target.value })} aria-label="Província" className="w-full sm:w-64" options={NAMES.map((n) => ({ value: n, label: n }))} />
          <div className="flex items-center gap-2">
            <UnitToggle unit={unit} onChange={setUnit} />
            <RefreshButton onClick={() => { void overview.refetch(); void hourly.refetch(); }} busy={overview.isFetching || hourly.isFetching} />
          </div>
        </div>

        {!province ? (
          <LoadState error={overview.isError} onRetry={() => overview.refetch()} />
        ) : (
          <>
            <div className="grid gap-6 lg:grid-cols-3">
              <CurrentPanel province={province} unit={unit} className="lg:col-span-2" />
              <Panel title="Alertas" icon={<AlertTriangle className="h-5 w-5" />} flush>
                <AlertList alerts={province.alerts} empty="Sem alertas para os próximos 7 dias." showAdvice link={false} className="max-h-72" />
              </Panel>
            </div>

            <Tabs
              tabs={[
                {
                  id: 'horas',
                  label: 'Horas',
                  icon: <Clock className="h-4 w-4" />,
                  content: (
                    <div className="space-y-6">
                <Panel title="Histórico de 24 horas" icon={<History className="h-5 w-5" />} flush action={<span className="text-xs text-muted-foreground">Condições estimadas pelo modelo</span>}>
                  {h ? <HourStrip hourly={h} indexes={range(0, nowIndex + 1)} nowIndex={nowIndex} unit={unit} label="Histórico de 24 horas" anchor="end" /> : <p className="py-8 text-center text-sm text-muted-foreground">{hourlyMessage}</p>}
                </Panel>
                <Panel title="Próximas 24 horas" icon={<Clock className="h-5 w-5" />} flush action={<span className="text-xs text-muted-foreground">Previsão</span>}>
                  {h ? <HourStrip hourly={h} indexes={range(nowIndex, h.time.length)} nowIndex={nowIndex} unit={unit} label="Próximas 24 horas" anchor="start" /> : <p className="py-8 text-center text-sm text-muted-foreground">{hourlyMessage}</p>}
                </Panel>
                  </div>
                  ),
                },
                {
                  id: 'dias',
                  label: '7 dias',
                  icon: <CalendarDays className="h-4 w-4" />,
                  content: (
                    <WeekForecast province={province} unit={unit} />
                  ),
                },
                {
                  id: 'graficos',
                  label: 'Gráficos',
                  icon: <Thermometer className="h-4 w-4" />,
                  content: (
                    <div className="grid gap-6 lg:grid-cols-2">
                  {h && <HourlyTempChart hourly={h} unit={unit} nowIndex={nowIndex} />}
                  <DailyRainChart province={province} />
                  <DailyTempChart province={province} unit={unit} />
                  <RiverChart province={province} />
                </div>
                  ),
                },
              ]}
            />
          </>
        )}
        <SourceNote floodUnavailable={overview.data?.floodUnavailable} />
      </div>
  );
}
