import Link from 'next/link';
import { BRAND } from '@/config/brand';
import { SeatGrid, type Seat } from '../SeatGrid';
import { ButtonLink, Label, ThemeToggle } from '../ui';

export function SiteHeader() {
  return (
    <header className="flex items-center justify-between gap-4 py-5">
      <Link href="/" className="text-[22px] font-medium tracking-[-0.02em]">{BRAND.wordmark}</Link>
      <nav className="flex items-center gap-5 text-[14px]">
        <Link href="/#how" className="hidden text-muted hover:text-ink sm:inline">How it works</Link>
        <Link href="/#pricing" className="hidden text-muted hover:text-ink sm:inline">Pricing</Link>
        <Link href="/demo" className="hidden text-muted hover:text-ink sm:inline">Hear {BRAND.agentName}</Link>
        <ThemeToggle className="hidden md:inline" />
        <ButtonLink href="/app">Open the dashboard</ButtonLink>
      </nav>
    </header>
  );
}

const FULL: Seat[] = Array(96).fill('confirmed');

/** Deck slide 12. */
export function SiteFooter() {
  return (
    <footer className="frame mt-6 grid lg:grid-cols-[1fr_minmax(0,460px)]">
      <div className="flex flex-col justify-between gap-10 p-5 sm:p-7 lg:rule-r">
        <p className="display text-[clamp(4rem,10vw,8rem)]">
          Every<br />seat, <span className="text-faint">filled.</span>
        </p>
        <div className="space-y-2">
          <Label className="!text-ink">{BRAND.team} · {BRAND.members.join(' · ')}</Label>
          <Label>{BRAND.credit}</Label>
          <ThemeToggle className="md:hidden" />
        </div>
      </div>
      <div className="flex items-center justify-center bg-blue p-8 rule-t lg:border-t-0 [--ink:#111111]">
        <SeatGrid seats={FULL} cols={12} size={18} gap={9} className="max-sm:hidden" label="A full room" />
        <SeatGrid seats={FULL.slice(0, 64)} cols={8} size={18} gap={9} className="sm:hidden" label="A full room" />
      </div>
    </footer>
  );
}
