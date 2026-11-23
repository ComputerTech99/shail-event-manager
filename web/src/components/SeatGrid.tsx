'use client';
import { useMemo, useRef } from 'react';
import type { Registrant, SeatEvent } from '@/data/types';
import { cx } from '@/lib/cx';

export type Seat = 'confirmed' | 'promoted' | 'pending' | 'empty';

/** Deterministic shuffle so seats fill in a scattered pattern, like a real room. */
function scatter(n: number, seed = 7): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  let s = seed;
  for (let i = n - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Seats keep their position: a person gets a seat the first time they hold one and keeps it
 * until they let it go, so the grid animates in place (a dot empties, a blue one fills).
 */
export function useSeats(registrants: Registrant[], seatEvents: SeatEvent[], capacity: number): Seat[] {
  const owners = useRef(new Map<string, number>());
  const order = useMemo(() => scatter(capacity), [capacity]);
  return useMemo(() => {
    const promoted = new Set(seatEvents.filter((e) => e.type === 'waitlist_called' && e.toRegistrantId).map((e) => e.toRegistrantId!));
    const state = new Map<string, Seat>();
    for (const r of registrants) {
      if (r.status === 'confirmed') state.set(r.id, promoted.has(r.id) ? 'promoted' : 'confirmed');
      else if (r.status === 'maybe' || r.status === 'invited') state.set(r.id, promoted.has(r.id) ? 'promoted' : 'pending');
    }
    const map = owners.current;
    for (const id of [...map.keys()]) if (!state.has(id)) map.delete(id);
    const taken = new Set(map.values());
    let cursor = 0;
    for (const id of state.keys()) {
      if (map.has(id)) continue;
      while (cursor < capacity && taken.has(order[cursor])) cursor++;
      if (cursor >= capacity) break;
      map.set(id, order[cursor]);
      taken.add(order[cursor]);
    }
    const seats: Seat[] = Array(capacity).fill('empty');
    for (const [id, i] of map) seats[i] = state.get(id) ?? 'empty';
    return seats;
  }, [registrants, seatEvents, capacity, order]);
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
