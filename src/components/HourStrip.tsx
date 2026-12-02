import { useEffect, useRef } from 'react';
import { ArrowDownUp, CloudRain } from 'lucide-react';
import { cn } from '../lib/cn';
import { formatNumber, formatTemp, type TempUnit } from '../lib/weatherCodes';
import type { HourlyWeather } from '../hooks/useClimate';
import { WeatherIcon } from './WeatherIcon';

/** Faixa hora a hora: hora, ícone, temperatura, chuva e pressão. */
export function HourStrip({
  hourly,
  indexes,
  nowIndex,
  unit,
  label,
  anchor,
}: {
  hourly: HourlyWeather;
  indexes: number[];
  nowIndex: number;
  unit: TempUnit;
  label: string;
  /** 'end' mostra primeiro as horas mais recentes (histórico) */
  anchor: 'start' | 'end';
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollLeft = anchor === 'end' ? el.scrollWidth : 0;
  }, [hourly, anchor]);

  return (
    <div ref={ref} className="flex overflow-x-auto" tabIndex={0} aria-label={label}>
      {indexes.map((i) => {
        const now = i === nowIndex;
        return (
          <div key={hourly.time[i]} className={cn('flex min-w-[5.5rem] flex-1 flex-col items-center gap-1.5 border-r border-border px-2 py-3 last:border-r-0', now && 'bg-primary/5')}>
            <span className={cn('text-xs text-muted-foreground', now && 'font-semibold text-primary')}>{now ? 'Agora' : `${hourly.time[i].slice(11, 13)}h`}</span>
            <WeatherIcon code={hourly.weather_code[i]} isDay={hourly.is_day[i] !== 0} />
            <span className="font-display text-xl font-bold text-foreground">{formatTemp(hourly.temperature_2m[i], unit)}</span>
            <span className="flex items-center gap-1 whitespace-nowrap text-[11px] text-muted-foreground"><CloudRain className="h-3 w-3" />{formatNumber(hourly.precipitation[i], 1)} mm</span>
            <span className="flex items-center gap-1 whitespace-nowrap text-[11px] text-muted-foreground"><ArrowDownUp className="h-3 w-3" />{formatNumber(hourly.pressure_msl[i])} hPa</span>
          </div>
        );
      })}
    </div>
  );
}
