'use client';
import {
  ArrowLeft, ArrowRight, CalendarDays, Check, CheckCircle2, Code2, FileSpreadsheet, Link2, Loader2, Mail, MapPin, Mic, PhoneCall,
  Presentation, Rocket, Shirt, Sparkles, Upload, UserPlus, Users, type LucideIcon,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useRouter } from 'next/navigation';
import { useMemo, useState, type ReactNode } from 'react';
import { PageHead } from '@/components/dash/Card';
import { Waveform } from '@/components/live/Motion';
import { BRAND } from '@/config/brand';
import { DEMO_EVENT } from '@/data/config';
import { useData } from '@/data/store';
import type { AgentJobs, EventConfig, EventType } from '@/data/types';
import { autoMap, detectSource, parseCsv, toGuests } from '@/lib/csv';
import { cx } from '@/lib/cx';
import { detectPlatform, fetchEventLink, PLATFORMS } from '@/lib/eventLink';
import { sampleLumaCsv } from '@/lib/sampleCsv';

const STEPS = [
  { label: 'Event type', hint: 'What you are running' },
  { label: 'Details', hint: 'Name, date, venue' },
  { label: 'Guests', hint: 'Import your list' },
  { label: `${BRAND.agentName}'s jobs`, hint: 'Review and launch' },
];

const TYPES: { key: EventType; label: string; note: string; icon: LucideIcon }[] = [
  { key: 'hackathon', label: 'Hackathon', note: 'Teams, food, T-shirts', icon: Code2 },
  { key: 'meetup', label: 'Meetup', note: 'Quick yes or no', icon: Users },
  { key: 'workshop', label: 'Workshop', note: 'Limited seats, waitlist', icon: Presentation },
  { key: 'conference', label: 'Conference', note: 'Big lists, many tracks', icon: Mic },
  { key: 'other', label: 'Something else', note: 'Start from scratch', icon: Sparkles },
];

const JOBS: { key: keyof AgentJobs; label: string; note: string; icon: LucideIcon }[] = [
  { key: 'confirmByCall', label: 'Confirm every guest by phone', note: 'Calls everyone on the list, two at a time, 10 am to 8 pm.', icon: PhoneCall },
  { key: 'fillFromWaitlist', label: 'Refill freed seats from the waitlist', note: 'When someone drops out, the next person gets the seat and a call.', icon: UserPlus },
  { key: 'collectFoodTshirt', label: 'Collect team, food and T-shirt size', note: 'Adds three short questions after a yes.', icon: Shirt },
  { key: 'feedbackEmail', label: 'Send a feedback email after the event', note: 'One email the day after.', icon: Mail },
];

const input = 'mt-1.5 w-full rounded-lg border border-line bg-panel px-3.5 py-2.5 text-[15px] text-ink outline-none transition-[border-color,box-shadow] focus:border-blue focus:ring-4 focus:ring-blue/15';

function Field({ label, icon: Icon, children }: { label: string; icon?: LucideIcon; children: ReactNode }) {
  return (
    <label className="block text-[14px] text-muted">
      <span className="flex items-center gap-1.5">{Icon && <Icon size={14} />}{label}</span>
      {children}
    </label>
  );
}

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={cx('relative flex h-6 w-11 shrink-0 items-center rounded-full px-0.5 transition-colors', on ? 'justify-end bg-ink' : 'justify-start bg-track')}>
      <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 32 }} className="size-5 rounded-full bg-paper" />
    </button>
  );
}

