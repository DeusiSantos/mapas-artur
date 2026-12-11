import { CloudSun, type LucideIcon } from 'lucide-react';

export interface ClimaMenuItem {
  label: string;
  href: string;
  icon: LucideIcon;
  children: { label: string; href: string }[];
}

/** Entrada de menu pronta a juntar ao menu lateral do projecto de destino. */
export function climaMenu(basePath = '/clima'): ClimaMenuItem {
  const base = basePath.replace(/\/+$/, '');
  return {
    label: 'Clima',
    href: base || '/',
    icon: CloudSun,
    children: [
      { label: 'Meteorologia Climática', href: base || '/' },
      { label: 'Tempo por Província', href: `${base}/provincia` },
      { label: 'Alertas Climáticos', href: `${base}/alertas` },
    ],
  };
}
