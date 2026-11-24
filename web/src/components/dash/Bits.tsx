import type { Outcome } from '@/data/normalize';
import { cx } from '@/lib/cx';

const TINTS = ['bg-blue/20 text-blue', 'bg-ink/10 text-ink', 'bg-track text-muted'];

/** Initials in a circle; the tint is stable per name. */
export function Avatar({ name, size = 36, className }: { name: string; size?: number; className?: string }) {
  const initials = name.split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
  const tint = TINTS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length];
  return (
    <span className={cx('grid shrink-0 place-items-center rounded-full font-medium', tint, className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }} aria-hidden>{initials}</span>
  );
}

const OUTCOME: Record<Outcome, { label: string; cls: string }> = {
  live: { label: 'On the line', cls: 'bg-blue/15 text-blue' },
  connected: { label: 'Answered', cls: 'bg-ink text-paper' },
  no_answer: { label: 'No answer', cls: 'bg-track text-muted' },
  busy: { label: 'Busy', cls: 'bg-track text-muted' },
  failed: { label: 'Failed', cls: 'bg-track text-muted' },
};

export function OutcomeBadge({ outcome }: { outcome: Outcome }) {
  const o = OUTCOME[outcome];
  return (
    <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px]', o.cls)}>
      {outcome === 'live' && <span className="size-1.5 animate-pulse rounded-full bg-blue" />}{o.label}
    </span>
  );
}

export function Chip({ children, tone = 'plain' }: { children: React.ReactNode; tone?: 'plain' | 'blue' }) {
  return <span className={cx('inline-flex items-center rounded-full px-2 py-0.5 text-[12px]', tone === 'blue' ? 'bg-blue/15 text-blue' : 'bg-paper text-ink')}>{children}</span>;
}
