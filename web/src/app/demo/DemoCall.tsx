'use client';
import { useEffect, useRef, useState } from 'react';
import { CallLog, type Turn } from '@/components/CallLog';
import { LiveWave } from '@/components/live/LiveWave';
import { PhoneCall } from '@/components/live/PhoneCall';
import { Button, Label, Pill } from '@/components/ui';
import { BRAND } from '@/config/brand';
import { cx } from '@/lib/cx';

type Phase = 'form' | 'queued' | 'ringing' | 'talking' | 'done';

const script = (name: string): Omit<Turn, 'at'>[] => [
  { who: 'agent', lang: 'EN', tags: [], text: `Hi ${name}! This is ${BRAND.agentName} from the DevSummit Bangalore team. Hope you can hear me okay?` },
  { who: 'caller', lang: 'HI', tags: [], text: 'Haan haan, aawaz aa rahi hai.' },
  { who: 'agent', lang: 'HI', tags: [], text: 'बढ़िया! आप Sunday को DevSummit में आ रहे हैं ना?' },
  { who: 'caller', lang: 'HI', tags: ['attending: yes'], text: 'Haan, pakka aaungi.' },
  { who: 'agent', lang: 'HI', tags: [], text: 'Perfect. खाना veg, non-veg या Jain?' },
  { who: 'caller', lang: 'EN', tags: ['food: veg'], text: 'Veg, please.' },
  { who: 'agent', lang: 'HI', tags: [], text: 'और T-shirt size?' },
  { who: 'caller', lang: 'EN', tags: ['t-shirt: XXL'], text: 'Double XL.' },
  { who: 'agent', lang: 'HI', tags: [], text: 'तो veg और double XL T-shirt. सही है?' },
  { who: 'caller', lang: 'HI', tags: [], text: 'Haan sahi hai.' },
  { who: 'agent', lang: 'HI', tags: [], text: 'बढ़िया, सब set है! Sunday को मिलते हैं. Bye!' },
];

const PHASE_LABEL: Record<Phase, string> = {
  form: '', queued: 'In the call queue', ringing: 'Ringing your phone', talking: 'On the line', done: 'Call completed',
};

/** Indian mobile: 10 digits starting 6-9, with or without +91. */
const toE164 = (v: string) => {
  const digits = v.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '').replace(/^0(?=\d{10}$)/, '');
  return /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : null;
};

/** Demo day: the presenter's own name and number come from web/.env.local (gitignored), never from the repo. */
const DEMO_NAME = process.env.NEXT_PUBLIC_DEMO_NAME ?? '';
const DEMO_PHONE = (process.env.NEXT_PUBLIC_DEMO_PHONE ?? '').replace(/^\+91/, '');

