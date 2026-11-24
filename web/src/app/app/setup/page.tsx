'use client';
import { useRouter } from 'next/navigation';
import { useMemo, useState, type ReactNode } from 'react';
import { Button, Label } from '@/components/ui';
import { PageHead } from '@/components/dash/Card';
import { BRAND } from '@/config/brand';
import { DEMO_EVENT } from '@/data/config';
import { useData } from '@/data/store';
import type { AgentJobs, EventConfig, EventType } from '@/data/types';
import { autoMap, detectSource, parseCsv, toGuests } from '@/lib/csv';
import { cx } from '@/lib/cx';
import { fetchLuma } from '@/lib/luma';
import { sampleLumaCsv } from '@/lib/sampleCsv';

const STEPS = ['Event type', 'Details', 'Guests', `${BRAND.agentName}'s jobs`];
const TYPES: { key: EventType; label: string; note: string }[] = [
  { key: 'hackathon', label: 'Hackathon', note: 'Teams, food, T-shirts' },
  { key: 'meetup', label: 'Meetup', note: 'Quick yes or no' },
  { key: 'workshop', label: 'Workshop', note: 'Limited seats, waitlist' },
  { key: 'conference', label: 'Conference', note: 'Big lists, many tracks' },
  { key: 'other', label: 'Something else', note: 'Start from scratch' },
];
const JOBS: { key: keyof AgentJobs; label: string; note: string }[] = [
  { key: 'confirmByCall', label: 'Confirm every guest by phone', note: 'Calls everyone on the list, two at a time, 10 am to 8 pm.' },
  { key: 'fillFromWaitlist', label: 'Refill freed seats from the waitlist', note: 'When someone drops out, the next person gets the seat and a call.' },
  { key: 'collectFoodTshirt', label: 'Collect team, food and T-shirt size', note: 'Adds three short questions after a yes.' },
  { key: 'feedbackEmail', label: 'Send a feedback email after the event', note: 'One email the day after.' },
];

const input = 'mt-1 w-full border border-line bg-paper px-3 py-2 text-[15px] outline-none focus:border-ink';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block text-[14px]">{label}{children}</label>;
}

