'use client';
import { AlarmClock, MessageCircleQuestion, Phone, ShieldAlert, type LucideIcon } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Avatar } from '@/components/dash/Bits';
import { PageHead } from '@/components/dash/Card';
import { BRAND } from '@/config/brand';
import { inbox } from '@/data/selectors';
import { useData, useNow } from '@/data/store';
import { cx } from '@/lib/cx';
import { fmtClock, fmtSpan } from '@/lib/format';

function Column({ icon: Icon, title, hint, count, tone, children, empty }: {
  icon: LucideIcon; title: string; hint: string; count: number; tone: string; children: ReactNode; empty: string;
}) {
  return (
    <section className="flex flex-col rounded-xl border border-line bg-panel">
      <div className="flex items-start gap-3 p-5">
        <span className={cx('grid size-10 shrink-0 place-items-center rounded-lg', tone)}><Icon size={18} /></span>
        <div className="flex-1">
          <div className="flex items-center justify-between"><h2 className="text-[16px] font-medium">{title}</h2><span className="mono rounded-full bg-paper px-2 text-[12px]">{count}</span></div>
          <p className="mt-0.5 text-[13px] text-muted">{hint}</p>
        </div>
      </div>
      <ul className="flex-1 space-y-2 px-3 pb-3">
        <AnimatePresence initial={false}>{children}</AnimatePresence>
        {!count && <li className="rounded-lg bg-paper px-4 py-6 text-center text-[14px] text-muted">{empty}</li>}
      </ul>
    </section>
  );
}

const item = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 } };

export default function Inbox() {
  const d = useData();
  const now = useNow(30_000);
  if (!now) return null;
  const box = inbox(d.registrants, d.calls, now);
  return (
    <>
      <PageHead title="Inbox" hint={`Things that need a person: call backs that are due, requests ${BRAND.agentName} can't handle, and questions guests keep asking.`} />
      <div className="grid gap-4 xl:grid-cols-3">
        <Column icon={AlarmClock} title="Call backs due" hint={`People who asked ${BRAND.agentName} to ring later`} count={box.callbacks.length} tone="bg-blue/15 text-blue" empty="No call backs in the next three hours.">
          {box.callbacks.map((r) => {
            const late = (r.callbackTime ?? 0) < now;
            return (
              <motion.li key={r.id} layout {...item} className="rounded-lg border border-line p-3">
                <div className="flex items-center gap-3">
                  <Avatar name={r.name} size={32} />
                  <span className="flex-1 truncate text-[14px]">{r.name}</span>
                  <span className={cx('rounded-full px-2 py-0.5 text-[12px]', late ? 'bg-blue text-[#111]' : 'bg-paper text-muted')}>
                    {late ? `${fmtSpan(now - r.callbackTime!).toLowerCase()} late` : `at ${fmtClock(r.callbackTime!)}`}
                  </span>
                </div>
                {r.notes && <p className="mt-2 text-[13px] text-muted">{r.notes}</p>}
                <button onClick={() => d.callNow(r.id)} disabled={d.pending[`call:${r.id}`]}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-[12px] text-paper disabled:opacity-40"><Phone size={12} /> Call now</button>
              </motion.li>
            );
          })}
        </Column>

        <Column icon={ShieldAlert} title="Needs an organiser" hint={`Requests ${BRAND.agentName} handed to you`} count={box.escalations.length} tone="bg-ink text-paper" empty="Nothing waiting on you.">
          {box.escalations.map((c) => (
            <motion.li key={c.id} layout {...item}>
              <Link href={`/app/calls/${c.id}`} className="block rounded-lg border border-line p-3 hover:border-ink">
                <div className="flex items-center gap-3">
                  <Avatar name={c.name} size={32} /><span className="flex-1 truncate text-[14px]">{c.name}</span>
                  <span className="mono text-[12px] text-muted">{fmtClock(c.startedAt)}</span>
                </div>
                <p className="mt-2 text-[14px]">{String(c.extractedData.escalation)}</p>
              </Link>
            </motion.li>
          ))}
        </Column>

        <Column icon={MessageCircleQuestion} title="Questions guests asked" hint="Most asked first. Add the answers to the event facts." count={box.questions.length} tone="bg-paper text-ink" empty="No questions yet.">
          {box.questions.map((q) => (
            <motion.li key={q.question} layout {...item} className="flex gap-3 rounded-lg border border-line p-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-blue/15 text-[13px] font-medium text-blue">{q.count}</span>
              <div className="min-w-0">
                <p className="text-[14px]">{q.question}</p>
                <p className="mt-1 truncate text-[12px] text-muted">{q.names.slice(0, 3).join(', ')}{q.names.length > 3 ? ` +${q.names.length - 3}` : ''}</p>
              </div>
            </motion.li>
          ))}
        </Column>
      </div>
    </>
  );
}
