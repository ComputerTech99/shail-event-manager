'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense } from 'react';
import { CallLog, parseTranscript } from '@/components/CallLog';
import { Button, Label, Pill } from '@/components/ui';
import { BRAND } from '@/config/brand';
import { isRetryable, outcomeOf } from '@/data/normalize';
import { useData } from '@/data/store';
import { fmtClock, fmtDur, maskPhone } from '@/lib/format';

const FIELDS: [string, string][] = [
  ['intent', 'Attending'], ['attendance', 'Attending'], ['team_name', 'Team'], ['team_size', 'Team size'], ['food_pref', 'Food'],
  ['tshirt_size', 'T-shirt'], ['callback_time', 'Call back'], ['reason', 'Reason'], ['language', 'Language'],
];

export default function CallDetailPage() {
  return (
    <Suspense fallback={<p className="mono py-10 text-[13px] text-muted">Opening the call…</p>}>
      <CallDetail />
    </Suspense>
  );
}

function CallDetail() {
  const { id } = useParams<{ id: string }>();
  const d = useData();
  const c = d.calls.find((x) => x.id === id);
  if (!c) {
    return (
      <div className="overflow-hidden rounded-xl border border-line bg-panel p-6">
        <p className="text-[15px]">This call isn&apos;t in the list. It may belong to an earlier demo run.</p>
        <Link href="/app/calls" className="mt-3 inline-block text-[14px] underline underline-offset-4">Back to all calls</Link>
      </div>
    );
  }
  const r = d.registrants.find((x) => x.id === c.registrantId);
  const o = outcomeOf(c);
  const turns = parseTranscript(c.transcript, c.durationSec, c.extractedData);
  const first = c.name.split(' ')[0];
  const extracted = FIELDS.filter(([k]) => c.extractedData[k] != null && c.extractedData[k] !== '');
  const questions = c.extractedData.caller_questions;
  const status = o === 'live' ? 'live' : o === 'connected' ? 'completed' : o.replace('_', ' ');

  return (
    <div className="overflow-hidden rounded-xl border border-line grid bg-panel lg:grid-cols-[3fr_1.2fr]">
      <section className="min-w-0 lg:rule-r">
        <div className="mono flex flex-wrap justify-between gap-2 rule-b px-4 py-3 text-[12px]">
          <span>Call log #{c.id.slice(-4).toUpperCase()} · {c.name.toUpperCase()}</span>
          <span className="text-muted">{fmtDur(c.durationSec)} · {status}</span>
        </div>
        {turns.length ? (
          <CallLog turns={turns} agentName={BRAND.agentName} callerName={first} live={o === 'live'} />
        ) : (
          <p className="px-4 py-8 text-[15px] text-muted">
            {o === 'live' ? `Ringing ${first}…` : `${first} didn't pick up, so there's no transcript.`}
          </p>
        )}
        <div className="mono flex justify-between rule-t px-4 py-3 text-[12px] text-muted">
          <Link href="/app/calls" className="hover:text-ink">← All calls</Link>
          <span>Started {fmtClock(c.startedAt)}</span>
        </div>
      </section>
      <aside className="rule-t p-4 sm:p-5 lg:border-t-0">
        <Label>Guest</Label>
        <p className="mt-1 text-[20px]">{c.name}</p>
        {r && <p className="mono mt-1 text-[12px] text-muted">{maskPhone(r.phone)} · {r.status}{r.waitlistRank ? ` · waitlist #${r.waitlistRank}` : ''}</p>}
        <Label className="mt-6">What {BRAND.agentName} saved</Label>
        {extracted.length ? (
          <dl className="mt-2 text-[14px]">
            {extracted.map(([k, label]) => (
              <div key={k} className="flex justify-between gap-4 rule-b py-1.5">
                <dt className="text-muted">{label}</dt><dd className="mono text-right">{String(c.extractedData[k])}</dd>
              </div>
            ))}
          </dl>
        ) : <p className="mt-2 text-[14px] text-muted">Nothing yet.</p>}
        {Array.isArray(questions) && questions.length > 0 && (
          <>
            <Label className="mt-6">Questions asked</Label>
            <ul className="mt-2 space-y-1.5 text-[14px]">{questions.map((q) => <li key={String(q)}>“{String(q)}”</li>)}</ul>
          </>
        )}
        {typeof c.extractedData.escalation === 'string' && (
          <div className="mt-6 bg-blue p-3 text-[14px] text-[#111]"><Pill tone="ink" className="mb-2 !bg-[#111] !text-[#f4f4f1]">Needs an organiser</Pill><p>{c.extractedData.escalation}</p></div>
        )}
        <div className="mt-6 flex flex-wrap gap-2">
          {isRetryable(c) && <Button disabled={d.pending[`call:${c.registrantId}`]} onClick={() => d.retry(c)}>Retry call</Button>}
          {o !== 'live' && !isRetryable(c) && <Button tone="outline" disabled={d.pending[`call:${c.registrantId}`]} onClick={() => d.callNow(c.registrantId)}>Call again</Button>}
        </div>
      </aside>
    </div>
  );
}