export default function Setup() {
  const d = useData();
  const router = useRouter();
  const [step, setStep] = useState(0);
  // Demo day: the wizard starts filled in with the pitch event and a sample guest list, so it can be clicked straight through.
  const [ev, setEv] = useState<EventConfig>({ ...DEMO_EVENT, venue: 'NIMHANS Convention Centre' });
  const [luma, setLuma] = useState('');
  const [lumaState, setLumaState] = useState<{ busy: boolean; msg: string | null }>({ busy: false, msg: null });
  const [csv, setCsv] = useState(() => sampleLumaCsv());
  const set = (p: Partial<EventConfig>) => setEv((e) => ({ ...e, ...p }));

  const parsed = useMemo(() => {
    if (!csv.trim()) return null;
    const { headers, rows } = parseCsv(csv);
    const mapping = autoMap(headers);
    return { source: detectSource(headers), guests: toGuests(headers, rows, mapping, ev.capacity), mapped: Object.values(mapping).filter(Boolean).length };
  }, [csv, ev.capacity]);
  const seated = parsed?.guests.filter((g) => g.status === 'registered').length ?? 0;
  const waiting = (parsed?.guests.length ?? 0) - seated;
  const noPhone = parsed?.guests.filter((g) => !g.phone).length ?? 0;

  const canNext = [true, ev.name.trim() && ev.capacity > 0, (parsed?.guests.length ?? 0) > 0, true][step];

  async function readLuma() {
    setLumaState({ busy: true, msg: null });
    try {
      const got = await fetchLuma(luma);
      set({ ...got, capacity: got.capacity ?? ev.capacity });
      setLumaState({ busy: false, msg: 'Filled in from Luma. Check the details below.' });
    } catch (e) {
      setLumaState({ busy: false, msg: e instanceof Error ? e.message : 'Could not read that link.' });
    }
  }

  async function launch() {
    if (!parsed) return;
    await d.launch(ev, parsed.guests);
    router.push('/app');
  }

  return (
    <>
    <PageHead title="Set up an event" hint={`Four short steps. ${BRAND.agentName} starts calling as soon as you launch.`} />
    <div className="overflow-hidden rounded-xl border border-line grid bg-panel lg:grid-cols-[16rem_1fr]">
      <ol className="flex overflow-x-auto rule-b lg:block lg:rule-r lg:border-b-0">
        {STEPS.map((s, i) => (
          <li key={s} className="lg:rule-b">
            <button onClick={() => i < step && setStep(i)} disabled={i > step}
              className={cx('flex w-full items-baseline gap-3 whitespace-nowrap px-4 py-3 text-left text-[15px]', i === step ? 'text-ink' : i < step ? 'text-muted hover:text-ink' : 'text-faint')}>
              <span className="mono text-[11px]">{i + 1}</span>{s}
            </button>
          </li>
        ))}
      </ol>

      <section className="flex min-h-[460px] flex-col p-4 sm:p-6">
        {step === 0 && (
          <>
            <h1 className="headline text-[28px]">What are you running?</h1>
            <div className="mt-5 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-3">
              {TYPES.map((t) => (
                <button key={t.key} onClick={() => set({ type: t.key })} aria-pressed={ev.type === t.key}
                  className={cx('p-4 text-left', ev.type === t.key ? 'bg-ink text-paper' : 'bg-panel hover:bg-paper')}>
                  <div className="text-[17px]">{t.label}</div><div className="mt-1 text-[13px] opacity-70">{t.note}</div>
                </button>
              ))}
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <h1 className="headline text-[28px]">Event details</h1>
            <p className="mt-1 text-[14px] text-muted">{BRAND.agentName} says the name, date and venue on every call. Paste a public Luma link to fill them in, or edit the demo event below.</p>
            <div className="mt-5 flex gap-2">
              <input className={input + ' !mt-0 min-w-0'} placeholder="https://lu.ma/your-event" value={luma} onChange={(e) => setLuma(e.target.value)} aria-label="Luma link" />
              <Button tone="outline" disabled={!luma.trim() || lumaState.busy} onClick={readLuma}>{lumaState.busy ? 'Reading…' : 'Fill in'}</Button>
            </div>
            {lumaState.msg && <p className="mono mt-2 text-[12px] text-muted">{lumaState.msg}</p>}
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <Field label="Event name"><input className={input} value={ev.name} onChange={(e) => set({ name: e.target.value })} placeholder="DevSummit Bangalore" /></Field>
              <Field label={`Date, as ${BRAND.agentName} should say it`}><input className={input} value={ev.date} onChange={(e) => set({ date: e.target.value })} placeholder="Sat 29 Nov" /></Field>
              <Field label="Venue"><input className={input} value={ev.venue} onChange={(e) => set({ venue: e.target.value })} placeholder="NIMHANS Convention Centre" /></Field>
              <Field label="Seats"><input className={input + ' mono'} type="number" min={1} value={ev.capacity} onChange={(e) => set({ capacity: Math.max(1, Number(e.target.value) || 1) })} /></Field>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h1 className="headline text-[28px]">Guests</h1>
            <p className="mt-1 text-[14px] text-muted">Upload the CSV from Luma, Google Forms, Devfolio or Eventbrite. Columns are matched for you; people past {ev.capacity} seats join the waitlist.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <label className="inline-flex h-9 cursor-pointer items-center rounded-pill bg-ink px-4 text-[14px] text-paper">
                Upload CSV
                <input type="file" accept=".csv,text/csv" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setCsv(await f.text()); }} />
              </label>
              <Button tone="outline" onClick={() => setCsv(sampleLumaCsv())}>Use a sample list</Button>
            </div>
            <textarea className={input + ' mono mt-4 h-32 text-[12px]'} placeholder="…or paste CSV here" value={csv} onChange={(e) => setCsv(e.target.value)} aria-label="CSV text" />
            {parsed && (
              <div className="mono mt-4 grid grid-cols-2 gap-px bg-line text-[13px] sm:grid-cols-4">
                {[['Looks like', parsed.source], ['Guests', parsed.guests.length], ['Seated', seated], ['Waitlist', waiting]].map(([k, v]) => (
                  <div key={String(k)} className="bg-panel p-3"><div className="text-[11px] text-muted">{k}</div><div className="mt-1 text-[16px]">{v}</div></div>
                ))}
              </div>
            )}
            {noPhone > 0 && <p className="mt-2 text-[13px] text-blue">{noPhone} guest{noPhone > 1 ? 's have' : ' has'} no phone number and won&apos;t be called.</p>}
          </>
        )}

        {step === 3 && (
          <>
            <h1 className="headline text-[28px]">What should {BRAND.agentName} do?</h1>
            <ul className="mt-5">
              {JOBS.map((j) => (
                <li key={j.key} className="rule-b">
                  <label className="flex cursor-pointer items-start gap-3 py-3">
                    <input type="checkbox" className="mt-1 size-4 accent-[var(--ink)]" checked={ev.jobs[j.key]} onChange={(e) => set({ jobs: { ...ev.jobs, [j.key]: e.target.checked } })} />
                    <span><span className="text-[16px]">{j.label}</span><span className="block text-[13px] text-muted">{j.note}</span></span>
                  </label>
                </li>
              ))}
            </ul>
            <div className="mt-6 bg-paper p-4 text-[15px]">
              <Label>Ready to launch</Label>
              <p className="mt-1">{ev.name || 'Your event'}{ev.date ? `, ${ev.date}` : ''}{ev.venue ? `, ${ev.venue}` : ''}. {seated} seated guests, {waiting} on the waitlist, {ev.capacity} seats.</p>
            </div>
          </>
        )}

        <div className="mt-auto flex justify-between pt-8">
          <Button tone="quiet" onClick={() => (step ? setStep(step - 1) : router.push('/app'))}>{step ? 'Back' : 'Cancel'}</Button>
          {step < 3
            ? <Button disabled={!canNext} onClick={() => setStep(step + 1)}>Continue</Button>
            : <Button tone="blue" onClick={launch}>Launch and start calling</Button>}
        </div>
      </section>
    </div>
    </>
  );
}
