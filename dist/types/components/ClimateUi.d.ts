import type { ReactNode } from 'react';
import type { WeatherAlert, WeatherAlertSeverity } from '../lib/weatherAlerts';
import type { TempUnit } from '../lib/weatherCodes';
/** Painel no mesmo formato do "Alertas Activos" do dashboard. */
export declare function Panel({ title, icon, action, children, className, flush }: {
    title: string;
    icon?: ReactNode;
    action?: ReactNode;
    children: ReactNode;
    className?: string;
    flush?: boolean;
}): import("react").JSX.Element;
export declare function LevelBadge({ level }: {
    level: WeatherAlertSeverity | null;
}): import("react").JSX.Element;
export declare function AlertList({ alerts, empty, showAdvice, link, className }: {
    alerts: WeatherAlert[];
    empty: string;
    showAdvice?: boolean;
    link?: boolean;
    className?: string;
}): import("react").JSX.Element;
export declare function UnitToggle({ unit, onChange }: {
    unit: TempUnit;
    onChange: (u: TempUnit) => void;
}): import("react").JSX.Element;
export declare function RefreshButton({ onClick, busy }: {
    onClick: () => void;
    busy: boolean;
}): import("react").JSX.Element;
export declare function LoadState({ error, onRetry }: {
    error: boolean;
    onRetry: () => void;
}): import("react").JSX.Element;
export declare function SourceNote({ floodUnavailable }: {
    floodUnavailable?: boolean;
}): import("react").JSX.Element;
