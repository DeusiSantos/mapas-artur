import { Info } from 'lucide-react';
import type { WeatherAlertKind, WeatherAlertSeverity } from '../lib/weatherAlerts';
/** Níveis com as cores de estado do sistema; acompanham sempre ícone e texto. */
export declare const LEVELS: {
    readonly critical: {
        readonly label: "Crítico";
        readonly icon: import("react").ForwardRefExoticComponent<Omit<import("lucide-react").LucideProps, "ref"> & import("react").RefAttributes<SVGSVGElement>>;
        readonly color: "hsl(var(--ma-destructive))";
        readonly iconClass: "text-destructive";
        readonly badge: "border-destructive/50 bg-destructive/10 text-destructive";
        readonly row: "border-l-destructive bg-destructive/10";
    };
    readonly warning: {
        readonly label: "Aviso";
        readonly icon: import("react").ForwardRefExoticComponent<Omit<import("lucide-react").LucideProps, "ref"> & import("react").RefAttributes<SVGSVGElement>>;
        readonly color: "hsl(var(--ma-warning))";
        readonly iconClass: "text-warning";
        readonly badge: "border-warning/50 bg-warning/10 text-foreground";
        readonly row: "border-l-warning bg-warning/10";
    };
    readonly minor: {
        readonly label: "Leve";
        readonly icon: import("react").ForwardRefExoticComponent<Omit<import("lucide-react").LucideProps, "ref"> & import("react").RefAttributes<SVGSVGElement>>;
        readonly color: "hsl(var(--ma-info))";
        readonly iconClass: "text-info";
        readonly badge: "border-info/50 bg-info/10 text-info";
        readonly row: "border-l-info bg-info/10";
    };
    readonly none: {
        readonly label: "Normal";
        readonly icon: import("react").ForwardRefExoticComponent<Omit<import("lucide-react").LucideProps, "ref"> & import("react").RefAttributes<SVGSVGElement>>;
        readonly color: "hsl(var(--ma-success))";
        readonly iconClass: "text-success";
        readonly badge: "border-success/50 bg-success/10 text-success";
        readonly row: "border-l-success bg-success/10";
    };
};
export declare const LEVEL_RANK: Record<WeatherAlertSeverity | 'none', number>;
export declare const KINDS: Record<WeatherAlertKind, {
    label: string;
    icon: typeof Info;
    advice: string;
}>;
export declare const formatDay: (iso: string, pattern?: string) => string;
export declare const normalizeName: (s: string) => string;
