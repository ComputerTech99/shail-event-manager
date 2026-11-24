import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

/** Dashboard card: soft radius, hairline border, panel background. */
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cx('rounded-xl border border-line bg-panel', className)}>{children}</section>;
}

export function CardHeader({ title, hint, icon: Icon, action }: { title: string; hint?: string; icon?: LucideIcon; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 px-5 pt-5">
      <div className="flex items-start gap-3">
        {Icon && <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-blue/15 text-blue"><Icon size={16} strokeWidth={2} /></span>}
        <div>
          <h2 className="text-[16px] font-medium">{title}</h2>
          {hint && <p className="mt-0.5 text-[13px] text-muted">{hint}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function Progress({ value, max, tone = 'ink' }: { value: number; max: number; tone?: 'ink' | 'blue' }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-track">
      <div className={cx('h-full rounded-full transition-[width] duration-700', tone === 'blue' ? 'bg-blue' : 'bg-ink')} style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }} />
    </div>
  );
}

/** A page title row used by every dashboard page. */
export function PageHead({ title, hint, actions }: { title: string; hint?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[clamp(1.6rem,2.4vw,2rem)] font-medium tracking-[-0.02em]">{title}</h1>
        {hint && <p className="mt-1 max-w-[70ch] text-[15px] text-muted">{hint}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
