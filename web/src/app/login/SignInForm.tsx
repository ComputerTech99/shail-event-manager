'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui';

const field = 'mt-1.5 w-full border border-line bg-panel px-3.5 py-3 text-[16px] outline-none transition-colors focus:border-ink';

/** Demo-day organiser account, filled in so the pitch flows. A real passcode check comes with the live backend. */
const DEMO = { email: 'organiser@devsummit.in', passcode: 'shail-demo-2026' };

export function SignInForm() {
  const router = useRouter();
  const [email, setEmail] = useState(DEMO.email);
  const [code, setCode] = useState(DEMO.passcode);
  const [checking, setChecking] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setChecking(true);
    setTimeout(() => router.push('/app'), 700);
  }

  return (
    <form onSubmit={submit} className="mt-8 flex flex-col gap-5">
      <div className="mono flex items-center gap-2 self-start rounded-pill border border-line px-3 py-1 text-[11px] text-muted">
        <span className="size-1.5 rounded-full bg-blue" /> Demo day: organiser details are filled in
      </div>
      <label className="text-[14px]">Work email
        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
      </label>
      <label className="text-[14px]">Organiser passcode
        <input type="password" required autoComplete="current-password" value={code} onChange={(e) => setCode(e.target.value)} className={`${field} mono tracking-widest`} />
      </label>
      <Button type="submit" disabled={checking} className="h-12 text-[16px]">
        {checking ? 'Opening your dashboard…' : 'Sign in'}
      </Button>
    </form>
  );
}
