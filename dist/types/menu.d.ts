import { type LucideIcon } from 'lucide-react';
export interface ClimaMenuItem {
    label: string;
    href: string;
    icon: LucideIcon;
    children: {
        label: string;
        href: string;
    }[];
}
/** Entrada de menu pronta a juntar ao menu lateral do projecto de destino. */
export declare function climaMenu(basePath?: string): ClimaMenuItem;
