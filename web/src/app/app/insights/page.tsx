'use client';
import { PhoneCall, Shirt, Sparkles, UserMinus, Utensils } from 'lucide-react';
import { Bar as RBar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardHeader, PageHead, Progress } from '@/components/dash/Card';
import { Counter } from '@/components/ui';
import { BRAND } from '@/config/brand';
import { dropoutReasons } from '@/data/board';
import { outcomeOf } from '@/data/normalize';
import { ratingsByVersion, tally } from '@/data/selectors';
import { useData } from '@/data/store';

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const FOOD: Record<string, string> = { veg: 'Veg', 'non-veg': 'Non-veg', jain: 'Jain', vegan: 'Vegan' };
const axis = { fontFamily: 'var(--font-mono)', fontSize: 11, fill: 'var(--muted)' };
const tip = { background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 10, fontSize: 12 };

export default function Insights() {
  const d = useData();
  const confirmed = d.registrants.filter((r) => r.status === 'confirmed');
  const food = tally(confirmed, 'foodPref', ['veg', 'non-veg', 'jain', 'vegan']).filter((f) => f.key !== 'unknown');
  const shirts = SIZES.map((s) => ({ size: s, count: confirmed.filter((r) => r.tshirtSize === s).length }));
  const reasons = dropoutReasons(d.registrants, d.calls);
  const outcomes = [
    { name: 'Answered', n: d.calls.filter((c) => outcomeOf(c) === 'connected').length, color: 'var(--ink)' },
    { name: 'No answer', n: d.calls.filter((c) => outcomeOf(c) === 'no_answer').length, color: 'var(--faint)' },
    { name: 'Busy', n: d.calls.filter((c) => outcomeOf(c) === 'busy').length, color: 'var(--blue)' },
    { name: 'Failed', n: d.calls.filter((c) => outcomeOf(c) === 'failed').length, color: 'var(--line)' },
  ];
  const total = outcomes.reduce((a, x) => a + x.n, 0);
  const rate = total ? Math.round((outcomes[0].n / total) * 100) : 0;
  const ratings = ratingsByVersion(d.feedback, d.promptVersions).filter((v) => v.avg != null).reverse()
    .map((v) => ({ version: v.version, good: Math.round((v.avg ?? 0) * 100), note: v.changeNote }));
  const people = confirmed.reduce((a, r) => a + (r.teamSize ?? 1), 0);

  return (
    <>
      <PageHead title="Insights" hint="What to order, why people drop out, and how the calls are going." />
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader icon={Utensils} title="Food" hint={`${confirmed.length} confirmed registrations · ${people} people counting teammates`} />
          <ul className="space-y-4 p-5">
            {food.map((f) => (
              <li key={f.key}>
                <div className="flex justify-between text-[14px]"><span>{FOOD[f.key] ?? f.key}</span><span><Counter value={f.count} /> <span className="text-muted">· {confirmed.length ? Math.round((f.count / confirmed.length) * 100) : 0}%</span></span></div>
                <div className="mt-1.5"><Progress value={f.count} max={confirmed.length || 1} /></div>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader icon={Shirt} title="T-shirt sizes" hint="Order sheet for the vendor" />
          <div className="h-[220px] p-5">
            <ResponsiveContainer>
              <BarChart data={shirts} margin={{ top: 8, right: 0, left: -24, bottom: 0 }}>
                <XAxis dataKey="size" tick={axis} axisLine={{ stroke: 'var(--line)' }} tickLine={false} />
                <YAxis allowDecimals={false} tick={axis} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: 'var(--track)' }} contentStyle={tip} />
                <RBar dataKey="count" fill="var(--blue)" radius={[6, 6, 0, 0]} maxBarSize={44} animationDuration={900} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader icon={PhoneCall} title="How calls went" hint={`${total} calls so far`} />
          <div className="flex flex-wrap items-center gap-6 p-5">
            <div className="relative size-[170px]">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={outcomes} dataKey="n" nameKey="name" innerRadius={58} outerRadius={80} paddingAngle={2} stroke="none" animationDuration={900}>
                    {outcomes.map((o) => <Cell key={o.name} fill={o.color} />)}
                  </Pie>
                  <Tooltip contentStyle={tip} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                <div><div className="text-[28px] leading-none tracking-[-0.02em]">{rate}%</div><div className="text-[12px] text-muted">picked up</div></div>
              </div>
            </div>
            <ul className="flex-1 space-y-2.5 text-[14px]">
              {outcomes.map((o) => (
                <li key={o.name} className="flex items-center gap-2.5"><span className="size-2.5 rounded-full" style={{ background: o.color }} /><span className="flex-1">{o.name}</span><Counter value={o.n} className="mono" /></li>
              ))}
            </ul>
          </div>
        </Card>

        <Card>
          <CardHeader icon={UserMinus} title="Why people dropped out" hint={`From what guests told ${BRAND.agentName}`} />
          <ul className="space-y-4 p-5">
            {reasons.map((r) => (
              <li key={r.reason}>
                <div className="flex justify-between text-[14px]"><span>{r.reason}</span><Counter value={r.count} className="mono" /></div>
                <div className="mt-1.5"><Progress value={r.count} max={reasons[0].count} tone="blue" /></div>
              </li>
            ))}
            {!reasons.length && <li className="text-[14px] text-muted">Nobody has dropped out.</li>}
          </ul>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader icon={Sparkles} title={`${BRAND.agentName}'s call quality by script version`} hint="Share of rated calls marked good, after each prompt change" />
          <div className="grid gap-6 p-5 lg:grid-cols-[1fr_1fr]">
            <div className="h-[220px]">
              <ResponsiveContainer>
                <BarChart data={ratings} margin={{ top: 8, right: 0, left: -24, bottom: 0 }}>
                  <XAxis dataKey="version" tick={axis} axisLine={{ stroke: 'var(--line)' }} tickLine={false} />
                  <YAxis domain={[0, 100]} unit="%" tick={axis} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: 'var(--track)' }} contentStyle={tip} />
                  <RBar dataKey="good" fill="var(--ink)" radius={[6, 6, 0, 0]} maxBarSize={52} animationDuration={900} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <ol className="space-y-3">
              {ratings.map((v) => (
                <li key={v.version} className="flex gap-3 rounded-lg bg-paper p-3 text-[14px]">
                  <span className="mono shrink-0 rounded-md bg-panel px-2 py-0.5 text-[12px]">{v.version}</span>
                  <span className="flex-1">{v.note}</span><span className="mono shrink-0">{v.good}%</span>
                </li>
              ))}
            </ol>
          </div>
        </Card>
      </div>
    </>
  );
}
