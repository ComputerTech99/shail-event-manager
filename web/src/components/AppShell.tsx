'use client';
import { BarChart3, Inbox, LayoutDashboard, ListOrdered, LogOut, Menu, PhoneCall, Settings2, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Suspense, useState, type ReactNode } from 'react';
import { BRAND } from '@/config/brand';
import { outcomeOf } from '@/data/normalize';
import { inbox } from '@/data/selectors';
import { DataProvider, useData, useEvent, useNow } from '@/data/store';
import { cx } from '@/lib/cx';
import { fmtDur } from '@/lib/format';
import { Waveform } from './live/Motion';
import { ThemeToggle } from './ui';

const NAV = [
  { href: '/app', label: 'Overview', icon: LayoutDashboard },
  { href: '/app/calls', label: 'Calls', icon: PhoneCall },
  { href: '/app/waitlist', label: 'Waitlist', icon: ListOrdered },
  { href: '/app/inbox', label: 'Inbox', icon: Inbox },
  { href: '/app/insights', label: 'Insights', icon: BarChart3 },
  { href: '/app/setup', label: 'Event setup', icon: Settings2 },
];

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  const router = useRouter();
  const d = useData();
  const ev = useEvent();
  const now = useNow(30_000);
  const due = now ? inbox(d.registrants, d.calls, now).total : 0;
  const waiting = d.registrants.filter((r) => r.status === 'waitlist').length;
  const live = d.calls.find((c) => outcomeOf(c) === 'live');
  const active = (href: string) => (href === '/app' ? path === '/app' : path.startsWith(href));
  return (
    <div className="flex h-full flex-col gap-5 p-4">
      <Link href="/" className="px-2 pt-1 text-[22px] font-medium tracking-[-0.02em]">{BRAND.wordmark}</Link>

      <div className="rounded-xl border border-line bg-paper p-3">
        <div className="mono text-[10px] text-muted">Current event</div>
        <div className="mt-1 truncate text-[15px] font-medium">{ev.name}</div>
        <div className="text-[12px] text-muted">{ev.date}{ev.venue ? ` · ${ev.venue}` : ''} · {ev.capacity} seats</div>
      </div>

      <nav aria-label="Dashboard" className="flex flex-col gap-0.5">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} onClick={onNavigate} aria-current={active(href) ? 'page' : undefined}
            className={cx('flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] transition-colors',
              active(href) ? 'bg-ink text-paper' : 'text-muted hover:bg-paper hover:text-ink')}>
            <Icon size={17} strokeWidth={1.8} />
            <span className="flex-1">{label}</span>
            {href === '/app/inbox' && due > 0 && <span className="mono rounded-full bg-blue px-1.5 text-[11px] text-[#111]">{due}</span>}
            {href === '/app/waitlist' && waiting > 0 && <span className="mono text-[11px] opacity-70">{waiting}</span>}
          </Link>
        ))}
      </nav>

      <div className="mt-auto rounded-xl bg-ink p-4 text-paper">
        <div className="flex items-center gap-2 text-[12px]">
          <span className="relative flex size-2"><span className={cx('absolute inset-0 rounded-full bg-blue', live && 'animate-ping-soft')} /><span className="relative size-2 rounded-full bg-blue" /></span>
          {live ? `${BRAND.agentName} is on a call` : `${BRAND.agentName} is between calls`}
        </div>
        {live ? (
          <>
            <div className="mt-2 truncate text-[15px]">{live.name}</div>
            <div className="mono text-[11px] opacity-60">{live.durationSec ? fmtDur(live.durationSec) : 'ringing'}</div>
            <Waveform bars={18} className="mt-2 !h-6 text-blue" />
          </>
        ) : <p className="mt-2 text-[13px] opacity-70">Next call starts in a few seconds.</p>}
      </div>

      <div className="flex items-center gap-3 rounded-xl px-2">
        <span className="grid size-9 place-items-center rounded-full bg-blue text-[14px] font-medium text-[#111]">O</span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px]">Organiser</div>
          <div className="truncate text-[11px] text-muted">organiser@devsummit.in</div>
        </div>
        <button aria-label="Sign out" className="text-muted hover:text-ink"
          onClick={async () => { await fetch('/api/login', { method: 'DELETE' }); router.push('/login'); router.refresh(); }}><LogOut size={16} /></button>
      </div>
    </div>
  );
}

function Chrome({ children }: { children: ReactNode }) {
  const d = useData();
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden h-dvh border-r border-line bg-panel lg:block"><Suspense fallback={null}><Sidebar /></Suspense></aside>

      {/* Mobile top bar + drawer */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-panel px-4 py-3 lg:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
        <span className="text-[18px] font-medium tracking-[-0.02em]">{BRAND.wordmark}</span>
        <ThemeToggle />
      </div>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button className="absolute inset-0 bg-[#111]/40" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[280px] bg-panel">
            <button onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-4 text-muted"><X size={20} /></button>
            <Suspense fallback={null}><Sidebar onNavigate={() => setOpen(false)} /></Suspense>
          </aside>
        </div>
      )}

      <div className="min-w-0">
        <div className="hidden items-center justify-end gap-4 px-8 pt-5 lg:flex">
          {d.source === 'mock' && <span className="mono rounded-full border border-line px-2.5 py-0.5 text-[11px] text-muted">Demo data</span>}
          <ThemeToggle />
        </div>
        <main className="mx-auto max-w-[1280px] px-4 pb-12 pt-6 sm:px-8 lg:pt-2">
          {children}
        </main>
      </div>

      {d.notice && (
        <div role="status" className={cx('fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full px-4 py-2 text-[14px]', d.notice.tone === 'ok' ? 'bg-ink text-paper' : 'bg-blue text-[#111]')}>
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
