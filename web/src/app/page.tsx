import { AsciiWave } from '@/components/AsciiWave';
import { HeroSeats } from '@/components/landing/HeroSeats';
import { PlayingCallLog } from '@/components/landing/PlayingCallLog';
import { SiteFooter, SiteHeader } from '@/components/landing/SiteChrome';
import { SeatGrid, type Seat } from '@/components/SeatGrid';
import { ButtonLink, Label, Pill } from '@/components/ui';
import { BRAND } from '@/config/brand';

/** 100 registrants, about half in the room (deck slide 2, illustrative). */
const ROOM: Seat[] = '1011111010011011101101100100100000011000001101101111011010001011100110011110001011100011000010010111'
  .split('')
  .map((c) => (c === '1' ? 'confirmed' : 'empty'));

const FIXES = [
  { n: '01', kind: 'Email', title: 'Reminder emails', note: 'Sent to everyone, opened by almost nobody.', verdict: 'Ignored' },
  { n: '02', kind: 'Group chat', title: 'WhatsApp blasts', note: 'Muted by day two.', verdict: 'Muted' },
  { n: '03', kind: 'By hand', title: 'Manual calling', note: 'Works until there are 300+ attendees.', verdict: "Doesn't scale" },
];

const PLANS = [
  { name: 'Free', body: 'Student clubs and community meetups, up to a fixed attendee cap.' },
  { name: 'Pay per confirmed seat', body: 'Paid events and ticketed workshops. Organisers only pay when a seat is actually filled.', blue: true },
  { name: 'Plans', body: 'Conference organisers, HR and training teams, with bulk calling and integrations.' },
];

