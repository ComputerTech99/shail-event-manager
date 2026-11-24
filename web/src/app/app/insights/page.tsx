'use client';
import { Bar as RBar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Bar, Label } from '@/components/ui';
import { PageHead } from '@/components/dash/Card';
import { dropoutReasons } from '@/data/board';
import { outcomeOf } from '@/data/normalize';
import { ratingsByVersion, tally } from '@/data/selectors';
import { useData } from '@/data/store';

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const axis = { fontFamily: 'var(--font-mono)', fontSize: 11, fill: 'var(--muted)' };

export default function Insights() {
  const d = useData();
  const confirmed = d.registrants.filter((r) => r.status === 'confirmed');
  const food = tally(confirmed, 'foodPref', ['veg', 'non-veg', 'jain', 'vegan']).filter((f) => f.key !== 'unknown');
  const shirts = SIZES.map((s) => ({ size: s, count: confirmed.filter((r) => r.tshirtSize === s).length }));
  const reasons = dropoutReasons(d.registrants, d.calls);
  const outcomes = ['connected', 'no_answer', 'busy', 'failed'].map((o) => ({ o, n: d.calls.filter((c) => outcomeOf(c) === o).length }));
  const ratings = ratingsByVersion(d.feedback, d.promptVersions).filter((v) => v.avg != null).reverse()
    .map((v) => ({ version: v.version, good: Math.round((v.avg ?? 0) * 100), note: v.changeNote }));
  const maxFood = Math.max(1, ...food.map((f) => f.count));
  const maxOut = Math.max(1, ...outcomes.map((x) => x.n));
  const people = confirmed.reduce((a, r) => a + (r.teamSize ?? 1), 0);

  return (
    <>
    <PageHead title="Insights" hint="What to order, why people drop out, and how the calls are going." />
    <div className="overflow-hidden rounded-xl border border-line grid bg-panel lg:grid-cols-2">
      <section className="p-4 sm:p-5 lg:rule-r">
        <h2 className="text-[17px]">Food</h2>
        <Label>{confirmed.length} confirmed registrations · {people} people counting teammates</Label>
        <ul className="mono mt-4 space-y-3 text-[13px]">
          {food.map((f) => (
            <li key={f.key} className="grid grid-cols-[5rem_1fr_2rem] items-center gap-3"><span>{f.key}</span><Bar value={f.count} max={maxFood} /><span className="text-right">{f.count}</span></li>
          ))}
        </ul>
      </section>
      <section className="rule-t p-4 sm:p-5 lg:border-t-0">
        <h2 className="text-[17px]">T-shirt sizes</h2>
        <Label>Order sheet for the vendor</Label>
        <div className="mt-3 h-[180px]">
          <ResponsiveContainer>
            <BarChart data={shirts} margin={{ top: 8, right: 0, left: -24, bottom: 0 }}>
              <XAxis dataKey="size" tick={axis} axisLine={{ stroke: 'var(--line)' }} tickLine={false} />
              <YAxis allowDecimals={false} tick={axis} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: 'var(--track)' }} contentStyle={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 0, fontFamily: 'var(--font-mono)', fontSize: 12 }} />
              <RBar dataKey="count" fill="var(--ink)" maxBarSize={36} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
      <section className="rule-t p-4 sm:p-5 lg:rule-r">
        <h2 className="text-[17px]">Why people dropped out</h2>
        <ul className="mono mt-4 space-y-3 text-[13px]">
          {reasons.map((r) => (
            <li key={r.reason} className="grid grid-cols-[7.5rem_1fr_2rem] items-center gap-3"><span>{r.reason}</span><Bar value={r.count} max={reasons[0].count} /><span className="text-right">{r.count}</span></li>
          ))}
        </ul>
        {!reasons.length && <p className="mt-3 text-[14px] text-muted">Nobody has dropped out.</p>}
        <h2 className="mt-8 text-[17px]">Call outcomes</h2>
        <ul className="mono mt-4 space-y-3 text-[13px]">
          {outcomes.map((x) => (
            <li key={x.o} className="grid grid-cols-[7.5rem_1fr_2rem] items-center gap-3"><span>{x.o.replace('_', ' ')}</span><Bar value={x.n} max={maxOut} /><span className="text-right">{x.n}</span></li>
          ))}
        </ul>
      </section>
      <section className="rule-t p-4 sm:p-5">
        <h2 className="text-[17px]">Call quality by script version</h2>
        <Label>Share of rated calls marked good, after each prompt change</Label>
        <div className="mt-3 h-[180px]">
          <ResponsiveContainer>
            <BarChart data={ratings} margin={{ top: 8, right: 0, left: -24, bottom: 0 }}>
              <XAxis dataKey="version" tick={axis} axisLine={{ stroke: 'var(--line)' }} tickLine={false} />
              <YAxis domain={[0, 100]} unit="%" tick={axis} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: 'var(--track)' }} contentStyle={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 0, fontFamily: 'var(--font-mono)', fontSize: 12 }} />
              <RBar dataKey="good" fill="var(--blue)" maxBarSize={36} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <ul className="mt-3 space-y-1 text-[13px] text-muted">
          {ratings.map((v) => <li key={v.version}><span className="mono mr-2 text-ink">{v.version}</span>{v.note}</li>)}
        </ul>
      </section>
    </div>
    </>
  );
}
