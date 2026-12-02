import { useNavigate } from 'react-router-dom';
import { useClimaPaths } from '../config';
import { useClimateOverview } from '../hooks/useClimate';
import { LoadState } from './ClimateUi';
import { NationalMap } from './NationalMap';
import { useTempUnit } from './useTempUnit';

/** Só o mapa das províncias, para colocar em qualquer página. */
export function MapaClimaView() {
  const { data, isError, refetch } = useClimateOverview();
  const [unit] = useTempUnit();
  const navigate = useNavigate();
  const paths = useClimaPaths();
  if (!data) return <LoadState error={isError} onRetry={() => refetch()} />;
  return <NationalMap provinces={data.provinces} unit={unit} onSelect={(name) => navigate(paths.province(name))} />;
}
