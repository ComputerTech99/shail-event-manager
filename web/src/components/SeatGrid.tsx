'use client';
import { useMemo } from 'react';
import type { Registrant, SeatEvent } from '@/data/types';
import { cx } from '@/lib/cx';

export type Seat = 'confirmed' | 'promoted' | 'pending' | 'empty';

/** Stable 32-bit hash of an id. */
function hash(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Each person who holds a seat sits at hash(id) % capacity (next free seat on a clash), so seats keep
 * their place between updates and the grid animates in place: a dot empties, a blue one fills.
 */
export function useSeats(registrants: Registrant[], seatEvents: SeatEvent[], capacity: number): Seat[] {
  return useMemo(() => {
    const promoted = new Set(seatEvents.filter((e) => e.type === 'waitlist_called' && e.toRegistrantId).map((e) => e.toRegistrantId!));
    const holders: { id: string; seat: Seat }[] = [];
    for (const r of registrants) {
      if (r.status === 'confirmed') holders.push({ id: r.id, seat: promoted.has(r.id) ? 'promoted' : 'confirmed' });
      else if (r.status === 'maybe' || r.status === 'invited') holders.push({ id: r.id, seat: promoted.has(r.id) ? 'promoted' : 'pending' });
    }
    holders.sort((a, b) => hash(a.id) - hash(b.id) || a.id.localeCompare(b.id));
    const seats: Seat[] = Array(capacity).fill('empty');
    const used = new Array<boolean>(capacity).fill(false);
    for (const h of holders.slice(0, capacity)) {
      let i = hash(h.id) % capacity;
      while (used[i]) i = (i + 1) % capacity;
      used[i] = true;
      seats[i] = h.seat;
    }
    return seats;
  }, [registrants, seatEvents, capacity]);
}

const dot: Record<Seat, string> = {
  confirmed: 'bg-ink border-ink',
  promoted: 'bg-blue border-blue',
  pending: 'bg-transparent border-ink',
  empty: 'bg-transparent border-line',
};

export function SeatGrid({ seats, cols, size = 14, gap = 6, className, label }: {
  seats: Seat[]; cols: number; size?: number; gap?: number; className?: string; label?: string;
}) {
  return (
    <div
      role="img"
      aria-label={label ?? `${seats.filter((s) => s === 'confirmed' || s === 'promoted').length} of ${seats.length} seats filled`}
      className={cx('grid', className)}
      style={{ gridTemplateColumns: `repeat(${cols}, ${size}px)`, gap }}
    >
      {seats.map((s, i) => (
        <span
          key={i}
          className={cx('block rounded-full border transition-colors duration-700', dot[s])}
          style={{ width: size, height: size, borderWidth: s === 'empty' ? 1 : 1.5 }}
        />
      ))}
    </div>
  );
}
