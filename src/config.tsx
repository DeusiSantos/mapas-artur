import { createContext, useContext, useMemo, type ReactNode } from 'react';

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

export const DEFAULT_CONFIG: ClimaConfig = {
  basePath: '/clima',
  forecastUrl: 'https://api.open-meteo.com/v1/forecast',
  floodUrl: 'https://flood-api.open-meteo.com/v1/flood',
};

const ConfigContext = createContext<ClimaConfig>(DEFAULT_CONFIG);

export const useClimaConfig = () => useContext(ConfigContext);

/** Configura o módulo. Os valores não indicados são herdados do provider acima (ou os predefinidos). */
export function ClimaProvider({ children, basePath, forecastUrl, floodUrl, apiKey }: Partial<ClimaConfig> & { children: ReactNode }) {
  const parent = useClimaConfig();
  const value = useMemo<ClimaConfig>(
    () => ({
      basePath: (basePath ?? parent.basePath).replace(/\/+$/, ''),
      forecastUrl: forecastUrl ?? parent.forecastUrl,
      floodUrl: floodUrl ?? parent.floodUrl,
      apiKey: apiKey ?? parent.apiKey,
    }),
    [parent, basePath, forecastUrl, floodUrl, apiKey],
  );
  return <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>;
}

export function useClimaPaths() {
  const { basePath } = useClimaConfig();
  return {
    room: basePath || '/',
    alerts: `${basePath}/alertas`,
    province: (name?: string) => `${basePath}/provincia${name ? `?p=${encodeURIComponent(name)}` : ''}`,
  };
}
