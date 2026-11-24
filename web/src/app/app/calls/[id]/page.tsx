'use client';
import { ArrowLeft, Clock, Languages, MessageCircleQuestion, Phone, RotateCcw, ShieldAlert } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense } from 'react';
import { parseTranscript } from '@/components/CallLog';
import { Avatar, OutcomeBadge } from '@/components/dash/Bits';
import { Waveform } from '@/components/live/Motion';
import { BRAND } from '@/config/brand';
import { isRetryable, outcomeOf } from '@/data/normalize';
import { useData } from '@/data/store';
import { cx } from '@/lib/cx';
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
      <div className="rounded-xl border border-line bg-panel p-8 text-center">
        <p className="text-[16px]">This call isn&apos;t in the list. It may belong to an earlier demo run.</p>
        <Link href="/app/calls" className="mt-4 inline-flex items-center gap-1.5 text-[14px] text-muted hover:text-ink"><ArrowLeft size={15} /> All calls</Link>
      </div>
    );
  }
  const r = d.registrants.find((x) => x.id === c.registrantId);
  const o = outcomeOf(c);
  const turns = parseTranscript(c.transcript, c.durationSec, c.extractedData);
  const first = c.name.split(' ')[0];
  const extracted = FIELDS.filter(([k]) => c.extractedData[k] != null && c.extractedData[k] !== '');
  const questions = Array.isArray(c.extractedData.caller_questions) ? (c.extractedData.caller_questions as unknown[]) : [];
  const hindi = turns.filter((t) => t.lang === 'HI').length;

  return (
    <>
      <Link href="/app/calls" className="mb-4 inline-flex items-center gap-1.5 text-[14px] text-muted hover:text-ink"><ArrowLeft size={15} /> All calls</Link>

      <div className="mb-4 flex flex-wrap items-center gap-4 rounded-xl border border-line bg-panel p-5">
        <Avatar name={c.name} size={52} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[24px] font-medium tracking-[-0.02em]">{c.name}</h1>
            <OutcomeBadge outcome={o} />
          </div>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
            {r && <span className="flex items-center gap-1.5"><Phone size={13} />{maskPhone(r.phone)}</span>}
            <span className="flex items-center gap-1.5"><Clock size={13} />{fmtClock(c.startedAt)} · {fmtDur(c.durationSec)}</span>
            {turns.length > 0 && <span className="flex items-center gap-1.5"><Languages size={13} />{hindi ? `${hindi} of ${turns.length} turns in Hindi` : 'English'}</span>}
          </div>
        </div>
        {o === 'live' && <Waveform bars={18} className="!h-10 text-blue" />}
        {isRetryable(c) && (
          <button onClick={() => d.retry(c)} disabled={d.pending[`call:${c.registrantId}`]} className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-[14px] text-paper disabled:opacity-40">
            <RotateCcw size={15} /> Retry call
          </button>
        )}
        {o === 'connected' && (
          <button onClick={() => d.callNow(c.registrantId)} disabled={d.pending[`call:${c.registrantId}`]} className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-[14px] hover:border-ink disabled:opacity-40">
            <Phone size={15} /> Call again
          </button>
        )}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <section className="rounded-xl border border-line bg-panel p-4 sm:p-6">
          <div className="mb-4 text-[15px] font-medium">Conversation</div>
          {turns.length ? (
            <ul className="space-y-3">
              <AnimatePresence initial={false}>
                {turns.map((t, i) => {
                  const me = t.who === 'agent';
                  return (
                    <motion.li key={i} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                      className={cx('flex items-end gap-2.5', !me && 'flex-row-reverse')}>
                      {me ? <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-[12px] text-paper">S</span> : <Avatar name={c.name} size={32} />}
                      <div className={cx('max-w-[78%]', !me && 'text-right')}>
                        <div className={cx('inline-block rounded-2xl px-4 py-2.5 text-left text-[15px] leading-snug',
                          me ? 'rounded-bl-sm bg-paper' : 'rounded-br-sm bg-ink text-paper')}>{t.text}</div>
                        <div className={cx('mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted', !me && 'justify-end')}>
                          <span className="mono">{fmtDur(t.at)}</span><span>·</span><span>{me ? BRAND.agentName : first}</span>
                          <span className="mono rounded border border-line px-1">{t.lang}</span>
                          {t.tags.map((tag) => <span key={tag} className="rounded-full bg-blue/15 px-2 py-0.5 text-blue">{tag}</span>)}
                        </div>
                      </div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
              {o === 'live' && <li className="flex items-center gap-2 pl-10 text-[13px] text-muted"><span className="size-1.5 animate-pulse rounded-full bg-blue" />{BRAND.agentName} is listening…</li>}
            </ul>
          ) : (
            <p className="py-10 text-center text-[15px] text-muted">{o === 'live' ? `Ringing ${first}…` : `${first} didn't pick up, so there's no conversation yet.`}</p>
          )}
        </section>

        <aside className="space-y-4">
          <section className="rounded-xl border border-line bg-panel p-5">
            <div className="text-[15px] font-medium">What {BRAND.agentName} saved</div>
            {extracted.length ? (
              <dl className="mt-3 grid grid-cols-2 gap-2">
                {extracted.map(([k, label]) => (
                  <div key={k} className="rounded-lg bg-paper px-3 py-2">
                    <dt className="text-[11px] text-muted">{label}</dt>
                    <dd className="truncate text-[15px]">{String(c.extractedData[k])}</dd>
                  </div>
                ))}
              </dl>
            ) : <p className="mt-2 text-[14px] text-muted">Nothing saved yet.</p>}
          </section>
          {questions.length > 0 && (
            <section className="rounded-xl border border-line bg-panel p-5">
              <div className="flex items-center gap-2 text-[15px] font-medium"><MessageCircleQuestion size={16} className="text-blue" />Questions asked</div>
              <ul className="mt-3 space-y-2 text-[14px]">{questions.map((q) => <li key={String(q)} className="rounded-lg bg-paper px-3 py-2">“{String(q)}”</li>)}</ul>
            </section>
          )}
          {typeof c.extractedData.escalation === 'string' && (
            <section className="rounded-xl bg-blue p-5 text-[#111]">
              <div className="flex items-center gap-2 text-[15px] font-medium"><ShieldAlert size={16} />Needs an organiser</div>
              <p className="mt-2 text-[14px]">{c.extractedData.escalation}</p>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
