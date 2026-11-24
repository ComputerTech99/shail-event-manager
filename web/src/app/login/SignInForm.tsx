'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui';

const field = 'mt-1.5 w-full border border-line bg-panel px-3.5 py-3 text-[16px] outline-none transition-colors focus:border-ink';

/**
 * Demo day: the presenter's laptop pre-fills these from web/.env.local (gitignored). The hosted site ships no passcode:
 * the organiser types it once and the session lasts a week.
 */
const DEMO = {
  email: process.env.NEXT_PUBLIC_DEMO_LOGIN_EMAIL ?? 'organiser@devsummit.in',
  passcode: process.env.NEXT_PUBLIC_DEMO_LOGIN_PASSCODE ?? '',
};

export function SignInForm() {
  const router = useRouter();
  const [email, setEmail] = useState(DEMO.email);
  const [code, setCode] = useState(DEMO.passcode);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setChecking(true);
    setError(null);
    const res = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passcode: code }) });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? 'Sign-in failed.');
      setChecking(false);
      return;
    }
    const next = new URLSearchParams(window.location.search).get('next');
    router.push(next && next.startsWith('/app') ? next : '/app');
  }

  return (
    <form onSubmit={submit} className="mt-8 flex flex-col gap-5">
      {DEMO.passcode && (
        <div className="mono flex items-center gap-2 self-start rounded-pill border border-line px-3 py-1 text-[11px] text-muted">
          <span className="size-1.5 rounded-full bg-blue" /> Demo day: organiser details are filled in
        </div>
      )}
      <label className="text-[14px]">Work email
        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
      </label>
      <label className="text-[14px]">Organiser passcode
        <input type="password" required autoComplete="current-password" value={code} onChange={(e) => setCode(e.target.value)} className={`${field} mono tracking-widest`} />
      </label>
      {error && <p role="alert" className="text-[14px] text-blue">{error}</p>}
      <Button type="submit" disabled={checking} className="h-12 text-[16px]">
        {checking ? 'Opening your dashboard…' : 'Sign in'}
      </Button>
    </form>
  );
}
