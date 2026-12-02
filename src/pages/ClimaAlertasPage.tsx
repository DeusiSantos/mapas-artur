import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, BarChart3, ListChecks } from 'lucide-react';
import { cn } from '../lib/cn';
import { useClimateOverview } from '../hooks/useClimate';
import { WEATHER_THRESHOLDS as T, type WeatherAlertKind, type WeatherAlertSeverity } from '../lib/weatherAlerts';
import { LevelBadge, LoadState, Panel, RefreshButton, SourceNote } from '../components/ClimateUi';
import { KINDS, LEVELS, formatDay } from '../components/levels';
import { useClimaPaths } from '../config';
import { PageHeader, Select, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui';

const KIND_KEYS = Object.keys(KINDS) as WeatherAlertKind[];
const LEVEL_KEYS: WeatherAlertSeverity[] = ['critical', 'warning', 'minor'];
const MUTED = 'hsl(var(--ma-muted-foreground))';

const CRITERIA = [
  ['Chuva em 24 h', `≥ ${T.rainMinor} mm`, `≥ ${T.rainWarning} mm`, `≥ ${T.rainCritical} mm`],
  ['Cheias (subida do caudal)', `≥ ${T.floodMinorRatio}×`, `≥ ${T.floodWarningRatio}×`, `≥ ${T.floodCriticalRatio}×`],
  ['Seca (14 dias / próximos 7)', `< ${T.dryPastMinor} / ${T.dryNextMinor} mm`, `< ${T.dryPastWarning} / ${T.dryNextWarning} mm`, `< ${T.dryPastCritical} / ${T.dryNextCritical} mm`],
  ['Calor (máxima)', `≥ ${T.heatMinor} °C`, `≥ ${T.heatWarning} °C`, `≥ ${T.heatCritical} °C`],
  ['Vento (rajadas)', `≥ ${T.windMinor} km/h`, `≥ ${T.windWarning} km/h`, `≥ ${T.windCritical} km/h`],
];

export default function ClimaAlertasPage() {
  const { data, isError, isFetching, refetch } = useClimateOverview();
  const paths = useClimaPaths();
  const [kind, setKind] = useState<WeatherAlertKind | 'all'>('all');
  const [level, setLevel] = useState<WeatherAlertSeverity | 'all'>('all');

  const alerts = (data?.alerts ?? []).filter((a) => (kind === 'all' || a.kind === kind) && (level === 'all' || a.severity === level));
  const chart = KIND_KEYS.map((k) => ({
    name: KINDS[k].label,
    ...Object.fromEntries(LEVEL_KEYS.map((l) => [l, data?.alerts.filter((a) => a.kind === k && a.severity === l).length ?? 0])),
  }));

  return (
      <div className="space-y-6">
        <PageHeader title="Alertas Climáticos" subtitle="Chuva, cheias, seca, calor e vento, do nível leve ao crítico" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <Select value={kind} onChange={(e) => setKind(e.target.value as WeatherAlertKind | 'all')} aria-label="Tipo de alerta" className="w-full sm:w-48" options={[{ value: 'all', label: 'Todos os tipos' }, ...KIND_KEYS.map((k) => ({ value: k, label: KINDS[k].label }))]} />
            <Select value={level} onChange={(e) => setLevel(e.target.value as WeatherAlertSeverity | 'all')} aria-label="Nível" className="w-full sm:w-48" options={[{ value: 'all', label: 'Todos os níveis' }, ...LEVEL_KEYS.map((l) => ({ value: l, label: LEVELS[l].label }))]} />
          </div>
          <RefreshButton onClick={() => refetch()} busy={isFetching} />
        </div>

        {!data ? (
          <LoadState error={isError} onRetry={() => refetch()} />
        ) : (
          <>
            <Panel title={`${alerts.length} ${alerts.length === 1 ? 'alerta' : 'alertas'}`} icon={<AlertTriangle className="h-5 w-5" />} flush>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nível</TableHead>
                    <TableHead>Alerta</TableHead>
                    <TableHead>Província</TableHead>
                    <TableHead>Data prevista</TableHead>
                    <TableHead>Recomendação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {alerts.length === 0 && (
                    <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">Nenhum alerta com estes filtros nos próximos 7 dias.</TableCell></TableRow>
                  )}
                  {alerts.map((a) => {
                    const Icon = KINDS[a.kind].icon;
                    return (
                      <TableRow key={a.id}>
                        <TableCell><LevelBadge level={a.severity} /></TableCell>
                        <TableCell className="min-w-[14rem]">
                          <p className="flex items-center gap-2 font-medium"><Icon className={cn('h-4 w-4 shrink-0', LEVELS[a.severity].iconClass)} />{a.title}</p>
                          <p className="text-xs text-muted-foreground">{a.detail}</p>
                        </TableCell>
                        <TableCell className="whitespace-nowrap"><Link to={paths.province(a.province)} className="text-primary hover:underline">{a.province}</Link></TableCell>
                        <TableCell className="whitespace-nowrap text-sm">{a.date ? formatDay(a.date, 'dd/MM/yyyy') : 'Em curso'}</TableCell>
                        <TableCell className="min-w-[16rem] text-sm text-muted-foreground">{KINDS[a.kind].advice}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Panel>

            <div className="grid gap-6 lg:grid-cols-2">
              <Panel title="Alertas por tipo e nível" icon={<BarChart3 className="h-5 w-5" />}>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chart} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                      <CartesianGrid stroke="hsl(var(--ma-border))" vertical={false} />
                      <XAxis dataKey="name" tick={{ fill: MUTED, fontSize: 12 }} tickLine={false} axisLine={false} />
                      <YAxis allowDecimals={false} tick={{ fill: MUTED, fontSize: 11 }} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12, background: 'hsl(var(--ma-popover))', border: '1px solid hsl(var(--ma-border))' }} />
                      <Legend wrapperStyle={{ fontSize: 12 }} formatter={(v) => <span style={{ color: MUTED }}>{v}</span>} />
                      {LEVEL_KEYS.map((l) => <Bar key={l} dataKey={l} name={LEVELS[l].label} stackId="n" fill={LEVELS[l].color} stroke="hsl(var(--ma-card))" strokeWidth={2} maxBarSize={40} isAnimationActive={false} />)}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Panel>

              <Panel title="Critérios (a validar com o INAMET)" icon={<ListChecks className="h-5 w-5" />} flush>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Fenómeno</TableHead>
                      <TableHead>{LEVELS.minor.label}</TableHead>
                      <TableHead>{LEVELS.warning.label}</TableHead>
                      <TableHead>{LEVELS.critical.label}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {CRITERIA.map((row) => (
                      <TableRow key={row[0]}>{row.map((cell, i) => <TableCell key={i} className="text-sm">{cell}</TableCell>)}</TableRow>
                    ))}
                  </TableBody>
                </Table>
                <p className="border-t border-border p-4 text-xs text-muted-foreground">Cheias: só rios com caudal de pico ≥ {T.floodMinPeak} m³/s. Seca: apenas de Novembro a Abril, excluindo o Namibe.</p>
              </Panel>
            </div>

            <SourceNote floodUnavailable={data.floodUnavailable} />
          </>
        )}
      </div>
  );
}
