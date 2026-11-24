'use client';
import Link from 'next/link';
import { Button, Label } from '@/components/ui';
import { BRAND } from '@/config/brand';
import { latestCallBy, waitlistQueue } from '@/data/selectors';
import { outcomeOf } from '@/data/normalize';
import { useData, useEvent, useNow } from '@/data/store';
import { fmtClock, fmtSpan } from '@/lib/format';

export default function Waitlist() {
  const d = useData();
  const ev = useEvent();
  const now = useNow(30_000);
  const queue = waitlistQueue(d.registrants);
  const latest = latestCallBy(d.calls);
  const held = d.registrants.filter((r) => ['confirmed', 'maybe', 'invited'].includes(r.status)).length;
  const open = Math.max(0, ev.capacity - held);
  const moves = d.seatEvents.slice(0, 8);
  const name = (id: string | null) => (id ? d.registrants.find((r) => r.id === id)?.name ?? id : '');

  return (
    <div className="overflow-hidden rounded-xl border border-line grid bg-panel lg:grid-cols-[2fr_1fr]">
      <section className="lg:rule-r">
        <div className="px-4 py-3 sm:px-5">
          <h1 className="text-[22px] tracking-[-0.02em]">Waitlist</h1>
          <Label>{queue.length} waiting · {open} open seat{open === 1 ? '' : 's'} · {BRAND.agentName} calls #1 whenever a seat frees up</Label>
        </div>
        <ol>
          {queue.map((r) => {
            const c = latest.get(r.id);
            return (
              <li key={r.id} className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 rule-t px-4 py-3 sm:grid-cols-[3rem_1fr_9rem_auto] sm:px-5">
                <span className="mono text-[20px] tnum">{r.waitlistRank}</span>
                <div className="min-w-0">
                  <div className="truncate text-[16px]">{r.name}</div>
                  <div className="mono truncate text-[12px] text-muted">{r.teamName ?? 'No team yet'}{now ? ` · waiting ${fmtSpan(now - r.updatedAt).toLowerCase()}` : ''}</div>
                </div>
                <div className="mono hidden text-[12px] text-muted sm:block">
                  {c ? `${outcomeOf(c) === 'live' ? 'on the line' : outcomeOf(c).replace('_', ' ')} ${fmtClock(c.startedAt)}` : 'not called yet'}
                </div>
                <div className="flex gap-2">
                  <Button tone="outline" className="!h-7 !px-3 !text-[12px]" disabled={d.pending[`call:${r.id}`]} onClick={() => d.callNow(r.id)}>Call now</Button>
                  <Button className="!h-7 !px-3 !text-[12px]" disabled={d.pending[`promote:${r.id}`]} onClick={() => d.promote(r.id)}>Promote</Button>
                </div>
              </li>
            );
          })}
        </ol>
        {!queue.length && <p className="rule-t px-5 py-8 text-[15px] text-muted">The waitlist is empty. Every freed seat has been filled.</p>}
      </section>
      <aside className="rule-t p-4 sm:p-5 lg:border-t-0">
        <h2 className="text-[15px]">Seat moves</h2>
        <ul className="mt-2">
          {moves.map((m) => (
            <li key={m.id} className="rule-b py-2.5 last:border-b-0">
              <div className="mono flex justify-between text-[12px] text-muted"><span>{m.type.replace('_', ' ')}</span><span>{fmtClock(m.at)}</span></div>
              <div className={m.type === 'waitlist_called' ? 'text-blue' : ''}>
                {m.type === 'seat_freed' && <>{name(m.fromRegistrantId)} let their seat go</>}
                {m.type === 'waitlist_called' && <>Seat offered to {name(m.toRegistrantId)}</>}
                {m.type === 'confirmed' && <>{name(m.toRegistrantId)} confirmed</>}
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[13px] text-muted">
          Promote moves someone up by hand. Otherwise {BRAND.agentName} works the list herself, two calls at a time, between 10 am and 8 pm.
        </p>
        <Link href="/app" className="mt-3 inline-block text-[13px] underline underline-offset-4">Back to the seat map</Link>
      </aside>
    </div>
  );
}
