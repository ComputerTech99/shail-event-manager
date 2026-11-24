'use client';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { cx } from '@/lib/cx';
import { Waveform } from './Motion';

/** Ticks while on screen. */
function useTick(ms: number) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const reduce = useReducedMotion();
  const [k, setK] = useState(0);
  useEffect(() => {
    if (!inView || reduce) return;
    const t = setInterval(() => setK((x) => x + 1), ms);
    return () => clearInterval(t);
  }, [inView, reduce, ms]);
  return { ref, k };
}

/** Free: seats fill up to the cap line, then the club's meetup is full. */
export function FreeCap() {
  const { ref, k } = useTick(260);
  const cap = 30;
  const filled = k % (cap + 8);
  return (
    <div ref={ref}>
      <div className="grid grid-cols-10 gap-1.5">
        {Array.from({ length: 40 }, (_, i) => (
          <span key={i} className={cx('aspect-square rounded-full border transition-colors duration-300',
            i >= cap ? 'border-dashed border-line' : i < filled ? 'border-ink bg-ink' : 'border-line')} />
        ))}
      </div>
      <div className="mono mt-3 flex justify-between text-[11px] text-muted">
        <span>{Math.min(filled, cap)} / {cap} free seats</span><span>{filled >= cap ? 'Full ●' : 'filling'}</span>
      </div>
    </div>
  );
}

/** Pay per confirmed seat: every confirmation bills one seat, nothing else does. */
export function PerSeatMeter() {
  const { ref, k } = useTick(1100);
  const events = ['Confirmed', 'No answer', 'Confirmed', 'Declined', 'Confirmed', 'Confirmed', 'Callback', 'Confirmed'];
  const ev = events[k % events.length];
  const paid = events.slice(0, (k % events.length) + 1).filter((e) => e === 'Confirmed').length + Math.floor(k / events.length) * 5;
  return (
    <div ref={ref} className="text-[#111]">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="mono text-[11px] opacity-70">seats billed</div>
          <motion.div key={paid} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="tnum text-[clamp(3rem,6vw,4.6rem)] leading-none tracking-[-0.04em]">{paid}</motion.div>
        </div>
        <div className="h-8 text-right">
          <AnimatePresence mode="wait">
            <motion.div key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}
              className={cx('mono rounded-pill px-3 py-1 text-[12px]', ev === 'Confirmed' ? 'bg-[#111] text-[#f4f4f1]' : 'border border-[#111]/40')}>
              {ev}{ev === 'Confirmed' ? ' · +1 seat' : ' · free'}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      <div className="mt-4 h-[5px] w-full bg-[#111]/15"><div className="h-full bg-[#111] transition-[width] duration-700" style={{ width: `${((k % events.length) + 1) / events.length * 100}%` }} /></div>
    </div>
  );
}

/** Plans: bulk calling, several lines live at once. */
export function BulkLines() {
  const { ref, k } = useTick(1400);
  const names = ['Aarav S.', 'Meera J.', 'Kabir M.', 'Tara V.', 'Isha N.', 'Dev P.', 'Rohan K.'];
  return (
    <div ref={ref} className="space-y-2">
      {[0, 1, 2].map((line) => (
        <div key={line} className="flex items-center gap-3 rule-b pb-2">
          <span className="mono w-6 text-[11px] text-muted">L{line + 1}</span>
          <AnimatePresence mode="wait">
            <motion.span key={names[(k + line * 2) % names.length]} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }}
              className="w-20 truncate text-[14px]">{names[(k + line * 2) % names.length]}</motion.span>
          </AnimatePresence>
          <Waveform bars={14} className={cx('!h-6', line === 1 ? 'text-blue' : 'text-ink')} />
        </div>
      ))}
      <div className="mono text-[11px] text-muted">bulk calling · team seats · integrations</div>
    </div>
  );
}
