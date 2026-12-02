import { Link } from 'react-router-dom';
import { CloudRain } from 'lucide-react';
import { cn } from '../lib/cn';
import { useClimaPaths } from '../config';
import { Skeleton } from './ui';
import { useClimateOverview } from '../hooks/useClimate';
import { rainToday, type RainRow } from '../lib/rainToday';
import { formatNumber } from '../lib/weatherCodes';
import { Panel } from './ClimateUi';
import { WeatherIcon } from './WeatherIcon';

function Rows({ title, rows, raining }: { title: string; rows: RainRow[]; raining?: boolean }) {
  const paths = useClimaPaths();
  return (
    <div className={cn(raining && 'rain-bg bg-info/5')}>
      <p className={cn('px-4 py-1.5 text-xs font-semibold uppercase tracking-wider', raining ? 'bg-info/10 text-info' : 'bg-muted/50 text-muted-foreground')}>{title}</p>
      <ul className="divide-y divide-border">
        {rows.map((r) => (
          <li key={r.name}>
            <Link to={paths.province(r.name)} className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-muted/50">
              <WeatherIcon code={r.code} className="h-4 w-4" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{r.name}</span>
              <span className="text-xs text-muted-foreground">{raining ? `${formatNumber(r.now, 1)} mm agora` : `${formatNumber(r.total, 1)} mm`}</span>
              <span className="w-11 text-right font-display text-sm font-bold text-foreground">{r.probability == null ? '—' : `${r.probability}%`}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Resumo do dashboard: onde chove agora; se não chove em lado nenhum, onde é mais provável chover hoje. */
export function RainTodayCard() {
  const { data, isLoading, isError } = useClimateOverview();
  const paths = useClimaPaths();
  const rain = data ? rainToday(data.provinces) : null;

  return (
    <Panel title="Chuva Hoje" icon={<CloudRain className="h-5 w-5" />} flush action={<Link to={paths.room} className="text-sm text-primary hover:underline">Ver clima</Link>}>
      {isLoading ? (
        <div className="space-y-2 p-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-8 w-full" />)}
        </div>
      ) : !rain ? (
        <p className="p-6 text-center text-sm text-muted-foreground">{isError ? 'Não foi possível obter a previsão.' : 'Sem dados.'}</p>
      ) : (
        <div className="max-h-[28rem] overflow-y-auto">
          {rain.raining.length > 0 && <Rows title="A chover agora" rows={rain.raining} raining />}
          {/* A probabilidade só interessa quando não está a chover em lado nenhum. */}
          {rain.raining.length === 0 && rain.likely.length > 0 && <Rows title="Maior probabilidade hoje" rows={rain.likely} />}
          {rain.raining.length === 0 && rain.likely.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">Sem chuva prevista para hoje.</p>}
        </div>
      )}
      {data && (
        <p className="border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
          Estimativa às {new Date(data.fetchedAt).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Luanda' })} ·{' '}
          <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" className="underline">Open-Meteo.com</a> (CC BY 4.0)
        </p>
      )}
    </Panel>
  );
}
