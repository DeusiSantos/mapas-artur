import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudRainWind, CloudSun, Moon, Sun, type LucideIcon } from 'lucide-react';
import { cn } from '../lib/cn';
import { describeWeather, type SkyKind } from '../lib/weatherCodes';

const DAY: Record<SkyKind, [LucideIcon, string]> = {
  clear: [Sun, 'text-accent'],
  partly: [CloudSun, 'text-accent'],
  cloudy: [Cloud, 'text-muted-foreground'],
  fog: [CloudFog, 'text-muted-foreground'],
  drizzle: [CloudDrizzle, 'text-info'],
  rain: [CloudRain, 'text-info'],
  heavy_rain: [CloudRainWind, 'text-info'],
  storm: [CloudLightning, 'text-primary'],
};

const NIGHT: Partial<Record<SkyKind, [LucideIcon, string]>> = {
  clear: [Moon, 'text-muted-foreground'],
  partly: [CloudMoon, 'text-muted-foreground'],
};

/** Ícone do estado do tempo, na mesma família (lucide) usada no resto do sistema. */
export function WeatherIcon({ code, isDay = true, className }: { code: number | null | undefined; isDay?: boolean; className?: string }) {
  const { kind, label } = describeWeather(code);
  const [Icon, tone] = (!isDay && NIGHT[kind]) || DAY[kind];
  return <Icon role="img" aria-label={label} className={cn('h-6 w-6 shrink-0', tone, className)} />;
}