export function DemoCall() {
  const [name, setName] = useState(DEMO_NAME);
  const [phone, setPhone] = useState(DEMO_PHONE);
  const [consent, setConsent] = useState(false);
  const [phase, setPhase] = useState<Phase>('form');
  const [shown, setShown] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const e164 = toE164(phone);
  const first = name.trim().split(/\s+/)[0] || 'there';
  const lines = script(first);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function start(e: React.FormEvent) {
    e.preventDefault();
    if (!e164 || !consent) return;
    // Demo mode: simulated. With the backend, this POSTs to /api/demo, which enqueues a real call
    // through the dialer (rate-limited, 10:00-20:00 IST) and streams the status back.
    const at = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
    setPhase('queued');
    setShown(0);
    at(1400, () => setPhase('ringing'));
    at(4200, () => setPhase('talking'));
    lines.forEach((_, i) => at(4600 + i * 1700, () => setShown(i + 1)));
    at(4600 + lines.length * 1700 + 600, () => setPhase('done'));
  }

  function reset() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setPhase('form');
    setShown(0);
  }

  const turns: Turn[] = lines.slice(0, shown).map((t, i) => ({ ...t, at: i * 3 }));
  const steps: Phase[] = ['queued', 'ringing', 'talking', 'done'];

  const left = phase === 'form' ? (
      <form onSubmit={start} className="flex flex-col gap-4">
        <label className="text-[14px]">Your name
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" required
            className="mt-1 w-full border border-[#111]/30 bg-[#f4f4f1] px-3 py-2.5 text-[16px] text-[#111] outline-none focus:border-[#111]" />
        </label>
        <label className="text-[14px]">Mobile number
          <div className="mt-1 flex border border-[#111]/30 bg-[#f4f4f1] focus-within:border-[#111]">
            <span className="mono flex items-center px-3 text-[15px] text-[#111]/60">+91</span>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel-national" required placeholder="98765 43210"
              className="mono w-full bg-transparent py-2.5 pr-3 text-[16px] text-[#111] outline-none" aria-invalid={!!phone && !e164} />
          </div>
          {phone && !e164 && <span className="mt-1 block text-[13px]">Enter a 10-digit Indian mobile number.</span>}
        </label>
        <label className="flex items-start gap-2.5 text-[14px]">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4 accent-[#111]" />
          I agree to get one call from {BRAND.agentName}. The number is used for this demo only.
        </label>
        <Button type="submit" disabled={!e164 || !consent || !name.trim()} className="self-start !bg-[#111] !text-[#f4f4f1] hover:!bg-[#111]/85">
          Get a call from {BRAND.agentName}
        </Button>
        <p className="mono text-[11px] text-[#111]/70">One call per number per hour · calls go out between 10 am and 8 pm IST</p>
      </form>
  ) : (
    <div className="flex flex-col gap-4">
      <ol className="mono grid grid-cols-4 gap-px bg-[#111]/25 text-[11px]">
        {steps.map((s) => {
          const reached = steps.indexOf(phase) >= steps.indexOf(s);
          return <li key={s} className={cx('px-2 py-2', reached ? 'bg-[#111] text-[#f4f4f1]' : 'bg-[#f4f4f1]/60 text-[#111]/60')}>{PHASE_LABEL[s]}</li>;
        })}
      </ol>
      <p className="mono text-[12px] text-[#111]/80">Demo mode: this call is simulated. Real calls switch on when the live backend is connected.</p>
      {phase === 'ringing' && <p className="text-[18px]">Ringing {e164?.replace(/^(\+91)(\d{5})(\d{5})$/, '$1 $2 $3')}…</p>}
      {phase === 'done' && <Button onClick={reset} className="self-start !bg-[#111] !text-[#f4f4f1]">Try another number</Button>}
    </div>
  );

  return (
    <div className="frame grid lg:grid-cols-2">
      <div className="relative flex flex-col gap-6 overflow-hidden bg-blue p-5 pb-40 text-[#111] sm:p-8 sm:pb-44">
        <LiveWave cols={200} rows={16} seed={9} crest={0.5} speed={phase === 'talking' ? 2.2 : 0.8} className="absolute inset-x-0 bottom-0 text-[#111]/35" />
        <Pill tone="ink" mono className="relative self-start !bg-[#111] !text-[#f4f4f1]">
          <span className="size-1.5 animate-pulse rounded-full bg-[#6b8fb8]" /> {phase === 'form' ? 'Live demo' : PHASE_LABEL[phase]}
        </Pill>
        <div className="relative">{left}</div>
      </div>
      <div className="flex min-h-[420px] flex-col bg-panel rule-t lg:border-t-0">
        <div className="mono flex justify-between rule-b px-4 py-3 text-[12px]">
          <span>Call log · {phase === 'form' ? 'waiting' : first.toUpperCase()}</span>
          <span className="text-muted">{phase === 'done' ? 'completed' : phase === 'form' ? '' : 'live'}</span>
        </div>
        {turns.length ? (
          <CallLog turns={turns} agentName={BRAND.agentName} callerName={first} live={phase === 'talking'} className="flex-1" />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-6 px-5 py-10">
            <div className="w-full max-w-[300px] scale-[0.92]"><PhoneCall /></div>
            <p className="max-w-[40ch] text-center text-[15px] leading-relaxed text-muted">
              {BRAND.agentName} opens in English. Answer in Hindi or Hinglish and she switches with you. Your answers land here as you speak.
            </p>
            <Label>Waiting for your number</Label>
          </div>
        )}
      </div>
    </div>
  );
}
