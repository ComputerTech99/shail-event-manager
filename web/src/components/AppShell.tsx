'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { BRAND } from '@/config/brand';
import { boardStats } from '@/data/board';
import { DataProvider, useData, useEvent, useNow } from '@/data/store';
import { cx } from '@/lib/cx';
import { inbox } from '@/data/selectors';
import { Pill, ThemeToggle } from './ui';

const TABS = [
  { href: '/app', label: 'Overview' },
  { href: '/app/waitlist', label: 'Waitlist' },
  { href: '/app/calls', label: 'Calls' },
  { href: '/app/inbox', label: 'Inbox' },
  { href: '/app/insights', label: 'Insights' },
];

function Chrome({ children }: { children: ReactNode }) {
  const path = usePathname();
  const d = useData();
  const ev = useEvent();
  const s = boardStats(d.registrants, d.calls);
  const now = useNow(30_000);
  const due = now ? inbox(d.registrants, d.calls, now).total : 0;
  const active = (href: string) => (href === '/app' ? path === '/app' : path.startsWith(href));
  return (
    <div className="mx-auto max-w-[1240px] px-4 pb-10 sm:px-6">
      <div className="flex items-center justify-between py-3 text-[13px]">
        <Link href="/" className="text-muted hover:text-ink">← {BRAND.productName} home</Link>
        <div className="flex items-center gap-4">
          {d.source === 'mock' && <span className="mono text-[11px] text-muted" title="Self-running demo data. Live data arrives with the backend.">Demo data</span>}
          <ThemeToggle />
        </div>
      </div>
      <header className="frame bg-panel">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-baseline gap-4">
            <Link href="/app" className="text-[22px] font-medium tracking-[-0.02em]">{BRAND.wordmark}</Link>
            <span className="mono truncate text-[13px] text-muted">
              {ev.name}{ev.date ? ` · ${ev.date}` : ''} · {ev.capacity} seats
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Pill tone="ink">
              <span className={cx('size-1.5 rounded-full bg-paper', s.live > 0 && 'animate-pulse')} />
              {s.live ? `Live · ${s.live} call${s.live > 1 ? 's' : ''} in progress` : 'Live · waiting for the next call'}
            </Pill>
            <Link href="/app/setup" className="rounded-pill border border-ink px-3 py-0.5 text-[12px] leading-5 hover:bg-ink hover:text-paper">New event</Link>
          </div>
        </div>
        <nav className="flex overflow-x-auto rule-t" aria-label="Dashboard">
          {TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active(t.href) ? 'page' : undefined}
              className={cx('relative whitespace-nowrap px-4 py-2.5 text-[14px] sm:px-5', active(t.href) ? 'text-ink' : 'text-muted hover:text-ink')}
            >
              {t.label}
              {t.href === '/app/inbox' && due > 0 && <span className="mono ml-1.5 text-[11px] text-blue">{due}</span>}
              {active(t.href) && <span className="absolute inset-x-3 bottom-0 h-[2px] bg-ink" />}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mt-4">{d.ready ? children : <p className="mono p-6 text-[13px] text-muted">Loading the event…</p>}</main>
      {d.notice && (
        <div role="status" className={cx('fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-pill px-4 py-2 text-[14px]', d.notice.tone === 'ok' ? 'bg-ink text-paper' : 'bg-blue text-[#111]')}>
          {d.notice.text}
          <button onClick={d.dismissNotice} className="ml-3 opacity-60 hover:opacity-100" aria-label="Dismiss">×</button>
        </div>
      )}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return <DataProvider><Chrome>{children}</Chrome></DataProvider>;
}
