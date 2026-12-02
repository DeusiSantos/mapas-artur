import type { ComponentType, ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ClimaProvider, useClimaPaths, type ClimaConfig } from './config';
import SalaCriticaPage from './pages/SalaCriticaPage';
import ProvinciaClimaPage from './pages/ProvinciaClimaPage';
import ClimaAlertasPage from './pages/ClimaAlertasPage';
import { RainTodayCard } from './components/RainTodayCard';
import { MapaClimaView } from './components/MapaClima';

export type ClimaProps = Partial<ClimaConfig>;

/** Contentor onde o CSS da biblioteca se aplica. */
const Root = ({ children }: { children: ReactNode }) => <div className="ma-root">{children}</div>;

function standalone(View: ComponentType) {
  return function ClimaComponent(props: ClimaProps) {
    return (
      <ClimaProvider {...props}>
        <Root><View /></Root>
      </ClimaProvider>
    );
  };
}

function Pages() {
  const paths = useClimaPaths();
  return (
    <Routes>
      <Route index element={<SalaCriticaPage />} />
      <Route path="provincia" element={<ProvinciaClimaPage />} />
      <Route path="alertas" element={<ClimaAlertasPage />} />
      <Route path="*" element={<Navigate to={paths.room} replace />} />
    </Routes>
  );
}

/** Todas as rotas do clima. Montar em `${basePath}/*`. */
export const ClimaRoutes = standalone(Pages);
export const SalaCritica = standalone(SalaCriticaPage);
export const TempoPorProvincia = standalone(ProvinciaClimaPage);
export const AlertasClimaticos = standalone(ClimaAlertasPage);
/** Cartão resumido para o dashboard. */
export const ChuvaHoje = standalone(RainTodayCard);
export const MapaClima = standalone(MapaClimaView);

export { ClimaProvider, DEFAULT_CONFIG, type ClimaConfig } from './config';
export { climaMenu, type ClimaMenuItem } from './menu';
export { useClimateOverview, useProvinceHourly, type ClimateOverview, type ProvinceClimate } from './hooks/useClimate';
export { PROVINCE_COORDS, WEATHER_THRESHOLDS, type WeatherAlert, type WeatherAlertKind, type WeatherAlertSeverity } from './lib/weatherAlerts';
