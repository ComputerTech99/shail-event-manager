'use client';
import { useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { cx } from '@/lib/cx';
import { Counter } from '../ui';

type S = 'empty' | 'ink' | 'blue';
const N = 48;
const seed = (): S[] => Array.from({ length: N }, (_, i) => ((i * 7) % 5 === 0 ? 'ink' : (i * 11) % 13 === 0 ? 'blue' : 'empty'));

/** Hero seat grid: seats fill one by one; waitlist promotions arrive in blue with a ripple. */
export function LiveSeats({ cols = 8 }: { cols?: number }) {
  const reduce = useReducedMotion();
  const [seats, setSeats] = useState<S[]>(seed);
  const [last, setLast] = useState(-1);
  useEffect(() => {
    if (reduce) return;
    let n = 0;
    const t = setInterval(() => {
      n++;
      setSeats((prev) => {
        const empty = prev.flatMap((s, i) => (s === 'empty' ? [i] : []));
        if (!empty.length) { setLast(-1); return seed(); }
        const pick = empty[(n * 17) % empty.length];
        const next = [...prev];
        // now and then someone drops out, and the seat goes to the waitlist
        if (n % 9 === 0) {
          const taken = prev.flatMap((s, i) => (s === 'ink' ? [i] : []));
          const drop = taken[(n * 5) % taken.length];
          if (drop !== undefined) next[drop] = 'empty';
        }
        next[pick] = n % 3 === 0 ? 'blue' : 'ink';
        setLast(pick);
        return next;
      });
    }, 900);
    return () => clearInterval(t);
  }, [reduce]);
  const filled = seats.filter((s) => s !== 'empty').length;
  return (
    <div>
      <div className="grid w-max gap-[clamp(8px,1.1vw,14px)]" style={{ gridTemplateColumns: `repeat(${cols}, auto)` }} role="img" aria-label={`${filled} of ${N} seats filled`}>
        {seats.map((s, i) => (
          <span key={i} className="relative block size-[clamp(14px,1.6vw,20px)]">
            {i === last && <span className={cx('animate-ping-soft absolute inset-0 rounded-full', s === 'blue' ? 'bg-blue' : 'bg-ink')} />}
            <span className={cx('absolute inset-0 rounded-full border-[1.5px] transition-colors duration-500',
              s === 'ink' && 'border-ink bg-ink', s === 'blue' && 'border-blue bg-blue', s === 'empty' && 'border-line')} />
          </span>
        ))}
      </div>
      <p className="mono mt-5 text-[13px] text-muted"><Counter value={filled} className="text-ink" /> / {N} seats filled</p>
    </div>
  );
}
