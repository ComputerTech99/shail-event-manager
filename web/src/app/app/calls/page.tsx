'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Button, Label } from '@/components/ui';
import { shortName } from '@/data/board';
import { isRetryable, outcomeOf, type Outcome } from '@/data/normalize';
import { useData } from '@/data/store';
import { cx } from '@/lib/cx';
import { fmtClock, fmtDur } from '@/lib/format';

const FILTERS: { key: 'all' | Outcome | 'missed'; label: string }[] = [
  { key: 'all', label: 'All' }, { key: 'live', label: 'Live' }, { key: 'connected', label: 'Answered' }, { key: 'missed', label: 'Missed' },
];
const OUTCOME: Record<Outcome, string> = { live: 'On the line', connected: 'Answered', no_answer: 'No answer', busy: 'Busy', failed: 'Failed' };

function answers(x: Record<string, unknown>) {
  const intent = x.intent ?? x.attendance;
  return [intent === 'cancelled' ? 'declined' : intent, x.team_size && `team of ${x.team_size}`, x.food_pref, x.tshirt_size].filter(Boolean).join(' · ');
}

export default function Calls() {
  const d = useData();
  const [f, setF] = useState<(typeof FILTERS)[number]['key']>('all');
  const rows = d.calls.filter((c) => {
    const o = outcomeOf(c);
    return f === 'all' || (f === 'missed' ? ['no_answer', 'busy', 'failed'].includes(o) : o === f);
  });
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-panel">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <div>
          <h1 className="text-[22px] tracking-[-0.02em]">Calls</h1>
          <Label>{d.calls.length} calls · {d.calls.filter((c) => outcomeOf(c) === 'connected').length} answered</Label>
        </div>
        <div className="flex gap-1" role="tablist" aria-label="Filter calls">
          {FILTERS.map((x) => (
            <button key={x.key} role="tab" aria-selected={f === x.key} onClick={() => setF(x.key)}
              className={cx('rounded-pill px-3 py-1 text-[13px]', f === x.key ? 'bg-ink text-paper' : 'text-muted hover:text-ink')}>
              {x.label}
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-[14px]">
          <thead className="mono text-[11px] text-muted">
            <tr className="rule-t rule-b">
              <th className="px-4 py-2 font-normal sm:px-5">Time</th><th className="font-normal">Guest</th><th className="font-normal">Outcome</th>
              <th className="font-normal">Length</th><th className="font-normal">Answers</th><th className="w-28" />
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const o = outcomeOf(c);
              return (
                <tr key={c.id} className="rule-b hover:bg-paper">
                  <td className="mono px-4 py-2.5 text-[13px] text-muted sm:px-5">{fmtClock(c.startedAt)}</td>
                  <td><Link href={`/app/calls/${c.id}`} className="underline-offset-4 hover:underline">{shortName(c.name)}</Link></td>
                  <td className={cx('mono text-[13px]', o === 'live' ? 'text-ink' : o === 'connected' ? '' : 'text-muted')}>
                    {o === 'live' && <span className="mr-1.5 inline-block size-1.5 animate-pulse rounded-full bg-blue align-middle" />}{OUTCOME[o]}
                  </td>
                  <td className="mono text-[13px]">{c.durationSec ? fmtDur(c.durationSec) : '—'}</td>
                  <td className="mono max-w-[260px] truncate text-[13px]">{answers(c.extractedData) || <span className="text-faint">—</span>}</td>
                  <td className="pr-4 text-right sm:pr-5">
                    {isRetryable(c) && (
                      <Button tone="outline" className="!h-7 !px-3 !text-[12px]" disabled={d.pending[`call:${c.registrantId}`]} onClick={() => d.retry(c)}>Retry</Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && <p className="px-5 py-8 text-[14px] text-muted">No calls match this filter yet.</p>}
      </div>
    </div>
  );
}
