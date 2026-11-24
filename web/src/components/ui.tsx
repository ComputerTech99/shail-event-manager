'use client';
import { animate, useReducedMotion } from 'motion/react';
import Link from 'next/link';
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';

import { cx } from '@/lib/cx';
export { cx };

/** Small mono section label, as on the deck ("02 / The problem"). */
export function Label({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('mono text-[11px] tracking-wide text-muted', className)}>{children}</div>;
}

type PillTone = 'ink' | 'outline' | 'blue' | 'ghost';
const pillTone: Record<PillTone, string> = {
  ink: 'bg-ink text-paper border border-ink',
  outline: 'border border-ink text-ink',
  blue: 'bg-blue text-[#111] border border-blue',
  ghost: 'border border-line text-muted',
};
export function Pill({ tone = 'outline', mono, className, children }: { tone?: PillTone; mono?: boolean; className?: string; children: ReactNode }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-pill px-2.5 py-0.5 text-[12px] leading-5 whitespace-nowrap', mono && 'mono', pillTone[tone], className)}>
      {children}
    </span>
  );
}

const btn = 'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-pill px-4 h-9 text-[14px] transition-colors disabled:opacity-40 disabled:cursor-not-allowed';
const btnTone = {
  ink: 'bg-ink text-paper hover:bg-ink/85',
  outline: 'border border-ink text-ink hover:bg-ink hover:text-paper',
  blue: 'bg-blue text-[#111] hover:brightness-95',
  quiet: 'text-muted hover:text-ink',
};
type BtnTone = keyof typeof btnTone;
export function Button({ tone = 'ink', className, ...p }: ComponentProps<'button'> & { tone?: BtnTone }) {
  return <button {...p} className={cx(btn, btnTone[tone], className)} />;
}
export function ButtonLink({ tone = 'ink', className, ...p }: ComponentProps<typeof Link> & { tone?: BtnTone }) {
  return <Link {...p} className={cx(btn, btnTone[tone], className)} />;
}

/** Number that rolls to its new value. */
export function Counter({ value, className }: { value: number; className?: string }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reduce || from.current === value) { setShown(value); from.current = value; return; }
    const c = animate(from.current, value, { duration: 0.7, ease: [0.2, 0.7, 0.2, 1], onUpdate: (v) => setShown(Math.round(v)) });
    from.current = value;
    return () => c.stop();
  }, [value, reduce]);
  return <span className={cx('tnum', className)}>{shown}</span>;
}

export function ThemeToggle({ className }: { className?: string }) {
  const toggle = () => {
    const el = document.documentElement;
    const dark = el.dataset.theme ? el.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    el.dataset.theme = dark ? 'light' : 'dark';
    try { localStorage.setItem('shail-theme', el.dataset.theme); } catch { /* private mode */ }
  };
  return (
    <button onClick={toggle} aria-label="Switch light or dark theme" className={cx('mono text-[11px] text-muted hover:text-ink', className)}>
      ◐ Theme
    </button>
  );
}

/** Thin bar on a track (drop-out reasons, insights). */
export function Bar({ value, max, tone = 'ink' }: { value: number; max: number; tone?: 'ink' | 'blue' }) {
  const pct = max ? Math.max(2, (value / max) * 100) : 0;
  return (
    <div className="h-[5px] w-full bg-track">
      <div className={cx('h-full transition-[width] duration-700', tone === 'ink' ? 'bg-ink' : 'bg-blue')} style={{ width: `${pct}%` }} />
    </div>
  );
}
