import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, RefreshCw } from 'lucide-react';
import { cn } from '../lib/cn';
import { useClimaPaths } from '../config';
import { Badge, Button, Skeleton } from './ui';
import type { WeatherAlert, WeatherAlertSeverity } from '../lib/weatherAlerts';
import type { TempUnit } from '../lib/weatherCodes';
import { KINDS, LEVELS, formatDay } from './levels';

/** Painel no mesmo formato do "Alertas Activos" do dashboard. */
export function Panel({ title, icon, action, children, className, flush }: { title: string; icon?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={cn('ma-card min-w-0 overflow-hidden', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2 text-primary">
          {icon}
          <h3 className="font-display font-semibold text-foreground">{title}</h3>
        </div>
        {action}
      </div>
      <div className={flush ? '' : 'p-4'}>{children}</div>
    </section>
  );
}

export function LevelBadge({ level }: { level: WeatherAlertSeverity | null }) {
  const l = LEVELS[level ?? 'none'];
  const Icon = l.icon;
  return (
    <Badge className={cn('gap-1 whitespace-nowrap', l.badge)}>
      <Icon className="h-3 w-3" />
      {l.label}
    </Badge>
  );
}

export function AlertList({ alerts, empty, showAdvice, link = true, className }: { alerts: WeatherAlert[]; empty: string; showAdvice?: boolean; link?: boolean; className?: string }) {
  const paths = useClimaPaths();
  if (alerts.length === 0) return <p className="p-6 text-center text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className={cn('divide-y divide-border overflow-y-auto', className)}>
      {alerts.map((alert) => {
        const level = LEVELS[alert.severity];
        const Icon = KINDS[alert.kind].icon;
        const body = (
          <div className={cn('flex items-start gap-3 border-l-4 p-4', level.row, link && 'transition-colors hover:bg-muted/50')}>
            <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', level.iconClass)} />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium text-foreground">{alert.title}</p>
                <LevelBadge level={alert.severity} />
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">{alert.province} · {alert.detail}</p>
              {alert.date && <p className="mt-1 text-xs text-muted-foreground first-letter:uppercase">{formatDay(alert.date)}</p>}
              {showAdvice && <p className="mt-1 text-xs text-foreground">Recomendação: {KINDS[alert.kind].advice}</p>}
            </div>
          </div>
        );
        return <li key={alert.id}>{link ? <Link to={paths.province(alert.province)} className="block">{body}</Link> : body}</li>;
      })}
    </ul>
  );
}

export function UnitToggle({ unit, onChange }: { unit: TempUnit; onChange: (u: TempUnit) => void }) {
  return (
    <div className="flex gap-1" role="group" aria-label="Unidade de temperatura">
      {(['C', 'F'] as const).map((u) => (
        <Button key={u} type="button" size="sm" variant={unit === u ? 'default' : 'outline'} aria-pressed={unit === u} onClick={() => onChange(u)}>
          °{u}
        </Button>
      ))}
    </div>
  );
}

export function RefreshButton({ onClick, busy }: { onClick: () => void; busy: boolean }) {
  return (
    <Button type="button" variant="outline" size="sm" onClick={onClick} disabled={busy}>
      <RefreshCw className={cn('mr-2 h-4 w-4', busy && 'animate-spin')} />
      Actualizar
    </Button>
  );
}

export function LoadState({ error, onRetry }: { error: boolean; onRetry: () => void }) {
  if (error) {
    return (
      <div className="ma-card flex flex-col items-center gap-3 p-10 text-center">
        <p className="text-sm text-muted-foreground">Não foi possível obter os dados do clima. Verifique a ligação à Internet.</p>
        <Button variant="outline" size="sm" onClick={onRetry}>Tentar de novo</Button>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />A carregar o clima das províncias…</p>
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-72 w-full" />
    </div>
  );
}

export function SourceNote({ floodUnavailable }: { floodUnavailable?: boolean }) {
  return (
    <p className="text-xs text-muted-foreground">
      Previsão modelada para a capital de cada província, não são medições de estação. Limiares indicativos, a validar com o INAMET; não substitui avisos oficiais.
      {floodUnavailable && ' Previsão de caudais indisponível.'} Dados:{' '}
      <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" className="underline">Open-Meteo.com</a> (CC BY 4.0).
    </p>
  );
}
