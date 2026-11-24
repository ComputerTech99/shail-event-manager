'use client';
import { animate, motion, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cx } from '@/lib/cx';

const EASE = [0.2, 0.7, 0.2, 1] as const;

/** Slides content up into place the first time it scrolls into view. */
export function Reveal({ children, delay = 0, y = 28, className }: { children: ReactNode; delay?: number; y?: number; className?: string }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.8, ease: EASE, delay }}>
      {children}
    </motion.div>
  );
}

/** Counts from 0 to `to` when it comes into view. */
export function CountUp({ to, suffix = '', duration = 1.6, className }: { to: number; suffix?: string; duration?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView || reduce) return;
    const c = animate(0, to, { duration, ease: EASE, onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [inView, reduce, to, duration]);
  return <span ref={ref} className={cx('tnum', className)}>{reduce ? to : v}{suffix}</span>;
}

/** Big words that rise in one letter at a time. */
export function RiseLetters({ text, className, delay = 0 }: { text: string; className?: string; delay?: number }) {
  return (
    <span className={cx('inline-flex overflow-hidden', className)} aria-label={text}>
      {text.split('').map((ch, i) => (
        <motion.span key={i} aria-hidden className="inline-block" initial={{ y: '105%' }} animate={{ y: 0 }}
          transition={{ duration: 0.9, ease: EASE, delay: delay + i * 0.07 }}>
          {ch === ' ' ? ' ' : ch}
        </motion.span>
      ))}
    </span>
  );
}

/** Cycles through phrases with a vertical roll. */
export function RotatingText({ items, every = 2400, className }: { items: string[]; every?: number; className?: string }) {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((x) => (x + 1) % items.length), every);
    return () => clearInterval(t);
  }, [items.length, every, reduce]);
  return (
    <span className={cx('relative inline-grid overflow-hidden align-bottom', className)}>
      {items.map((it, k) => (
        <motion.span key={it} className="col-start-1 row-start-1 whitespace-nowrap" aria-hidden={k !== i}
          initial={false} animate={{ y: k === i ? '0%' : k === (i - 1 + items.length) % items.length ? '-110%' : '110%', opacity: k === i ? 1 : 0 }}
          transition={{ duration: 0.6, ease: EASE }}>
          {it}
        </motion.span>
      ))}
    </span>
  );
}

/** A horizontal line that draws itself across when in view (strike-throughs, the roadmap). */
export function DrawLine({ className, delay = 0, duration = 0.9 }: { className?: string; delay?: number; duration?: number }) {
  return (
    <motion.span aria-hidden className={cx('block origin-left', className)} initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }}
      viewport={{ once: true, amount: 0.8 }} transition={{ duration, ease: EASE, delay }} />
  );
}

/** Infinite horizontal ticker. Children are rendered twice for a seamless loop. */
export function Marquee({ children, speed = 40, reverse, className }: { children: ReactNode; speed?: number; reverse?: boolean; className?: string }) {
  return (
    <div className={cx('overflow-hidden', className)}>
      <div className="animate-marquee flex w-max hover:[animation-play-state:paused]" style={{ ['--marquee-speed' as string]: `${speed}s`, animationDirection: reverse ? 'reverse' : undefined }}>
        <div className="flex shrink-0">{children}</div>
        <div className="flex shrink-0" aria-hidden>{children}</div>
      </div>
    </div>
  );
}

/** Speaking waveform: bars bouncing at staggered offsets. */
export function Waveform({ bars = 28, className, active = true }: { bars?: number; className?: string; active?: boolean }) {
  return (
    <div aria-hidden className={cx('flex h-16 items-center gap-[3px]', className)}>
      {Array.from({ length: bars }, (_, i) => (
        <span key={i} className={cx('h-full w-[4px] rounded-full bg-current', active ? 'animate-bar' : 'scale-y-[0.2]')}
          style={{ animationDelay: `${((i * 137) % 900) / 1000}s`, animationDuration: `${0.6 + ((i * 53) % 50) / 100}s` }} />
      ))}
    </div>
  );
}

/** Live IST clock, so the page always shows "now". */
export function IstClock({ className }: { className?: string }) {
  const [t, setT] = useState('');
  useEffect(() => {
    const f = () => setT(new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    const first = setTimeout(f, 0);
    const id = setInterval(f, 1000);
    return () => { clearTimeout(first); clearInterval(id); };
  }, []);
  return <span className={cx('mono tnum', className)}>{t || '--:--:--'} IST</span>;
}
