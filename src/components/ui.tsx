import { useEffect, type ReactNode, type ButtonHTMLAttributes } from 'react';
import { X } from 'lucide-react';
import type { FieldError } from 'react-hook-form';

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold text-ink-900 sm:text-2xl">{title}</h1>
        {subtitle && <p className="text-sm text-ink-500">{subtitle}</p>}
      </div>
      <div className="no-print flex flex-wrap gap-2">{actions}</div>
    </div>
  );
}

type Tone = 'brand' | 'green' | 'red' | 'amber' | 'blue' | 'slate';
const tones: Record<Tone, string> = {
  brand: 'bg-brand-50 text-brand-700', green: 'bg-emerald-50 text-emerald-700', red: 'bg-red-50 text-red-700',
  amber: 'bg-amber-50 text-amber-700', blue: 'bg-sky-50 text-sky-700', slate: 'bg-ink-100 text-ink-600',
};
export const Badge = ({ tone = 'slate', children }: { tone?: Tone; children: ReactNode }) => (
  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>
);

export function Stat({ label, value, icon, tone = 'brand', hint }: { label: string; value: ReactNode; icon?: ReactNode; tone?: Tone; hint?: ReactNode }) {
  return (
    <div className="card flex items-start gap-3">
      {icon && <div className={`rounded-xl p-2.5 ${tones[tone]}`}>{icon}</div>}
      <div className="min-w-0">
        <div className="text-xs font-semibold uppercase tracking-wide text-ink-500">{label}</div>
        <div className="truncate text-xl font-bold text-ink-900">{value}</div>
        {hint && <div className="text-xs text-ink-500">{hint}</div>}
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/50 p-0 sm:items-center sm:p-4" onMouseDown={onClose}>
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:max-w-lg sm:rounded-3xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink-900">{title}</h2>
          <button className="btn-ghost !p-1.5" onClick={onClose} aria-label="close"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, error, children, hint }: { label: string; error?: FieldError | { message?: string }; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-ink-400">{hint}</span>}
      {error?.message && <span className="mt-1 block text-xs font-medium text-red-600">{error.message}</span>}
    </label>
  );
}

export const Empty = ({ icon, text, action }: { icon?: ReactNode; text: string; action?: ReactNode }) => (
  <div className="card flex flex-col items-center gap-3 py-10 text-center text-ink-500">
    {icon && <div className="text-ink-300">{icon}</div>}
    <p className="text-sm">{text}</p>
    {action}
  </div>
);

const variants = { primary: 'btn-primary', soft: 'btn-soft', ghost: 'btn-ghost', danger: 'btn-danger' } as const;
export const Button = ({ variant = 'primary', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants }) => (
  <button {...p} className={`${variants[variant]} ${className}`} />
);

export function Progress({ value, max, color = '#f97316', warn }: { value: number; max: number; color?: string; warn?: boolean }) {
  const pct = Math.max(0, Math.min(100, (value / (max || 1)) * 100));
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-ink-100">
      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: warn ? '#ef4444' : color }} />
    </div>
  );
}

export const Table = ({ head, children }: { head: ReactNode[]; children: ReactNode }) => (
  <div className="card overflow-x-auto !p-0">
    <table className="w-full min-w-[520px]">
      <thead className="border-b border-ink-100 bg-ink-50/60"><tr>{head.map((h, i) => <th key={i} className="th">{h}</th>)}</tr></thead>
      <tbody className="divide-y divide-ink-100">{children}</tbody>
    </table>
  </div>
);
