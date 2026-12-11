import { type ButtonHTMLAttributes, type HTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TdHTMLAttributes, type ThHTMLAttributes } from 'react';
export declare function Button({ className, variant, size, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'default' | 'outline';
    size?: 'sm';
}): import("react").JSX.Element;
export declare function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>): import("react").JSX.Element;
export declare function Skeleton({ className }: {
    className?: string;
}): import("react").JSX.Element;
export declare function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>): import("react").JSX.Element;
export declare function Select({ className, options, ...props }: SelectHTMLAttributes<HTMLSelectElement> & {
    options: {
        value: string;
        label: string;
    }[];
}): import("react").JSX.Element;
export declare const Table: ({ className, ...p }: HTMLAttributes<HTMLTableElement>) => import("react").JSX.Element;
export declare const TableHeader: (p: HTMLAttributes<HTMLTableSectionElement>) => import("react").JSX.Element;
export declare const TableBody: (p: HTMLAttributes<HTMLTableSectionElement>) => import("react").JSX.Element;
export declare const TableRow: ({ className, ...p }: HTMLAttributes<HTMLTableRowElement>) => import("react").JSX.Element;
export declare const TableHead: ({ className, ...p }: ThHTMLAttributes<HTMLTableCellElement>) => import("react").JSX.Element;
export declare const TableCell: ({ className, ...p }: TdHTMLAttributes<HTMLTableCellElement>) => import("react").JSX.Element;
export declare function Tabs({ tabs }: {
    tabs: {
        id: string;
        label: string;
        icon: ReactNode;
        content: ReactNode;
    }[];
}): import("react").JSX.Element;
export declare function KPICard({ title, value, subtitle, icon, accent }: {
    title: string;
    value: ReactNode;
    subtitle?: string;
    icon: ReactNode;
    accent: string;
}): import("react").JSX.Element;
export declare function PageHeader({ title, subtitle, className }: {
    title: string;
    subtitle: string;
    className?: string;
}): import("react").JSX.Element;
