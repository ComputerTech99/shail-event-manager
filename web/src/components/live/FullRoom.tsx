'use client';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { cx } from '@/lib/cx';

type S = 'ink' | 'empty' | 'blue';

/**
 * The closing room, alive: it fills in a diagonal wave, then keeps breathing. Now and then someone drops out
 * (a seat empties) and the waitlist takes it (the seat comes back blue, then settles to ink).
 */
export function FullRoom({ cols = 12, rows = 8 }: { cols?: number; rows?: number }) {
  const n = cols * rows;
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const reduce = useReducedMotion();
  const [seats, setSeats] = useState<S[]>(() => Array(n).fill('ink'));
  useEffect(() => {
    if (!inView || reduce) return;
    let k = 0;
    const t = setInterval(() => {
      k++;
      setSeats((prev) => {
        const next = [...prev];
        for (let i = 0; i < n; i++) if (next[i] === 'blue' && (i + k) % 5 === 0) next[i] = 'ink';
        const empty = next.flatMap((s, i) => (s === 'empty' ? [i] : []));
        if (empty.length) next[empty[0]] = 'blue';
        const drop = (k * 37 + (k % 7) * 11) % n;
        if (next[drop] === 'ink') next[drop] = 'empty';
        return next;
      });
    }, 650);
    return () => clearInterval(t);
  }, [inView, reduce, n]);
  return (
    <motion.div ref={ref} className="grid gap-[clamp(6px,1vw,10px)]" style={{ gridTemplateColumns: `repeat(${cols}, auto)` }}
      initial="off" whileInView="on" viewport={{ once: true, amount: 0.4 }} role="img" aria-label="A full room, with freed seats refilled from the waitlist">
      {seats.map((s, i) => (
        <motion.span key={i} className="relative block size-[clamp(12px,1.5vw,18px)]"
          variants={{ off: { scale: 0.3, opacity: 0 }, on: { scale: 1, opacity: 1 } }}
          transition={{ duration: 0.4, delay: ((i % cols) + Math.floor(i / cols)) * 0.04 }}>
          {s === 'blue' && <span className="animate-ping-soft absolute inset-0 rounded-full bg-[#f4f4f1]" />}
          <span className={cx('absolute inset-0 rounded-full border-[1.5px] transition-colors duration-500',
            s === 'ink' && 'border-[#111] bg-[#111]', s === 'empty' && 'border-[#111]/50 bg-transparent', s === 'blue' && 'border-[#f4f4f1] bg-[#f4f4f1]')} />
        </motion.span>
      ))}
    </motion.div>
  );
}
