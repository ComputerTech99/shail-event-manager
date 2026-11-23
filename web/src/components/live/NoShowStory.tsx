'use client';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { BRAND } from '@/config/brand';
import { cx } from '@/lib/cx';

/** Which 50 of the 100 don't show up (fixed, scattered). */
const GONE = new Set(
  '0100000101100100010010011011011111100111110010010000100101110100011001100001110100011100111101101000'
    .split('').flatMap((c, i) => (c === '1' ? [i] : [])),
);
const ORDER = [...GONE].sort((a, b) => ((a * 37) % 101) - ((b * 37) % 101));

type Phase = 'registered' | 'noshow' | 'shail';
const CAPTION: Record<Phase, [string, string]> = {
  registered: ['100 registered', 'Signups look great.'],
  noshow: ['~50 in the room', 'Half never show up.'],
  shail: ['100 in the room', `${BRAND.agentName} refills every empty seat.`],
};

/** The deck's problem slide, told as a loop: full list → half the room empty → Shail fills it back. */
export function NoShowStory() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.35 });
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>('registered');
  const [step, setStep] = useState(0); // how many of ORDER have changed in the current phase

  useEffect(() => {
    if (!inView || reduce) return;
    const t = setInterval(() => {
      setStep((s) => {
        if (s < ORDER.length + 12) return s + 1; // +12 ticks = pause at the end of a phase
        setPhase((p) => (p === 'registered' ? 'noshow' : p === 'noshow' ? 'shail' : 'registered'));
        return 0;
      });
    }, 70);
    return () => clearInterval(t);
  }, [inView, reduce]);

  const state = (i: number): 'ink' | 'empty' | 'blue' => {
    if (!GONE.has(i)) return 'ink';
    const k = ORDER.indexOf(i);
    if (phase === 'registered') return 'ink';
    if (phase === 'noshow') return k < step ? 'empty' : 'ink';
    return k < step ? 'blue' : 'empty';
  };
  const shown = reduce ? 'noshow' : phase;

  return (
    <div ref={ref} className="flex w-full flex-col items-center gap-6">
      <div className="grid grid-cols-10 gap-[clamp(6px,1.4vw,14px)]" role="img" aria-label="100 registered, about 50 show up, Shail fills the rest">
        {Array.from({ length: 100 }, (_, i) => {
          const s = reduce ? (GONE.has(i) ? 'empty' : 'ink') : state(i);
          return (
            <span key={i} className={cx('block size-[clamp(14px,2.6vw,24px)] rounded-full border-[1.5px] transition-[background-color,border-color,transform] duration-500',
              s === 'ink' && 'border-ink bg-ink', s === 'empty' && 'scale-90 border-line bg-transparent', s === 'blue' && 'border-blue bg-blue')} />
          );
        })}
      </div>
      <div className="h-14 text-center">
        <AnimatePresence mode="wait">
          <motion.div key={shown} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }}>
            <div className={cx('mono text-[13px]', shown === 'shail' ? 'text-blue' : 'text-ink')}>{CAPTION[shown][0]}</div>
            <div className="mt-1 text-[15px] text-muted">{CAPTION[shown][1]}</div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