/** What Shail will say, updated as the organiser types. */
function CallPreview({ ev, guests }: { ev: EventConfig; guests: number }) {
  const name = ev.name.trim() || 'your event';
  const lines = [
    { me: true, text: `Hi Aarav! This is ${BRAND.agentName} from the ${name} team. Hope you can hear me okay?` },
    { me: false, text: 'Yes, loud and clear.' },
    { me: true, text: `Great. Will you be joining us at ${name}${ev.date ? ` on ${ev.date}` : ''}?` },
    ...(ev.jobs.collectFoodTshirt ? [{ me: false, text: 'Yes!' }, { me: true, text: 'Got it. Veg, non-veg or Jain?' }] : []),
  ];
  return (
    <div className="rounded-2xl bg-ink p-5 text-paper">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="mono text-[11px] opacity-60">Preview · what {BRAND.agentName} will say</div>
          <div className="mt-1 text-[16px]">{guests ? `Calling ${guests} guests` : 'Add guests to start calling'}</div>
        </div>
        <Waveform bars={12} className="!h-7 text-blue" />
      </div>
      <ul className="mt-4 space-y-2.5">
        <AnimatePresence initial={false}>
          {lines.map((l, i) => (
            <motion.li key={`${i}-${l.text}`} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className={cx('max-w-[92%] rounded-2xl px-3.5 py-2 text-[14px] leading-snug',
                l.me ? 'rounded-tl-sm bg-paper/10' : 'ml-auto w-fit rounded-tr-sm bg-blue text-[#111]')}>
              {l.text}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}

export default function Setup() {
  const d = useData();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  // Demo day: the wizard starts filled in with the pitch event and a sample guest list, so it can be clicked straight through.
  const [ev, setEv] = useState<EventConfig>({ ...DEMO_EVENT, venue: 'NIMHANS Convention Centre' });
  const [link, setLink] = useState('');
  const [linkState, setLinkState] = useState<{ busy: boolean; msg: string | null; ok?: boolean }>({ busy: false, msg: null });
  const linkPlatform = detectPlatform(link)?.platform ?? null;
  const [csv, setCsv] = useState(() => sampleLumaCsv());
  const [fileName, setFileName] = useState('Sample Luma export');
  const [dragging, setDragging] = useState(false);
  const [launching, setLaunching] = useState(false);
  const set = (p: Partial<EventConfig>) => setEv((e) => ({ ...e, ...p }));

  const parsed = useMemo(() => {
    if (!csv.trim()) return null;
    const { headers, rows } = parseCsv(csv);
    const mapping = autoMap(headers);
    return { source: detectSource(headers), guests: toGuests(headers, rows, mapping, ev.capacity) };
  }, [csv, ev.capacity]);
  const seated = parsed?.guests.filter((g) => g.status === 'registered').length ?? 0;
  const waiting = (parsed?.guests.length ?? 0) - seated;
  const noPhone = parsed?.guests.filter((g) => !g.phone).length ?? 0;
  const canNext = [true, !!ev.name.trim() && ev.capacity > 0, (parsed?.guests.length ?? 0) > 0, true][step];
  const type = TYPES.find((t) => t.key === ev.type) ?? TYPES[0];

  const go = (to: number) => { setDir(to > step ? 1 : -1); setStep(to); };

  async function readLink() {
    setLinkState({ busy: true, msg: null });
    try {
      const got = await fetchEventLink(link);
      const e = got.event;
      set({ name: e.name || ev.name, date: e.date || ev.date, venue: e.venue || ev.venue, capacity: e.capacity ?? ev.capacity, lumaUrl: e.lumaUrl ?? null });
      setLinkState({ busy: false, ok: true, msg: got.partial
        ? `Filled in what ${got.platform} shares publicly. Add anything missing below.`
        : `Filled in from ${got.platform}. Check the details below.` });
    } catch (e) {
      setLinkState({ busy: false, ok: false, msg: e instanceof Error ? e.message : 'Could not read that link.' });
    }
  }

  async function loadFile(f: File | undefined) {
    if (!f) return;
    setCsv(await f.text());
    setFileName(f.name);
  }

  async function launch() {
    if (!parsed) return;
    setLaunching(true);
    await d.launch(ev, parsed.guests);
    router.push('/app');
  }

  return (
    <>
      <PageHead title="Set up an event" hint={`Four short steps. ${BRAND.agentName} starts calling as soon as you launch.`} />

      {/* Stepper */}
      <ol className="relative mb-6 grid grid-cols-4 gap-2 rounded-2xl border border-line bg-panel px-3 py-4 sm:px-5">
        <span aria-hidden className="absolute left-[12.5%] right-[12.5%] top-[34px] h-0.5 bg-track sm:top-[36px]" />
        <motion.span aria-hidden className="absolute left-[12.5%] top-[34px] h-0.5 bg-ink sm:top-[36px]"
          initial={false} animate={{ width: `${(step / (STEPS.length - 1)) * 75}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
        {STEPS.map((s, i) => {
          const done = i < step, here = i === step;
          return (
            <li key={s.label} className="relative flex flex-col items-center text-center">
              <button onClick={() => done && go(i)} disabled={!done} aria-current={here ? 'step' : undefined} aria-label={s.label}
                className={cx('relative z-10 grid size-9 place-items-center rounded-full border-2 text-[14px] font-medium transition-colors sm:size-10',
                  done ? 'border-ink bg-ink text-paper hover:bg-ink/85' : here ? 'border-ink bg-panel text-ink' : 'border-line bg-panel text-faint')}>
                {done ? <Check size={16} /> : i + 1}
                {here && <span className="animate-ping-soft absolute inset-0 rounded-full border-2 border-blue" />}
              </button>
              <span className={cx('mt-2 text-[13px] sm:text-[14px]', here || done ? 'text-ink' : 'text-faint')}>{s.label}</span>
              <span className="hidden text-[12px] text-muted sm:block">{s.hint}</span>
            </li>
          );
        })}
      </ol>

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <section className="flex min-h-[520px] flex-col overflow-hidden rounded-2xl border border-line bg-panel">
          <div className="relative flex-1 p-5 sm:p-7">
            <AnimatePresence mode="wait" custom={dir} initial={false}>
              <motion.div key={step}
                initial={{ opacity: 0, x: dir * 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -40 }}
                transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}>

                {step === 0 && (
                  <>
                    <h2 className="text-[24px] font-medium tracking-[-0.02em]">What are you running?</h2>
                    <p className="mt-1 text-[15px] text-muted">This sets which questions {BRAND.agentName} asks. You can change them on the last step.</p>
                    <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
                      {TYPES.map((t, i) => {
                        const on = ev.type === t.key;
                        return (
                          <motion.button key={t.key} whileHover={{ y: -3 }} whileTap={{ scale: 0.98 }} onClick={() => set({ type: t.key })} aria-pressed={on}
                            className={cx('relative flex flex-col gap-4 rounded-xl border p-4 text-left transition-colors',
                              i === TYPES.length - 1 && 'col-span-2 lg:col-span-1',
                              on ? 'border-ink bg-ink text-paper' : 'border-line bg-panel hover:border-ink')}>
                            <span className={cx('grid size-10 place-items-center rounded-lg', on ? 'bg-paper/15' : 'bg-blue/15 text-blue')}><t.icon size={19} /></span>
                            <span><span className="block text-[16px]">{t.label}</span><span className="mt-0.5 block text-[13px] opacity-70">{t.note}</span></span>
                            {on && <CheckCircle2 size={18} className="absolute right-3 top-3" />}
                          </motion.button>
                        );
                      })}
                    </div>
                  </>
                )}

                {step === 1 && (
                  <>
                    <h2 className="text-[24px] font-medium tracking-[-0.02em]">Event details</h2>
                    <p className="mt-1 text-[15px] text-muted">{BRAND.agentName} says the name, date and venue on every call. Paste your event page to fill them in.</p>
                    <div className="mt-6 rounded-xl bg-paper p-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link2 size={15} className="mr-1 text-muted" />
                        {PLATFORMS.map((p) => (
                          <span key={p.name} className={cx('rounded-full border px-2.5 py-0.5 text-[12px] transition-colors',
                            linkPlatform === p.name ? 'border-ink bg-ink text-paper' : 'border-line bg-panel text-muted')}>{p.name}</span>
                        ))}
                      </div>
                      <div className="mt-3 flex gap-2">
                        <input className={input + ' !mt-0 min-w-0'} placeholder="Paste an event link: lu.ma/…, devfolio.co/…, unstop.com/…"
                          value={link} onChange={(e) => { setLink(e.target.value); setLinkState({ busy: false, msg: null }); }} aria-label="Event page link" />
                        <button disabled={!linkPlatform || linkState.busy} onClick={readLink}
                          className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-ink px-4 text-[14px] text-paper disabled:opacity-40">
                          {linkState.busy ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}{linkState.busy ? 'Reading…' : 'Fill in'}
                        </button>
                      </div>
                      {link.trim() && !linkPlatform && <p className="mt-2 text-[13px] text-muted">That site isn&apos;t supported yet. Type the details below instead.</p>}
                      {linkState.msg && <p className={cx('mt-2 flex items-center gap-1.5 text-[13px]', linkState.ok ? 'text-ink' : 'text-blue')}>{linkState.ok && <CheckCircle2 size={14} />}{linkState.msg}</p>}
                    </div>
                    <div className="mt-6 grid gap-4 sm:grid-cols-2">
                      <Field label="Event name" icon={Sparkles}><input className={input} value={ev.name} onChange={(e) => set({ name: e.target.value })} /></Field>
                      <Field label={`Date, as ${BRAND.agentName} should say it`} icon={CalendarDays}><input className={input} value={ev.date} onChange={(e) => set({ date: e.target.value })} /></Field>
                      <Field label="Venue" icon={MapPin}><input className={input} value={ev.venue} onChange={(e) => set({ venue: e.target.value })} /></Field>
                      <Field label="Seats" icon={Users}><input className={input + ' mono'} type="number" min={1} value={ev.capacity} onChange={(e) => set({ capacity: Math.max(1, Number(e.target.value) || 1) })} /></Field>
                    </div>
                  </>
                )}

                {step === 2 && (
                  <>
                    <h2 className="text-[24px] font-medium tracking-[-0.02em]">Guests</h2>
                    <p className="mt-1 text-[15px] text-muted">Upload the CSV from Luma, Google Forms, Devfolio or Eventbrite. Columns are matched for you; anyone past {ev.capacity} seats joins the waitlist.</p>
                    <label
                      onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)}
                      onDrop={(e) => { e.preventDefault(); setDragging(false); loadFile(e.dataTransfer.files[0]); }}
                      className={cx('mt-6 flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors',
                        dragging ? 'border-blue bg-blue/10' : 'border-line hover:border-ink')}>
                      <span className="grid size-11 place-items-center rounded-full bg-blue/15 text-blue"><Upload size={20} /></span>
                      <span className="text-[15px]">Drop a CSV here, or <span className="underline underline-offset-4">choose a file</span></span>
                      <span className="text-[13px] text-muted">Luma, Google Forms, Devfolio, Eventbrite, Typeform</span>
                      <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => loadFile(e.target.files?.[0])} />
                    </label>
                    {parsed && (
                      <>
                        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-paper px-4 py-3">
                          <span className="flex min-w-0 items-center gap-2 text-[14px]"><FileSpreadsheet size={16} className="shrink-0 text-blue" /><span className="truncate">{fileName}</span><span className="shrink-0 text-muted">· looks like {parsed.source}</span></span>
                          <button onClick={() => { setCsv(sampleLumaCsv()); setFileName('Sample Luma export'); }} className="shrink-0 text-[13px] text-muted hover:text-ink">Use sample</button>
                        </div>
                        <div className="mt-4 grid grid-cols-3 gap-3">
                          {([['Guests', parsed.guests.length, ''], ['Seated', seated, ''], ['Waitlist', waiting, 'text-blue']] as const).map(([k, v, c]) => (
                            <div key={k} className="rounded-xl border border-line p-3">
                              <div className="text-[12px] text-muted">{k}</div>
                              <div className={cx('mt-1 text-[24px] leading-none tracking-[-0.02em]', c)}>{v}</div>
                            </div>
                          ))}
                        </div>
                        <ul className="mt-4 divide-y divide-line rounded-xl border border-line">
                          {parsed.guests.slice(0, 4).map((g, i) => (
                            <li key={i} className="flex items-center gap-3 px-4 py-2.5 text-[14px]">
                              <span className="grid size-7 place-items-center rounded-full bg-paper text-[11px]">{g.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>
                              <span className="flex-1 truncate">{g.name}</span>
                              <span className={cx('rounded-full px-2 py-0.5 text-[12px]', g.status === 'waitlist' ? 'bg-blue/15 text-blue' : 'bg-track')}>{g.status === 'waitlist' ? 'Waitlist' : 'Seated'}</span>
                            </li>
                          ))}
                          {parsed.guests.length > 4 && <li className="px-4 py-2 text-[13px] text-muted">and {parsed.guests.length - 4} more</li>}
                        </ul>
                      </>
                    )}
                    {noPhone > 0 && <p className="mt-3 text-[13px] text-blue">{noPhone} guest{noPhone > 1 ? 's have' : ' has'} no phone number and won&apos;t be called.</p>}
                  </>
                )}

                {step === 3 && (
                  <>
                    <h2 className="text-[24px] font-medium tracking-[-0.02em]">What should {BRAND.agentName} do?</h2>
                    <p className="mt-1 text-[15px] text-muted">Switch jobs on or off. You can change these any time.</p>
                    <ul className="mt-6 space-y-3">
                      {JOBS.map((j) => (
                        <li key={j.key} className={cx('flex items-center gap-4 rounded-xl border p-4 transition-colors', ev.jobs[j.key] ? 'border-ink' : 'border-line')}>
                          <span className={cx('grid size-10 shrink-0 place-items-center rounded-lg transition-colors', ev.jobs[j.key] ? 'bg-ink text-paper' : 'bg-paper text-muted')}><j.icon size={18} /></span>
                          <span className="flex-1"><span className="block text-[15px]">{j.label}</span><span className="block text-[13px] text-muted">{j.note}</span></span>
                          <Switch on={ev.jobs[j.key]} label={j.label} onChange={(v) => set({ jobs: { ...ev.jobs, [j.key]: v } })} />
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-line bg-paper/60 px-5 py-4 sm:px-7">
            <button onClick={() => (step ? go(step - 1) : router.push('/app'))} className="inline-flex items-center gap-1.5 text-[14px] text-muted hover:text-ink">
              {step ? <><ArrowLeft size={15} /> Back</> : 'Cancel'}
            </button>
            <span className="mono hidden text-[12px] text-muted sm:block">Step {step + 1} of {STEPS.length}</span>
            {step < STEPS.length - 1 ? (
              <motion.button whileTap={{ scale: 0.97 }} disabled={!canNext} onClick={() => go(step + 1)}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-[14px] text-paper disabled:opacity-40">
                Continue <ArrowRight size={15} />
              </motion.button>
            ) : (
              <motion.button whileTap={{ scale: 0.97 }} onClick={launch} disabled={launching}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-blue px-5 text-[14px] font-medium text-[#111]">
                {launching ? <Loader2 size={15} className="animate-spin" /> : <Rocket size={15} />} Launch and start calling
              </motion.button>
            )}
          </div>
        </section>

        <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">
          <CallPreview ev={ev} guests={seated} />
          <div className="rounded-2xl border border-line bg-panel p-5">
            <div className="text-[14px] text-muted">Your event so far</div>
            <ul className="mt-3 space-y-3 text-[14px]">
              <li className="flex items-center gap-3"><type.icon size={16} className="shrink-0 text-blue" />{type.label}</li>
              <li className="flex items-center gap-3"><Sparkles size={16} className="shrink-0 text-blue" /><span className="truncate">{ev.name || '—'}</span></li>
              <li className="flex items-center gap-3"><CalendarDays size={16} className="shrink-0 text-blue" />{ev.date || '—'}</li>
              <li className="flex items-center gap-3"><MapPin size={16} className="shrink-0 text-blue" /><span className="truncate">{ev.venue || '—'}</span></li>
              <li className="flex items-center gap-3"><Users size={16} className="shrink-0 text-blue" />{ev.capacity} seats · {seated} seated · {waiting} waiting</li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {JOBS.filter((j) => ev.jobs[j.key]).map((j) => (
                <span key={j.key} className="inline-flex items-center gap-1 rounded-full bg-paper px-2.5 py-1 text-[12px]"><Check size={12} />{j.label.split(' ').slice(0, 3).join(' ')}</span>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