const ROADMAP = [
  { when: 'Now', dot: 'bg-ink border-ink', body: 'Working on Bolna: confirm, collect, refill from the waitlist. English, Hindi and Hinglish.' },
  { when: 'Next', dot: 'bg-blue border-blue', body: 'Luma, Devfolio and Unstop integrations · Kannada · WhatsApp fallback' },
  { when: 'Then', dot: 'bg-paper border-ink', body: 'No-show prediction trained on real event data · QR check-in · feedback calls' },
  { when: 'Later', dot: 'bg-paper border-line', body: 'Clinics, coaching centres and any appointment-based business', faint: true },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-[1240px] px-4 pb-10 sm:px-6">
      <SiteHeader />

      {/* Slide 1: the hero */}
      <section className="frame grid bg-paper lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col justify-between gap-6 p-5 sm:p-7 lg:rule-r">
          <Label>AI voice agent for events</Label>
          <h1 className="display text-[clamp(5rem,19vw,15.5rem)] font-normal leading-[0.8]">{BRAND.wordmark}</h1>
        </div>
        <div className="rule-t p-5 sm:p-7 lg:border-t-0">
          <HeroSeats />
        </div>
        <div className="flex flex-col justify-between gap-10 rule-t p-5 sm:p-7 lg:rule-r">
          <p className="headline max-w-[16ch] text-[clamp(1.9rem,3.6vw,2.6rem)]">
            The voice agent that makes sure <span className="text-faint">every seat gets used.</span>
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/demo">Get a call from {BRAND.agentName}</ButtonLink>
            <ButtonLink href="/app" tone="outline">Open the dashboard</ButtonLink>
          </div>
        </div>
        <div className="relative min-h-[220px] overflow-hidden rule-t">
          <div className="absolute right-0 top-0 h-[58%] w-[46%] bg-blue" />
          <AsciiWave cols={70} rows={26} seed={3} crest={0.42} className="absolute inset-x-0 bottom-0 text-ink/80" />
        </div>
      </section>

      {/* Slide 2: the problem */}
      <section id="problem" className="frame mt-6 grid lg:grid-cols-2">
        <div className="flex flex-col lg:rule-r">
          <div className="p-5 sm:p-7">
            <Label>The problem</Label>
            <h2 className="headline mt-4 max-w-[18ch] text-[clamp(2rem,4vw,3rem)]">
              At free events, a huge share of registrants <span className="text-faint">never show up.</span>
            </h2>
          </div>
          <ul className="mt-auto">
            {['Food and swag ordered for people who never come', 'A "sold-out" room that looks half empty', 'Keen people stuck on the waitlist'].map((t, i) => (
              <li key={t} className="grid grid-cols-[2.5rem_1fr] items-baseline rule-t px-5 py-5 text-[17px] sm:px-7">
                <span className="mono text-[12px] text-muted">0{i + 1}</span>{t}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col items-center justify-center gap-6 rule-t p-6 sm:p-10 lg:border-t-0">
          <SeatGrid seats={ROOM} cols={10} size={22} gap={14} className="max-sm:hidden" label="Illustration: 100 registered, about 50 in the room" />
          <SeatGrid seats={ROOM} cols={10} size={18} gap={9} className="sm:hidden" label="Illustration: 100 registered, about 50 in the room" />
          <p className="mono flex w-full max-w-[420px] justify-between text-[12px] text-muted">
            <span>100 registered</span><span className="text-ink">~50 in the room</span><span>illustrative</span>
          </p>
        </div>
      </section>

      {/* Slide 3: why current fixes fail */}
      <section className="frame mt-6 grid md:grid-cols-[2fr_1fr_1fr]">
        {FIXES.map((f, i) => (
          <div key={f.title} className={`flex min-h-[220px] flex-col gap-3 p-5 sm:p-7 ${i ? 'rule-t md:rule-l md:border-t-0' : ''}`}>
            <Label>{f.n} — {f.kind}</Label>
            <h3 className="headline mt-6 text-[clamp(1.8rem,3vw,2.5rem)] text-faint line-through decoration-ink decoration-2">{f.title}</h3>
            <p className="text-[16px]">{f.note}</p>
            <Pill className="mt-1 self-start">{f.verdict}</Pill>
          </div>
        ))}
        <div className="flex flex-col justify-end rule-t p-5 sm:p-7 md:col-span-2">
          <p className="headline text-[clamp(2rem,4.4vw,3.2rem)]">
            <span className="text-faint">Nobody picks up a form.</span><br />People pick up a phone.
          </p>
        </div>
        <div className="flex flex-col gap-2 bg-blue p-5 text-[#111] sm:p-7 md:rule-t">
          <div className="mono text-[11px]">04 — {BRAND.productName}</div>
          <div className="headline mt-4 text-[2rem]">{BRAND.agentName}</div>
          <p className="text-[16px]">Calls everyone, in minutes.</p>
          <Pill tone="ink" className="mt-1 self-start !bg-[#111] !text-[#f4f4f1]">Answered</Pill>
        </div>
      </section>

      {/* Slide 4: meet Shail */}
      <section id="meet" className="frame mt-6 grid lg:grid-cols-[2fr_3fr]">
        <div className="flex flex-col lg:rule-r">
          <div className="p-5 sm:p-7">
            <Label>Meet {BRAND.agentName}</Label>
            <h2 className="headline mt-4 text-[clamp(2.6rem,5vw,3.6rem)]">Meet {BRAND.agentName}</h2>
            <p className="headline mt-5 max-w-[24ch] text-[clamp(1.25rem,2vw,1.5rem)]">
              She phones every attendee <span className="text-faint">and writes their answers straight back to your guest list.</span>
            </p>
          </div>
          <div className="relative mt-auto min-h-[180px] overflow-hidden rule-t">
            <Pill tone="ink" className="absolute left-5 top-4 z-10 sm:left-7">Built on Bolna</Pill>
            <AsciiWave cols={60} rows={20} seed={5} crest={0.5} className="absolute inset-x-0 bottom-0 text-ink/70" />
          </div>
        </div>
        <div className="rule-t lg:border-t-0">
          <PlayingCallLog />
        </div>
      </section>

      {/* Slide 5: how it works */}
      <section id="how" className="frame mt-6">
        <div className="rule-b p-5 sm:p-7">
          <Label>How it works</Label>
          <h2 className="headline mt-4 text-[clamp(1.8rem,3.6vw,2.6rem)]">
            From spreadsheet to full room, <span className="text-faint">with no one dialling.</span>
          </h2>
        </div>
        <ol className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-5">
          {[
            { k: 'Input', t: 'Guest list from Luma, Devfolio or a CSV', s: 'bg-paper' },
            { k: 'Calling', t: `${BRAND.agentName} calls, two at a time, 10 am to 8 pm`, s: 'bg-ink text-paper' },
            { k: 'Confirmed', t: 'Logs team, food and T-shirt size', s: 'bg-paper' },
            { k: 'Declined', t: 'Seat freed on the spot', s: 'bg-paper' },
            { k: 'Waitlist #1', t: 'Next person gets the seat and a call', s: 'bg-blue text-[#111]' },
          ].map((b, i) => (
            <li key={b.k} className={`flex min-h-[150px] flex-col justify-between gap-6 p-5 ${b.s}`}>
              <span className="mono text-[11px] opacity-70">{i + 1} · {b.k}</span>
              <span className="text-[17px] leading-snug">{b.t}</span>
            </li>
          ))}
        </ol>
        <p className="mono rule-t px-5 py-4 text-center text-[12px] text-muted">↻ Until every seat is filled. Unreachable guests get a retry at a better time.</p>
      </section>

      {/* Slide 9: hear Shail */}
      <section className="frame mt-6 grid lg:grid-cols-2">
        <div className="flex flex-col justify-between gap-8 p-5 sm:p-7 lg:rule-r">
          <Label>Hear {BRAND.agentName}</Label>
          <h2 className="headline text-[clamp(2.6rem,5.4vw,4.2rem)]">
            <span className="text-faint">Don&apos;t take our word for it.</span><br />Take her call.
          </h2>
        </div>
        <div className="flex flex-col justify-between gap-8 bg-blue p-5 text-[#111] sm:p-7">
          <Pill tone="ink" mono className="self-start !bg-[#111] !text-[#f4f4f1]">● Live demo</Pill>
          <div>
            <p className="max-w-[28ch] text-[20px] leading-snug">Enter your number and {BRAND.agentName} calls you in under a minute.</p>
            <ButtonLink href="/demo" className="mt-5 !bg-[#111] !text-[#f4f4f1] hover:!bg-[#111]/85">Get a call from {BRAND.agentName}</ButtonLink>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 rule-t p-5 sm:p-7 lg:rule-r">
          <span className="mono mr-2 text-[12px] text-muted">Speaks</span>
          <Pill mono>English</Pill><Pill>हिन्दी</Pill><Pill mono>Hinglish</Pill>
        </div>
        <ul className="grid grid-cols-1 gap-x-8 rule-t p-5 text-[15px] sm:grid-cols-2 sm:p-7">
          {['Calls only between 10 am and 8 pm', 'Consent at registration', 'Hands off to a human on request', 'No data sold, ever'].map((g) => (
            <li key={g} className="rule-b py-2.5"><span className="mr-3 text-muted">—</span>{g}</li>
          ))}
        </ul>
      </section>

      {/* Slide 11: pricing and roadmap */}
      <section id="pricing" className="frame mt-6">
        <div className="rule-b px-5 py-4 sm:px-7"><Label>How it makes money</Label></div>
        <div className="grid md:grid-cols-[1fr_1.6fr_1.4fr]">
          {PLANS.map((p, i) => (
            <div key={p.name} className={`flex min-h-[180px] flex-col gap-3 p-5 sm:p-7 ${p.blue ? 'bg-blue text-[#111]' : ''} ${i ? 'rule-t md:border-t-0' : ''}`}>
              <h3 className="headline text-[clamp(1.6rem,2.6vw,2.1rem)]">{p.name}</h3>
              <p className="max-w-[34ch] text-[15px]">{p.body}</p>
            </div>
          ))}
        </div>
        <div className="rule-t p-5 sm:p-7">
          <Label>Roadmap</Label>
          <ol className="relative mt-8 grid gap-8 sm:grid-cols-4 sm:gap-6">
            <span aria-hidden className="absolute left-2 right-0 top-[7px] hidden h-px bg-ink sm:block" />
            {ROADMAP.map((r) => (
              <li key={r.when} className="relative">
                <span className={`relative block size-[15px] rounded-full border-[1.5px] ${r.dot}`} />
                <div className="mono mt-4 text-[12px] font-medium uppercase">{r.when}</div>
                <p className={`mt-2 text-[15px] leading-snug ${r.faint ? 'text-faint' : ''}`}>{r.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
