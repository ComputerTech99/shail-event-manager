import type { Metadata } from 'next';
import Link from 'next/link';
import { LiveSeats } from '@/components/live/LiveSeats';
import { LiveWave } from '@/components/live/LiveWave';
import { Label } from '@/components/ui';
import { BRAND } from '@/config/brand';
import { SignInForm } from './SignInForm';

export const metadata: Metadata = { title: 'Sign in' };

export default function Login() {
  return (
    <main className="grid min-h-[100svh] lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-blue text-[#111] lg:flex lg:flex-col lg:justify-between">
        <div className="relative z-10 p-10">
          <Link href="/" className="text-[26px] font-medium tracking-[-0.02em]">{BRAND.wordmark}</Link>
          <p className="headline mt-16 max-w-[14ch] text-[clamp(2.6rem,4vw,3.8rem)]">{BRAND.tagline}</p>
          <p className="mt-4 max-w-[34ch] text-[17px]">Watch {BRAND.agentName} confirm guests, collect answers and refill seats from the waitlist, live.</p>
        </div>
        <div className="relative z-10 px-10 [--ink:#111111] [--line:rgba(17,17,17,0.3)] [--muted:#111111]">
          <LiveSeats cols={12} />
        </div>
        <LiveWave cols={200} rows={22} seed={11} crest={0.42} className="relative mt-6 text-[#111]/60" />
      </section>

      <section className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-[22px] font-medium tracking-[-0.02em] lg:invisible">{BRAND.wordmark}</Link>
          <Link href="/" className="text-[14px] text-muted hover:text-ink">← Back to the site</Link>
        </div>
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-12">
          <Label>Organiser sign in</Label>
          <h1 className="headline mt-4 text-[clamp(2.4rem,5vw,3.2rem)]">Welcome back.</h1>
          <p className="mt-3 text-[16px] text-muted">Sign in to see your event&apos;s seats, calls and waitlist.</p>
          <SignInForm />
        </div>
        <p className="mono text-center text-[11px] text-muted">{BRAND.team} · {BRAND.productName}</p>
      </section>
    </main>
  );
}
