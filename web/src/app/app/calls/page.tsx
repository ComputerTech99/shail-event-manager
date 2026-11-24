'use client';
import { ChevronRight, PhoneCall, PhoneIncoming, PhoneMissed, RotateCcw, Timer } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { useState } from 'react';
import { Avatar, Chip, OutcomeBadge } from '@/components/dash/Bits';
import { PageHead } from '@/components/dash/Card';
import { DemoCallButton } from '@/components/dash/DemoCall';
import { Counter } from '@/components/ui';
import { BRAND } from '@/config/brand';
import { isRetryable, outcomeOf, type Outcome } from '@/data/normalize';
import { useData } from '@/data/store';
import type { Call } from '@/data/types';
import { cx } from '@/lib/cx';
import { fmtClock, fmtDur } from '@/lib/format';

type Filter = 'all' | 'live' | 'connected' | 'missed';
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All calls' }, { key: 'live', label: 'Live' }, { key: 'connected', label: 'Answered' }, { key: 'missed', label: 'Missed' },
];
const missed = (o: Outcome) => o === 'no_answer' || o === 'busy' || o === 'failed';

function answers(x: Record<string, unknown>): string[] {
  const intent = x.intent ?? x.attendance;
  return [
    intent === 'confirmed' ? 'Coming' : intent === 'maybe' ? 'Maybe' : intent === 'cancelled' || intent === 'declined' ? "Can't come" : null,
    x.team_size ? `Team of ${x.team_size}` : null,
    x.food_pref ? String(x.food_pref) : null,
    x.tshirt_size ? `Size ${x.tshirt_size}` : null,
  ].filter(Boolean) as string[];
}

export default function Calls() {
  const d = useData();
  const [f, setF] = useState<Filter>('all');
  const count = (k: Filter) => d.calls.filter((c) => k === 'all' || (k === 'missed' ? missed(outcomeOf(c)) : outcomeOf(c) === k)).length;
  const rows = d.calls.filter((c) => f === 'all' || (f === 'missed' ? missed(outcomeOf(c)) : outcomeOf(c) === f));
  const answered = count('connected');
  const talk = d.calls.reduce((a, c) => a + (outcomeOf(c) === 'connected' ? c.durationSec ?? 0 : 0), 0);

  const stats = [
    { label: 'Calls made', value: d.calls.length, icon: PhoneCall },
    { label: 'Answered', value: answered, icon: PhoneIncoming },
    { label: 'Missed, will retry', value: count('missed'), icon: PhoneMissed },
    { label: 'Avg answered call', value: answered ? Math.round(talk / answered) : 0, icon: Timer, fmt: (v: number) => fmtDur(v) },
  ];

  return (
    <>
      <PageHead title="Calls" hint={`Every call ${BRAND.agentName} has made, newest first. Open one to read the conversation.`} actions={<DemoCallButton />} />

      <div className="mb-4 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-line bg-panel p-4">
            <div className="flex items-center justify-between text-[13px] text-muted">{s.label}<s.icon size={16} /></div>
            <div className="mt-2 text-[28px] leading-none tracking-[-0.02em]">{s.fmt ? s.fmt(s.value) : <Counter value={s.value} />}</div>
          </div>
        ))}
      </div>

      <section className="overflow-hidden rounded-xl border border-line bg-panel">
        <div className="flex flex-wrap gap-1.5 border-b border-line p-3" role="tablist" aria-label="Filter calls">
          {FILTERS.map((x) => (
            <button key={x.key} role="tab" aria-selected={f === x.key} onClick={() => setF(x.key)}
              className={cx('inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] transition-colors', f === x.key ? 'bg-ink text-paper' : 'text-muted hover:bg-paper hover:text-ink')}>
              {x.label}<span className={cx('mono rounded-full px-1.5 text-[11px]', f === x.key ? 'bg-paper/20' : 'bg-paper')}>{count(x.key)}</span>
            </button>
          ))}
        </div>
        <ul>
          <AnimatePresence initial={false}>
            {rows.map((c: Call) => {
              const o = outcomeOf(c);
              const tags = answers(c.extractedData);
              return (
                <motion.li key={c.id} layout initial={{ opacity: 0, y: -8, backgroundColor: 'rgba(107,143,184,0.18)' }}
                  animate={{ opacity: 1, y: 0, backgroundColor: 'rgba(107,143,184,0)' }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}
                  className="border-b border-line last:border-b-0">
                  <div className="flex items-center gap-4 px-4 py-3 hover:bg-paper/70 sm:px-5">
                    <Avatar name={c.name} />
                    <Link href={`/app/calls/${c.id}`} className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-[15px]">{c.name}</span>
                        <OutcomeBadge outcome={o} />
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {tags.length ? tags.map((t) => <Chip key={t} tone={t === 'Coming' ? 'blue' : 'plain'}>{t}</Chip>)
                          : <span className="text-[13px] text-muted">{o === 'live' ? 'Talking now…' : missed(o) ? `${BRAND.agentName} will try again later` : 'No answers saved'}</span>}
                      </div>
                    </Link>
                    <div className="hidden text-right sm:block">
                      <div className="mono text-[13px]">{fmtClock(c.startedAt)}</div>
                      <div className="mono text-[12px] text-muted">{c.durationSec ? fmtDur(c.durationSec) : '—'}</div>
                    </div>
                    {isRetryable(c) ? (
                      <button onClick={() => d.retry(c)} disabled={d.pending[`call:${c.registrantId}`]}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[12px] hover:border-ink disabled:opacity-40">
                        <RotateCcw size={13} /> Retry
                      </button>
                    ) : (
                      <Link href={`/app/calls/${c.id}`} aria-label={`Open call with ${c.name}`} className="text-muted hover:text-ink"><ChevronRight size={18} /></Link>
                    )}
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
        {!rows.length && <p className="px-5 py-10 text-center text-[15px] text-muted">No calls here yet.</p>}
      </section>
    </>
  );
}
