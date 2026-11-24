'use client';
import { ArrowRight, Armchair, CheckCircle2, Download, Inbox as InboxIcon, ListOrdered, PhoneCall, PhoneMissed, PhoneOff, Shirt, UserMinus, UserPlus, Utensils } from 'lucide-react';
import Link from 'next/link';
import { parseTranscript } from '@/components/CallLog';
import { Card, CardHeader, PageHead, Progress } from '@/components/dash/Card';
import { Waveform } from '@/components/live/Motion';
import { SeatGrid, useSeats } from '@/components/SeatGrid';
import { Counter } from '@/components/ui';
import { BRAND } from '@/config/brand';
import { boardStats, dropoutReasons, shortName } from '@/data/board';
import { outcomeOf } from '@/data/normalize';
import { callStats, headcountCsv, inbox, tally } from '@/data/selectors';
import { useData, useEvent, useNow } from '@/data/store';
import type { Call, SeatEvent } from '@/data/types';
import { cx } from '@/lib/cx';
import { fmtClock, fmtDur } from '@/lib/format';

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const FOOD: Record<string, string> = { veg: 'Veg', 'non-veg': 'Non-veg', jain: 'Jain', vegan: 'Vegan' };

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  URL.revokeObjectURL(url);
}

function greeting(now: number) {
  const h = Number(new Date(now).toLocaleString('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }));
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

/** One plain-English line per call or seat move, newest first. */
function activity(calls: Call[], seatEvents: SeatEvent[], nameOf: (id: string | null) => string) {
  const rows: { at: number; icon: typeof PhoneCall; tone: string; text: string; href?: string }[] = [];
  for (const c of calls.slice(0, 14)) {
    const o = outcomeOf(c);
    const x = c.extractedData;
    const n = shortName(c.name);
    const href = `/app/calls/${c.id}`;
    if (o === 'live') rows.push({ at: c.startedAt, icon: PhoneCall, tone: 'text-blue', text: `${BRAND.agentName} is talking to ${n}`, href });
    else if (o !== 'connected') rows.push({ at: c.startedAt, icon: PhoneMissed, tone: 'text-muted', text: `${n} didn't pick up. ${BRAND.agentName} will try again later.`, href });
    else if (x.intent === 'confirmed') rows.push({ at: c.startedAt, icon: CheckCircle2, tone: 'text-ink', text: `${n} confirmed${x.food_pref ? `, ${x.food_pref}` : ''}${x.tshirt_size ? `, size ${x.tshirt_size}` : ''}`, href });
    else if (x.intent === 'maybe') rows.push({ at: c.startedAt, icon: PhoneOff, tone: 'text-muted', text: `${n} isn't sure yet. A call back is booked.`, href });
    else rows.push({ at: c.startedAt, icon: UserMinus, tone: 'text-muted', text: `${n} can't make it${x.reason ? ` (${String(x.reason).replace(/\.$/, '').toLowerCase()})` : ''}`, href });
  }
  for (const e of seatEvents.slice(0, 6)) {
    if (e.type === 'waitlist_called') rows.push({ at: e.at, icon: UserPlus, tone: 'text-blue', text: `${shortName(nameOf(e.toRegistrantId))} was offered a freed seat from the waitlist` });
  }
  return rows.sort((a, b) => b.at - a.at).slice(0, 9);
}

export default function Overview() {
  const d = useData();
  const ev = useEvent();
  const now = useNow(1000);
  const s = boardStats(d.registrants, d.calls);
  const cs = now ? callStats(d.calls, now) : null;
  const box = now ? inbox(d.registrants, d.calls, now) : null;
  const seats = useSeats(d.registrants, d.seatEvents, ev.capacity);
  const held = seats.filter((x) => x !== 'empty').length;
  const confirmed = d.registrants.filter((r) => r.status === 'confirmed');
  const food = tally(confirmed, 'foodPref', ['veg', 'non-veg', 'jain', 'vegan']).filter((f) => f.key !== 'unknown');
  const shirts = SIZES.map((sz) => ({ sz, n: confirmed.filter((r) => r.tshirtSize === sz).length }));
  const maxShirt = Math.max(1, ...shirts.map((x) => x.n));
  const reasons = dropoutReasons(d.registrants, d.calls);
  const live = d.calls.find((c) => outcomeOf(c) === 'live');
  const liveTurns = live ? parseTranscript(live.transcript, live.durationSec, live.extractedData).slice(-3) : [];
  const nextUp = d.registrants.filter((r) => r.status === 'waitlist').sort((a, b) => (a.waitlistRank ?? 99) - (b.waitlistRank ?? 99)).slice(0, 3);
  const nameOf = (id: string | null) => d.registrants.find((r) => r.id === id)?.name ?? '';
  const feed = activity(d.calls, d.seatEvents, nameOf);
  const open = Math.max(0, ev.capacity - held);

  const kpis = [
    { label: 'Confirmed', icon: CheckCircle2, value: s.confirmed, sub: `of ${ev.capacity} seats`, bar: [s.confirmed, ev.capacity] as const, href: '/app/calls' },
    { label: 'On the waitlist', icon: ListOrdered, value: s.waitlisted, sub: open ? `${open} seat${open > 1 ? 's' : ''} open for them` : 'No open seats right now', href: '/app/waitlist', blue: true },
    { label: 'Calls today', icon: PhoneCall, value: cs?.today ?? 0, sub: `${cs?.connectRate ?? 0}% picked up`, bar: [cs?.connectRate ?? 0, 100] as const, href: '/app/calls' },
    { label: 'Needs you', icon: InboxIcon, value: box?.total ?? 0, sub: 'call backs, questions, requests', href: '/app/inbox' },
  ];

  return (
    <>
      <PageHead
        title={now ? `${greeting(now)}, organiser` : 'Welcome back'}
        hint={<>{BRAND.agentName} has confirmed <b className="font-medium text-ink">{s.confirmed} of {ev.capacity}</b> seats for {ev.name}. {s.waitlisted} people are waiting for a seat and {s.unreachable} haven&apos;t picked up yet.</>}
        actions={
          <>
            <button onClick={() => download(`${ev.name.replace(/\W+/g, '-').toLowerCase()}-confirmed.csv`, headcountCsv(confirmed))}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-panel px-4 text-[14px] hover:border-ink"><Download size={15} /> Export for vendors</button>
            <Link href="/app/setup" className="inline-flex h-9 items-center gap-2 rounded-full bg-ink px-4 text-[14px] text-paper hover:bg-ink/85">New event</Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {kpis.map((k) => (
          <Link key={k.label} href={k.href} className={cx('rounded-xl border p-5 transition-colors', k.blue ? 'border-blue bg-blue text-[#111]' : 'border-line bg-panel hover:border-ink')}>
            <div className="flex items-center justify-between">
              <span className={cx('text-[14px]', !k.blue && 'text-muted')}>{k.label}</span>
              <k.icon size={17} className={k.blue ? '' : 'text-muted'} />
            </div>
            <Counter value={k.value} className="mt-3 block text-[clamp(2.2rem,3.6vw,2.8rem)] leading-none tracking-[-0.03em]" />
            <div className={cx('mt-2 text-[13px]', k.blue ? 'opacity-80' : 'text-muted')}>{k.sub}</div>
            {k.bar && <div className="mt-3"><Progress value={k.bar[0]} max={k.bar[1]} /></div>}
          </Link>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Card className="flex flex-col">
          <CardHeader icon={Armchair} title="Seat map" hint={`Each dot is one seat. It changes as ${BRAND.agentName} confirms people and refills dropped seats.`}
            action={<span className="mono text-[14px]"><Counter value={held} /> / {ev.capacity}</span>} />
          <div className="p-5">
            <SeatGrid seats={seats} cols={ev.capacity <= 40 ? 10 : 20} size={ev.capacity <= 40 ? 22 : 12} gap={ev.capacity <= 40 ? 12 : 6} />
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-muted">
              <span className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-ink" />Confirmed</span>
              <span className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-blue" />Came from the waitlist</span>
              <span className="flex items-center gap-2"><span className="size-2.5 rounded-full border border-ink" />Holding, not confirmed yet</span>
              <span className="flex items-center gap-2"><span className="size-2.5 rounded-full border border-line" />Empty</span>
            </div>
          </div>
          <div className="mt-auto grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-4">
            {[
              { k: 'Confirmed', v: seats.filter((x) => x === 'confirmed').length },
              { k: 'From the waitlist', v: seats.filter((x) => x === 'promoted').length },
              { k: 'Holding', v: seats.filter((x) => x === 'pending').length },
              { k: 'Empty right now', v: ev.capacity - held },
            ].map((x) => (
              <div key={x.k} className="bg-panel px-5 py-4">
                <div className="text-[12px] text-muted">{x.k}</div>
                <Counter value={x.v} className="mt-1 block text-[24px] leading-none tracking-[-0.02em]" />
              </div>
            ))}
          </div>
          <div className="border-t border-line px-5 py-4">
            <div className="text-[13px] text-muted">Latest seat moves</div>
            <ul className="mt-2 space-y-1.5 text-[14px]">
              {d.seatEvents.slice(0, 3).map((e) => (
                <li key={e.id} className="flex justify-between gap-3">
                  <span className={e.type === 'waitlist_called' ? 'text-blue' : ''}>
                    {e.type === 'seat_freed' && `${shortName(nameOf(e.fromRegistrantId))} gave up a seat`}
                    {e.type === 'waitlist_called' && `${shortName(nameOf(e.toRegistrantId))} offered a seat from the waitlist`}
                    {e.type === 'confirmed' && `${shortName(nameOf(e.toRegistrantId))} took their seat`}
                  </span>
                  <span className="mono text-[12px] text-muted">{fmtClock(e.at)}</span>
                </li>
              ))}
              {!d.seatEvents.length && <li className="text-muted">No seat moves yet.</li>}
            </ul>
          </div>
        </Card>

        <Card className="flex flex-col overflow-hidden">
          <CardHeader icon={PhoneCall} title={`${BRAND.agentName} right now`} hint="Calls run two at a time, between 10 am and 8 pm." />
          <div className="m-5 flex-1 rounded-xl bg-ink p-5 text-paper">
            {live ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate text-[18px]">{live.name}</div>
                    <div className="mono text-[12px] opacity-60">{live.durationSec ? `On the line · ${fmtDur(live.durationSec)}` : 'Ringing…'}</div>
                  </div>
                  <Waveform bars={16} className="!h-8 text-blue" />
                </div>
                <ul className="mt-4 space-y-2 text-[14px]">
                  {liveTurns.map((t, i) => (
                    <li key={i} className={t.who === 'agent' ? '' : 'opacity-70'}>
                      <span className="mono mr-2 text-[11px] opacity-60">{t.who === 'agent' ? BRAND.agentName : shortName(live.name)}</span>{t.text}
                    </li>
                  ))}
                  {!liveTurns.length && <li className="opacity-60">Waiting for them to pick up…</li>}
                </ul>
                <Link href={`/app/calls/${live.id}`} className="mt-4 inline-flex items-center gap-1 text-[13px] text-blue">Open the live call <ArrowRight size={14} /></Link>
              </>
            ) : <p className="text-[15px] opacity-70">Between calls. The next one starts in a few seconds.</p>}
          </div>
          <div className="px-5 pb-5">
            <div className="text-[13px] text-muted">Next from the waitlist</div>
            <ul className="mt-2 space-y-1.5">
              {nextUp.map((r) => (
                <li key={r.id} className="flex items-center justify-between text-[14px]">
                  <span><span className="mono mr-2 text-[12px] text-muted">#{r.waitlistRank}</span>{r.name}</span>
                  <span className="text-[12px] text-muted">{r.teamName ?? ''}</span>
                </li>
              ))}
              {!nextUp.length && <li className="text-[14px] text-muted">Nobody is waiting.</li>}
            </ul>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader icon={CheckCircle2} title="What's happened" hint="Every call and seat move, in plain words."
            action={<Link href="/app/calls" className="text-[13px] text-muted hover:text-ink">All calls</Link>} />
          <ul className="mt-3 px-2 pb-3">
            {feed.map((f, i) => {
              const body = (
                <>
                  <f.icon size={17} className={cx('mt-0.5 shrink-0', f.tone)} />
                  <span className="flex-1 text-[14px]">{f.text}</span>
                  <span className="mono text-[12px] text-muted">{fmtClock(f.at)}</span>
                </>
              );
              return (
                <li key={i}>
                  {f.href
                    ? <Link href={f.href} className="flex items-start gap-3 rounded-lg px-3 py-2.5 hover:bg-paper">{body}</Link>
                    : <div className="flex items-start gap-3 px-3 py-2.5">{body}</div>}
                </li>
              );
            })}
          </ul>
        </Card>

        <div className="grid content-start gap-4">
          <Card>
            <CardHeader icon={Utensils} title="Food" hint={`For ${confirmed.length} confirmed guests`} />
            <ul className="space-y-3 px-5 pb-5 pt-4">
              {food.map((f) => (
                <li key={f.key}>
                  <div className="flex justify-between text-[14px]"><span>{FOOD[f.key] ?? f.key}</span><span className="mono">{f.count}</span></div>
                  <div className="mt-1.5"><Progress value={f.count} max={confirmed.length || 1} /></div>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <CardHeader icon={Shirt} title="T-shirt sizes" hint="Ready to send to the vendor" />
            <div className="flex h-[120px] items-end gap-2 px-5 pb-5 pt-4">
              {shirts.map((x) => (
                <div key={x.sz} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="mono text-[12px]">{x.n}</span>
                  <div className="w-full rounded-md bg-blue transition-[height] duration-700" style={{ height: `${Math.max(4, (x.n / maxShirt) * 60)}px` }} />
                  <span className="mono text-[11px] text-muted">{x.sz}</span>
                </div>
              ))}
            </div>
          </Card>
          {reasons.length > 0 && (
            <Card>
              <CardHeader icon={UserMinus} title="Why people dropped out" />
              <ul className="space-y-2 px-5 pb-5 pt-4 text-[14px]">
                {reasons.map((r) => <li key={r.reason} className="flex justify-between"><span>{r.reason}</span><span className="mono">{r.count}</span></li>)}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
