import { useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AlertOctagon, AlertTriangle, CheckCircle2, Info, Map, Maximize2, Search, ShieldCheck, Thermometer } from 'lucide-react';
import { PAST_DAYS, useClimateOverview } from '../hooks/useClimate';
import { describeWeather, formatNumber, formatTemp } from '../lib/weatherCodes';
import { AlertList, LevelBadge, LoadState, Panel, RefreshButton, SourceNote, UnitToggle } from '../components/ClimateUi';
import { LEVEL_RANK, normalizeName } from '../components/levels';
import { useClimaPaths } from '../config';
import { Badge, Button, Input, KPICard, PageHeader, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui';
import { useTempUnit } from '../components/useTempUnit';
import { WeatherIcon } from '../components/WeatherIcon';
import { NationalMap } from '../components/NationalMap';
import { NationalRainChart } from '../components/ClimateCharts';

export default function SalaCriticaPage() {
  const { data, isError, isFetching, refetch } = useClimateOverview();
  const [unit, setUnit] = useTempUnit();
  const [search, setSearch] = useState('');
  const room = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const paths = useClimaPaths();
  const open = (name: string) => navigate(paths.province(name));

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void room.current?.requestFullscreen?.();
  };

  const count = (level: 'critical' | 'warning' | 'minor') => data?.alerts.filter((a) => a.severity === level).length ?? 0;
  const critical = data?.alerts.filter((a) => a.severity === 'critical') ?? [];
  const provinces = (data?.provinces ?? [])
    .filter((p) => normalizeName(p.name).includes(normalizeName(search)))
    .sort((a, b) => LEVEL_RANK[a.level ?? 'none'] - LEVEL_RANK[b.level ?? 'none'] || a.name.localeCompare(b.name, 'pt'));

  return (
      <div ref={room} className="space-y-6 overflow-auto bg-background [&:fullscreen]:p-6">
        {/* O título da página já está no cabeçalho do sistema (UI-15/16); só aparece em ecrã inteiro, onde esse cabeçalho não se vê. */}
        <PageHeader className="hidden [:fullscreen>&]:block" title="Meteorologia Climática" subtitle="Tempo actual e alertas das províncias de Angola" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {data && (
              <Badge className="gap-1.5 border-success/50 bg-success/10 text-success">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Actualizado às {new Date(data.fetchedAt).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Luanda' })} (Luanda)
              </Badge>
            )}
            {isError && data && (
              <Badge className="gap-1.5 border-warning/50 bg-warning/10 text-foreground">
                <AlertTriangle className="h-3.5 w-3.5 text-warning" />
                A última actualização falhou
              </Badge>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <UnitToggle unit={unit} onChange={setUnit} />
            <RefreshButton onClick={() => refetch()} busy={isFetching} />
            <Button variant="outline" size="sm" onClick={toggleFullscreen}>
              <Maximize2 className="mr-2 h-4 w-4" />
              Ecrã inteiro
            </Button>
          </div>
        </div>

        {!data ? (
          <LoadState error={isError} onRetry={() => refetch()} />
        ) : (
          <>
            {critical.length > 0 && (
              <div role="alert" className="flex gap-3 rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-destructive">
                <AlertOctagon className="h-5 w-5 shrink-0" />
                <div>
                  <p className="font-semibold">{critical.length} {critical.length === 1 ? 'alerta crítico' : 'alertas críticos'}</p>
                  <p className="flex flex-wrap gap-x-4 text-sm">
                    {critical.map((a) => (
                      <Link key={a.id} to={paths.province(a.province)} className="underline-offset-2 hover:underline">
                        <strong>{a.province}</strong>: {a.title}
                      </Link>
                    ))}
                  </p>
                </div>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <KPICard title="Alertas críticos" value={count('critical')} subtitle="Próximos 7 dias" icon={<AlertOctagon className="h-5 w-5" />} accent="bg-destructive" />
              <KPICard title="Avisos" value={count('warning')} subtitle="Próximos 7 dias" icon={<AlertTriangle className="h-5 w-5" />} accent="bg-warning" />
              <KPICard title="Alertas leves" value={count('minor')} subtitle="Em observação" icon={<Info className="h-5 w-5" />} accent="bg-info" />
              <KPICard title="Províncias sem alertas" value={data.provinces.filter((p) => !p.level).length} subtitle={`de ${data.provinces.length} províncias`} icon={<ShieldCheck className="h-5 w-5" />} accent="bg-success" />
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <Panel title="Mapa do clima por província" icon={<Map className="h-5 w-5" />} className="lg:col-span-2">
                <NationalMap provinces={data.provinces} unit={unit} onSelect={open} />
              </Panel>
              <Panel title="Alertas activos" icon={<AlertTriangle className="h-5 w-5" />} flush action={<Link to={paths.alerts} className="text-sm text-primary hover:underline">Ver todos</Link>}>
                <AlertList alerts={data.alerts} empty="Nenhum alerta para os próximos 7 dias." className="max-h-[43rem]" />
              </Panel>
            </div>

            <Panel
              title="Tempo actual por província"
              icon={<Thermometer className="h-5 w-5" />}
              flush
              action={
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Procurar província" aria-label="Procurar província" className="h-9 pl-9" />
                </div>
              }
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Província</TableHead>
                    <TableHead>Tempo</TableHead>
                    <TableHead className="text-right">Temp.</TableHead>
                    <TableHead className="text-right">Humidade</TableHead>
                    <TableHead className="text-right">Chuva hoje</TableHead>
                    <TableHead className="text-right">Rajadas</TableHead>
                    <TableHead>Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {provinces.length === 0 && (
                    <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">Nenhuma província corresponde à pesquisa.</TableCell></TableRow>
                  )}
                  {provinces.map((p) => (
                    <TableRow key={p.name} className="cursor-pointer" onClick={() => open(p.name)}>
                      <TableCell className="whitespace-nowrap font-medium">
                        <Link to={paths.province(p.name)} className="hover:underline" onClick={(e) => e.stopPropagation()}>{p.name}</Link>
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center gap-2 whitespace-nowrap text-sm">
                          <WeatherIcon code={p.current?.weather_code} isDay={p.current?.is_day !== 0} className="h-5 w-5" />
                          {describeWeather(p.current?.weather_code).label}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-semibold">{formatTemp(p.current?.temperature_2m, unit)}</TableCell>
                      <TableCell className="text-right">{formatNumber(p.current?.relative_humidity_2m)} %</TableCell>
                      <TableCell className="whitespace-nowrap text-right">{formatNumber(p.daily?.precipitation_sum?.[PAST_DAYS], 1)} mm</TableCell>
                      <TableCell className="whitespace-nowrap text-right">{formatNumber(p.current?.wind_gusts_10m)} km/h</TableCell>
                      <TableCell><LevelBadge level={p.level} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Panel>

            <NationalRainChart provinces={data.provinces} onSelect={open} />
            <SourceNote floodUnavailable={data.floodUnavailable} />
          </>
        )}
      </div>
  );
}
