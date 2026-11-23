'use client';
import { useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { BRAND } from '@/config/brand';
import { CallLog, type Turn } from '../CallLog';

const TURNS: Turn[] = [
  { who: 'agent', at: 0, lang: 'EN', tags: [], text: `Hi Aarav, ${BRAND.agentName} here from DevSummit Bangalore. Got a minute?` },
  { who: 'caller', at: 4, lang: 'EN', tags: [], text: 'Yeah, go ahead.' },
  { who: 'agent', at: 6, lang: 'EN', tags: [], text: "You're registered for Saturday. Can we count on you?" },
  { who: 'caller', at: 9, lang: 'HI', tags: ['attending: yes'], text: 'Haan, pakka aaunga.' },
  { who: 'agent', at: 12, lang: 'HI', tags: [], text: 'बढ़िया! Lunch के लिए veg या non-veg?' },
  { who: 'caller', at: 14, lang: 'EN', tags: ['food: veg'], text: 'Veg, please.' },
  { who: 'agent', at: 16, lang: 'EN', tags: [], text: 'And your T-shirt size?' },
  { who: 'caller', at: 18, lang: 'EN', tags: ['t-shirt: M'], text: 'Medium.' },
  { who: 'agent', at: 20, lang: 'EN', tags: [], text: 'Done. See you Saturday!' },
];

/** The deck's call log, played one line at a time once it scrolls into view. */
export function PlayingCallLog() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const reduce = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView || reduce) return;
    const t = setInterval(() => setN((x) => (x >= TURNS.length ? x : x + 1)), 1100);
    return () => clearInterval(t);
  }, [inView, reduce]);
  const shown = inView && reduce ? TURNS.length : n;
  const done = shown >= TURNS.length;
  return (
    <div ref={ref} className="flex h-full flex-col">
      <div className="mono flex justify-between rule-b px-4 py-3 text-[12px]">
        <span>Call log #0147 · Aarav S.</span>
        <span className="text-muted">00:{String(TURNS[Math.max(0, shown - 1)].at + 1).padStart(2, '0')} · {done ? 'completed' : 'live'}</span>
      </div>
      <CallLog turns={TURNS.slice(0, shown)} agentName={BRAND.agentName} callerName="Aarav" live={!done} className="flex-1" />
      <div className="mono flex justify-between px-4 py-3 text-[12px]">
        <span className={done ? 'text-ink' : 'text-faint'}>Saved to the guest list, row 47</span>
        <span className="text-muted">Next call</span>
      </div>
    </div>
  );
}
