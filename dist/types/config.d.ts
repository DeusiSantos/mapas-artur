import { type ReactNode } from 'react';
export interface ClimaConfig {
    /** Caminho onde as rotas do clima foram montadas. */
    basePath: string;
    /** Endpoint de previsão (compatível com Open-Meteo). */
    forecastUrl: string;
    /** Endpoint de caudal de rios (compatível com a Open-Meteo Flood API). */
    floodUrl: string;
    /** Chave da API, para o plano pago do Open-Meteo. */
    apiKey?: string;
}
export declare const DEFAULT_CONFIG: ClimaConfig;
export declare const useClimaConfig: () => ClimaConfig;
/** Configura o módulo. Os valores não indicados são herdados do provider acima (ou os predefinidos). */
export declare function ClimaProvider({ children, basePath, forecastUrl, floodUrl, apiKey }: Partial<ClimaConfig> & {
    children: ReactNode;
}): import("react").JSX.Element;
export declare function useClimaPaths(): {
    room: string;
    alerts: string;
    province: (name?: string) => string;
};
