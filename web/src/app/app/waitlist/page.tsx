'use client';
import { ArrowUpCircle, Armchair, Clock, Phone, UserMinus, UserPlus, UserCheck } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Avatar, OutcomeBadge } from '@/components/dash/Bits';
import { PageHead, Progress } from '@/components/dash/Card';
import { Counter } from '@/components/ui';
import { BRAND } from '@/config/brand';
import { outcomeOf } from '@/data/normalize';
import { latestCallBy, waitlistQueue } from '@/data/selectors';
import { useData, useEvent, useNow } from '@/data/store';
import { cx } from '@/lib/cx';
import { fmtClock, fmtSpan } from '@/lib/format';

export default function Waitlist() {
  const d = useData();
  const ev = useEvent();
  const now = useNow(30_000);
  const queue = waitlistQueue(d.registrants);
  const latest = latestCallBy(d.calls);
  const held = d.registrants.filter((r) => ['confirmed', 'maybe', 'invited'].includes(r.status)).length;
  const open = Math.max(0, ev.capacity - held);
  const promoted = d.seatEvents.filter((e) => e.type === 'waitlist_called').length;
  const name = (id: string | null) => (id ? d.registrants.find((r) => r.id === id)?.name ?? id : '');

  return (
    <>
      <PageHead title="Waitlist" hint={`When a seat frees up, ${BRAND.agentName} calls the person at the top. You can also move someone up yourself.`} />

      <div className="mb-4 grid grid-cols-2 gap-4 xl:grid-cols-3">
        <div className="rounded-xl border border-blue bg-blue p-4 text-[#111]">
          <div className="text-[13px] opacity-80">Waiting for a seat</div>
          <Counter value={queue.length} className="mt-2 block text-[32px] leading-none tracking-[-0.02em]" />
        </div>
        <div className="rounded-xl border border-line bg-panel p-4">
          <div className="flex items-center justify-between text-[13px] text-muted">Seats open right now<Armchair size={16} /></div>
          <Counter value={open} className="mt-2 block text-[32px] leading-none tracking-[-0.02em]" />
          <div className="mt-3"><Progress value={held} max={ev.capacity} /></div>
        </div>
        <div className="col-span-2 rounded-xl border border-line bg-panel p-4 xl:col-span-1">
          <div className="flex items-center justify-between text-[13px] text-muted">Moved up from the waitlist<UserPlus size={16} /></div>
          <Counter value={promoted} className="mt-2 block text-[32px] leading-none tracking-[-0.02em]" />
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <section className="overflow-hidden rounded-xl border border-line bg-panel">
          <ol>
            <AnimatePresence initial={false}>
              {queue.map((r, i) => {
                const c = latest.get(r.id);
                return (
                  <motion.li key={r.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: 40 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    className={cx('flex flex-wrap items-center gap-4 border-b border-line px-4 py-3.5 last:border-b-0 sm:px-5', i === 0 && 'bg-blue/5')}>
                    <span className={cx('grid size-9 shrink-0 place-items-center rounded-full text-[14px] font-medium', i === 0 ? 'bg-blue text-[#111]' : 'bg-paper')}>{r.waitlistRank}</span>
                    <Avatar name={r.name} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-[15px]">{r.name}</span>
                        {i === 0 && <span className="rounded-full bg-blue/15 px-2 py-0.5 text-[12px] text-blue">Next in line</span>}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[13px] text-muted">
                        <span>{r.teamName ?? 'No team yet'}</span>
                        {now > 0 && <span className="flex items-center gap-1"><Clock size={12} />waiting {fmtSpan(now - r.updatedAt).toLowerCase()}</span>}
                      </div>
                    </div>
                    {c && <OutcomeBadge outcome={outcomeOf(c)} />}
                    <div className="flex gap-2">
                      <button onClick={() => d.callNow(r.id)} disabled={d.pending[`call:${r.id}`]}
                        className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[12px] hover:border-ink disabled:opacity-40"><Phone size={13} /> Call</button>
                      <button onClick={() => d.promote(r.id)} disabled={d.pending[`promote:${r.id}`]}
                        className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-[12px] text-paper disabled:opacity-40"><ArrowUpCircle size={13} /> Give a seat</button>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ol>
          {!queue.length && <p className="px-5 py-12 text-center text-[15px] text-muted">The waitlist is empty. Every freed seat has been filled.</p>}
        </section>

        <section className="rounded-xl border border-line bg-panel p-5">
          <div className="text-[15px] font-medium">Seat moves</div>
          <ol className="relative mt-4 space-y-4 before:absolute before:bottom-1 before:left-[15px] before:top-1 before:w-px before:bg-line">
            <AnimatePresence initial={false}>
              {d.seatEvents.slice(0, 8).map((m) => {
                const Icon = m.type === 'seat_freed' ? UserMinus : m.type === 'waitlist_called' ? UserPlus : UserCheck;
                return (
                  <motion.li key={m.id} layout initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="relative flex gap-3">
                    <span className={cx('relative z-10 grid size-8 shrink-0 place-items-center rounded-full',
                      m.type === 'waitlist_called' ? 'bg-blue text-[#111]' : m.type === 'confirmed' ? 'bg-ink text-paper' : 'bg-paper text-muted')}><Icon size={14} /></span>
                    <div className="min-w-0 pt-1">
                      <div className="text-[14px]">
                        {m.type === 'seat_freed' && <>{name(m.fromRegistrantId)} gave up a seat</>}
                        {m.type === 'waitlist_called' && <>Seat offered to {name(m.toRegistrantId)}</>}
                        {m.type === 'confirmed' && <>{name(m.toRegistrantId)} confirmed</>}
                      </div>
                      <div className="mono text-[12px] text-muted">{fmtClock(m.at)}</div>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ol>
        </section>
      </div>
    </>
  );
}
