'use client';
import Link from 'next/link';
import { SeatGrid, useSeats } from '@/components/SeatGrid';
import { Bar, Counter } from '@/components/ui';
import { boardStats, dropoutReasons, feedLines } from '@/data/board';
import { headcountCsv, tally } from '@/data/selectors';
import { useData, useEvent } from '@/data/store';
import { cx } from '@/lib/cx';
import { fmtClock } from '@/lib/format';

const FOOD_LABEL: Record<string, string> = { veg: 'Veg', 'non-veg': 'Non-veg', jain: 'Jain', vegan: 'Vegan' };
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}

export default function Overview() {
  const d = useData();
  const ev = useEvent();
  const stats = boardStats(d.registrants, d.calls);
  const seats = useSeats(d.registrants, d.seatEvents, ev.capacity);
  const filled = seats.filter((s) => s === 'confirmed' || s === 'promoted').length;
  const confirmed = d.registrants.filter((r) => r.status === 'confirmed');
  const food = tally(confirmed, 'foodPref', ['veg', 'non-veg', 'jain', 'vegan']).filter((f) => f.key !== 'unknown');
  const shirts = tally(confirmed, 'tshirtSize', SIZES);
  const reasons = dropoutReasons(d.registrants, d.calls);
  const feed = feedLines(d.calls, d.registrants, d.seatEvents, 9);
  const cols = ev.capacity <= 40 ? 10 : ev.capacity <= 120 ? 15 : 25;

  const tiles = [
    { label: 'Confirmed', value: stats.confirmed, cls: '' },
    { label: 'Declined', value: stats.declined, cls: 'text-faint' },
    { label: 'Unreachable', value: stats.unreachable, cls: 'text-faint' },
    { label: 'Waitlisted', value: stats.waitlisted, cls: '!bg-blue !text-[#111]', href: '/app/waitlist' },
  ];

  return (
    <div className="frame bg-panel">
      {/* Stat row */}
      <div className="grid grid-cols-2 gap-px bg-line lg:grid-cols-4">
        {tiles.map((t) => {
          const body = (
            <>
              <div className="text-[14px]">{t.label}</div>
              <Counter value={t.value} className="mt-1 block text-[clamp(2.6rem,5vw,3.4rem)] leading-none tracking-[-0.02em]" />
            </>
          );
          const cls = cx('block bg-panel px-4 py-4 sm:px-5', t.cls);
          return t.href ? <Link key={t.label} href={t.href} className={cls}>{body}</Link> : <div key={t.label} className={cls}>{body}</div>;
        })}
      </div>

      <div className="grid rule-t lg:grid-cols-[1.05fr_0.8fr_1fr]">
        {/* Seat map + drop-out reasons */}
        <section className="p-4 sm:p-5 lg:rule-r">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[15px]">Seat map</h2>
            <span className="mono text-[13px]"><Counter value={filled} /> / {ev.capacity}</span>
          </div>
          <SeatGrid seats={seats} cols={cols} size={cols > 15 ? 11 : 16} gap={cols > 15 ? 5 : 8} className="mt-4" />
          <div className="mono mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
            <span><span className="mr-1.5 inline-block size-2 rounded-full bg-ink align-middle" />confirmed</span>
            <span><span className="mr-1.5 inline-block size-2 rounded-full bg-blue align-middle" />from waitlist</span>
            <span><span className="mr-1.5 inline-block size-2 rounded-full border border-ink align-middle" />held, not confirmed</span>
            <span><span className="mr-1.5 inline-block size-2 rounded-full border border-line align-middle" />empty</span>
          </div>
          <h2 className="mt-7 text-[15px]">Drop-out reasons</h2>
          {reasons.length ? (
            <ul className="mono mt-3 space-y-2.5 text-[13px]">
              {reasons.map((r) => (
                <li key={r.reason} className="grid grid-cols-[7.5rem_1fr_2rem] items-center gap-3">
                  <span>{r.reason}</span>
                  <Bar value={r.count} max={reasons[0].count} />
                  <span className="text-right">{r.count}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-2 text-[14px] text-muted">Nobody has given up a seat yet.</p>}
        </section>

        {/* Food, T-shirts, export */}
        <section className="flex flex-col rule-t p-4 sm:p-5 lg:rule-r lg:border-t-0">
          <h2 className="text-[15px]">Food</h2>
          <ul className="mt-2">
            {food.map((f) => (
              <li key={f.key} className="flex justify-between rule-b py-2 text-[15px]">
                <span>{FOOD_LABEL[f.key] ?? f.key}</span><Counter value={f.count} className="mono" />
              </li>
            ))}
          </ul>
          <h2 className="mt-6 text-[15px]">T-shirts</h2>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-3">
            {SIZES.map((sz) => (
              <div key={sz} className="frame py-2 text-center">
                <div className="mono text-[12px] text-muted">{sz}</div>
                <Counter value={shirts.find((s) => s.key === sz)?.count ?? 0} className="mono text-[16px]" />
              </div>
            ))}
          </div>
          <button
            onClick={() => download(`${ev.name.replace(/\W+/g, '-').toLowerCase()}-confirmed.csv`, headcountCsv(confirmed))}
            className="mt-6 self-start rounded-pill border border-ink px-3 py-1 text-[13px] hover:bg-ink hover:text-paper lg:mt-auto"
          >
            Export for vendors →
          </button>
        </section>

        {/* Live call feed */}
        <section className="rule-t p-4 sm:p-5 lg:border-t-0">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[15px]">Live call feed</h2>
            <Link href="/app/calls" className="text-[13px] text-muted hover:text-ink">All calls</Link>
          </div>
          <ul className="mt-2">
            {feed.map((f) => (
              <li key={f.id} className="rule-b last:border-b-0">
                <Link href={`/app/calls/${f.callId}`} className="block py-2.5 hover:bg-paper">
                  <div className="flex justify-between text-[15px]">
                    <span>{f.name}</span>
                    <span className="mono text-[12px] text-muted">{fmtClock(f.at)}</span>
                  </div>
                  <div className={cx('mono text-[12px]', f.tone === 'blue' ? 'text-blue' : f.tone === 'ink' ? 'text-ink' : 'text-muted')}>{f.text}</div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
