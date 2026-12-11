// Componentes base próprios, para o pacote não depender dos componentes do projecto de destino.
import { useState, type ButtonHTMLAttributes, type HTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TdHTMLAttributes, type ThHTMLAttributes } from 'react';
import { cn } from '../lib/cn';

export function Button({ className, variant = 'default', size, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'default' | 'outline'; size?: 'sm' }) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex items-center justify-center whitespace-nowrap rounded-md border text-sm font-medium transition-colors disabled:opacity-50',
        size === 'sm' ? 'h-9 px-3' : 'h-10 px-4',
        variant === 'outline' ? 'border-border bg-background text-foreground hover:bg-muted' : 'border-primary bg-primary text-primary-foreground hover:bg-primary/90',
        className,
      )}
      {...props}
    />
  );
}

export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn('inline-flex items-center rounded-full border border-border px-2.5 py-0.5 text-xs font-semibold', className)} {...props} />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-muted', className)} />;
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn('h-10 w-full rounded-md border border-input bg-background px-3 text-sm', className)} {...props} />;
}

export function Select({ className, options, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string }[] }) {
  return (
    <select className={cn('h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground', className)} {...props}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

export const Table = ({ className, ...p }: HTMLAttributes<HTMLTableElement>) => (
  <div className="w-full overflow-auto"><table className={cn('w-full text-sm', className)} {...p} /></div>
);
export const TableHeader = (p: HTMLAttributes<HTMLTableSectionElement>) => <thead {...p} />;
export const TableBody = (p: HTMLAttributes<HTMLTableSectionElement>) => <tbody {...p} />;
export const TableRow = ({ className, ...p }: HTMLAttributes<HTMLTableRowElement>) => <tr className={cn('border-b border-border last:border-b-0 hover:bg-muted/50', className)} {...p} />;
export const TableHead = ({ className, ...p }: ThHTMLAttributes<HTMLTableCellElement>) => <th className={cn('h-12 px-4 text-left align-middle font-medium text-muted-foreground', className)} {...p} />;
export const TableCell = ({ className, ...p }: TdHTMLAttributes<HTMLTableCellElement>) => <td className={cn('p-4 align-middle', className)} {...p} />;

export function Tabs({ tabs }: { tabs: { id: string; label: string; icon: ReactNode; content: ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0]?.id);
  const current = tabs.find((t) => t.id === active) ?? tabs[0];
  return (
    <div>
      <div role="tablist" className="inline-flex h-10 items-center rounded-md bg-muted p-1 text-muted-foreground">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={t.id === current.id} onClick={() => setActive(t.id)} className={cn('inline-flex items-center gap-2 whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium', t.id === current.id && 'bg-background text-foreground shadow-sm')}>
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="mt-2">{current.content}</div>
    </div>
  );
}

export function KPICard({ title, value, subtitle, icon, accent }: { title: string; value: ReactNode; subtitle?: string; icon: ReactNode; accent: string }) {
  return (
    <div className="ma-card relative overflow-hidden p-6">
      <span className={cn('absolute left-0 top-0 h-1 w-full', accent)} />
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="font-display text-3xl font-bold">{value}</p>
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        <div className="ma-icon h-10 w-10">{icon}</div>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, className }: { title: string; subtitle: string; className?: string }) {
  return (
    <header className={className}>
      <h1 className="font-display text-xl font-bold text-foreground">{title}</h1>
      <p className="text-sm text-muted-foreground">{subtitle}</p>
    </header>
  );
}
