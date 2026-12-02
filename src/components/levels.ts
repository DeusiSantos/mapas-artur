import { AlertOctagon, AlertTriangle, CheckCircle2, CloudRain, Droplets, Info, Sun, Thermometer, Wind } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt } from 'date-fns/locale';
import type { WeatherAlertKind, WeatherAlertSeverity } from '../lib/weatherAlerts';

/** Níveis com as cores de estado do sistema; acompanham sempre ícone e texto. */
export const LEVELS = {
  critical: { label: 'Crítico', icon: AlertOctagon, color: 'hsl(var(--ma-destructive))', iconClass: 'text-destructive', badge: 'border-destructive/50 bg-destructive/10 text-destructive', row: 'border-l-destructive bg-destructive/10' },
  warning: { label: 'Aviso', icon: AlertTriangle, color: 'hsl(var(--ma-warning))', iconClass: 'text-warning', badge: 'border-warning/50 bg-warning/10 text-foreground', row: 'border-l-warning bg-warning/10' },
  minor: { label: 'Leve', icon: Info, color: 'hsl(var(--ma-info))', iconClass: 'text-info', badge: 'border-info/50 bg-info/10 text-info', row: 'border-l-info bg-info/10' },
  none: { label: 'Normal', icon: CheckCircle2, color: 'hsl(var(--ma-success))', iconClass: 'text-success', badge: 'border-success/50 bg-success/10 text-success', row: 'border-l-success bg-success/10' },
} as const;

export const LEVEL_RANK: Record<WeatherAlertSeverity | 'none', number> = { critical: 0, warning: 1, minor: 2, none: 3 };

export const KINDS: Record<WeatherAlertKind, { label: string; icon: typeof Info; advice: string }> = {
  heavy_rain: { label: 'Chuva', icon: CloudRain, advice: 'Verificar drenagem e adiar aplicações e colheitas expostas.' },
  flood_risk: { label: 'Cheias', icon: Droplets, advice: 'Vigiar zonas ribeirinhas; preparar retirada de animais e insumos.' },
  dry_spell: { label: 'Seca', icon: Sun, advice: 'Priorizar rega e cobertura do solo; avaliar o calendário de sementeira.' },
  heat: { label: 'Calor', icon: Thermometer, advice: 'Reforçar água para pessoas e animais; evitar trabalho nas horas de pico.' },
  wind: { label: 'Vento', icon: Wind, advice: 'Fixar coberturas e estufas; suspender pulverizações.' },
};

export const formatDay = (iso: string, pattern = "EEEE, d 'de' MMMM") => format(parseISO(iso), pattern, { locale: pt });

export const normalizeName = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase();
