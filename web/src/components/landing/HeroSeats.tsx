'use client';
import { useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { SeatGrid, type Seat } from '../SeatGrid';
import { Counter } from '../ui';

const START: Seat[] = [
  'empty', 'empty', 'empty', 'confirmed', 'empty', 'empty', 'empty', 'confirmed',
  'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'promoted', 'empty',
  'empty', 'empty', 'empty', 'empty', 'promoted', 'empty', 'empty', 'empty',
  'promoted', 'empty', 'empty', 'confirmed', 'empty', 'empty', 'empty', 'empty',
  'confirmed', 'empty', 'empty', 'confirmed', 'confirmed', 'confirmed', 'promoted', 'confirmed',
];

/** A room filling up: Shail confirms people, and freed seats go blue when the waitlist takes them. */
export function HeroSeats() {
  const reduce = useReducedMotion();
  const [seats, setSeats] = useState<Seat[]>(START);
  useEffect(() => {
    if (reduce) return;
    let step = 0;
    const t = setInterval(() => {
      step++;
      setSeats((prev) => {
        const next = [...prev];
        const empty = next.flatMap((s, i) => (s === 'empty' ? [i] : []));
        if (!empty.length) return START; // full room: start over
        const pick = empty[(step * 7) % empty.length];
        next[pick] = step % 4 === 0 ? 'promoted' : 'confirmed';
        return next;
      });
    }, 1400);
    return () => clearInterval(t);
  }, [reduce]);
  const filled = seats.filter((s) => s !== 'empty').length;
  return (
    <div className="flex h-full flex-col justify-between gap-6">
      <SeatGrid seats={seats} cols={8} size={15} gap={11} />
      <p className="mono text-[13px] text-muted">
        <Counter value={filled} /> / {seats.length} seats filled
      </p>
    </div>
  );
}
