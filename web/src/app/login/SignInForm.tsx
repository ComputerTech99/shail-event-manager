'use client';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Button } from '@/components/ui';
import { BRAND } from '@/config/brand';

const field = 'mt-1.5 w-full border border-line bg-panel px-3.5 py-3 text-[16px] outline-none transition-colors focus:border-ink';

/**
 * Organiser sign-in. The UI is final; checking the passcode is server work that lands with the live dashboard
 * (passcode from env in proxy.ts first, Firebase Auth later). Until then it explains that instead of failing silently.
 */
export function SignInForm() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [state, setState] = useState<'idle' | 'checking' | 'soon'>('idle');

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setState('checking');
    setTimeout(() => setState('soon'), 900);
  }

  return (
    <form onSubmit={submit} className="mt-8 flex flex-col gap-5">
      <label className="text-[14px]">Work email
        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} placeholder="you@yourevent.in" />
      </label>
      <label className="text-[14px]">Organiser passcode
        <input type="password" required autoComplete="current-password" value={code} onChange={(e) => setCode(e.target.value)} className={`${field} mono tracking-widest`} />
      </label>
      <Button type="submit" disabled={state === 'checking'} className="h-12 text-[16px]">
        {state === 'checking' ? 'Checking…' : 'Sign in'}
      </Button>
      <AnimatePresence>
        {state === 'soon' && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="border-l-2 border-blue bg-panel p-4 text-[15px]" role="status">
            Organiser accounts open with the live dashboard. Until then, hear {BRAND.agentName} on the{' '}
            <a href="/demo" className="underline underline-offset-4">demo page</a>.
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
}
