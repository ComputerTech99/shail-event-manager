'use client';
import Link from 'next/link';
import { Button, Label } from '@/components/ui';
import { PageHead } from '@/components/dash/Card';
import { BRAND } from '@/config/brand';
import { inbox } from '@/data/selectors';
import { useData, useNow } from '@/data/store';
import { cx } from '@/lib/cx';
import { fmtClock, fmtSpan } from '@/lib/format';

export default function Inbox() {
  const d = useData();
  const now = useNow(30_000);
  if (!now) return null;
  const box = inbox(d.registrants, d.calls, now);
  return (
    <>
    <PageHead title="Inbox" hint={`Things that need a person: call backs that are due, requests ${BRAND.agentName} can't handle, and questions guests keep asking.`} />
    <div className="overflow-hidden rounded-xl border border-line grid bg-panel lg:grid-cols-3">
      <section className="p-4 sm:p-5 lg:rule-r">
        <h2 className="text-[17px]">Call backs due</h2>
        <Label>People who asked {BRAND.agentName} to ring later</Label>
        <ul className="mt-3">
          {box.callbacks.map((r) => {
            const late = (r.callbackTime ?? 0) < now;
            return (
              <li key={r.id} className="rule-t py-3">
                <div className="flex justify-between"><span>{r.name}</span>
                  <span className={cx('mono text-[12px]', late ? 'text-blue' : 'text-muted')}>{late ? `${fmtSpan(now - r.callbackTime!).toLowerCase()} late` : `at ${fmtClock(r.callbackTime!)}`}</span>
                </div>
                {r.notes && <p className="mt-0.5 text-[13px] text-muted">{r.notes}</p>}
                <Button tone="outline" className="mt-2 !h-7 !px-3 !text-[12px]" disabled={d.pending[`call:${r.id}`]} onClick={() => d.callNow(r.id)}>Call now</Button>
              </li>
            );
          })}
        </ul>
        {!box.callbacks.length && <p className="mt-3 text-[14px] text-muted">No call backs in the next three hours.</p>}
      </section>
      <section className="rule-t p-4 sm:p-5 lg:rule-r lg:border-t-0">
        <h2 className="text-[17px]">Needs an organiser</h2>
        <Label>Things {BRAND.agentName} can&apos;t answer herself</Label>
        <ul className="mt-3">
          {box.escalations.map((c) => (
            <li key={c.id} className="rule-t py-3">
              <div className="flex justify-between"><Link href={`/app/calls/${c.id}`} className="hover:underline">{c.name}</Link><span className="mono text-[12px] text-muted">{fmtClock(c.startedAt)}</span></div>
              <p className="mt-0.5 text-[14px]">{String(c.extractedData.escalation)}</p>
            </li>
          ))}
        </ul>
        {!box.escalations.length && <p className="mt-3 text-[14px] text-muted">Nothing waiting on you.</p>}
      </section>
      <section className="rule-t p-4 sm:p-5 lg:border-t-0">
        <h2 className="text-[17px]">Questions callers asked</h2>
        <Label>Most asked first. Add the answers to the event details.</Label>
        <ul className="mt-3">
          {box.questions.map((q) => (
            <li key={q.question} className="grid grid-cols-[2rem_1fr] rule-t py-3">
              <span className="mono text-[18px] tnum">{q.count}</span>
              <div><p className="text-[15px]">{q.question}</p><p className="mono mt-0.5 text-[11px] text-muted">{q.names.slice(0, 3).join(', ')}{q.names.length > 3 ? ` +${q.names.length - 3}` : ''}</p></div>
            </li>
          ))}
        </ul>
        {!box.questions.length && <p className="mt-3 text-[14px] text-muted">No questions yet.</p>}
      </section>
    </div>
    </>
  );
}
