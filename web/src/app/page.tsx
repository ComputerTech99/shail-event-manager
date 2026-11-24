import { PlayingCallLog } from '@/components/landing/PlayingCallLog';
import { SiteHeader } from '@/components/landing/SiteChrome';
import { FlowLoop } from '@/components/live/FlowLoop';
import { FullRoom } from '@/components/live/FullRoom';
import { LiveSeats } from '@/components/live/LiveSeats';
import { LiveWave } from '@/components/live/LiveWave';
import { CountUp, DrawLine, IstClock, Marquee, Reveal, RiseLetters, RotatingText } from '@/components/live/Motion';
import { NoShowStory } from '@/components/live/NoShowStory';
import { PhoneCall } from '@/components/live/PhoneCall';
import { BulkLines, FreeCap, PerSeatMeter } from '@/components/live/PlanVisuals';
import { SignalLine, SourceStrip, WordDrift } from '@/components/live/Dividers';
import * as motion from 'motion/react-client';
import { ButtonLink, Label, Pill } from '@/components/ui';
import { BRAND } from '@/config/brand';

const TICKER = [
  ['Aarav S.', 'Confirmed · veg · M', 'ink'],
  ['Tara V.', 'Waitlist → seat 112', 'blue'],
  ['Sneha R.', 'Declined · date clash', 'muted'],
  ['Meera J.', '“हाँ, पक्का आऊँगी”', 'ink'],
  ['Kabir M.', 'No answer · retry 2/3', 'muted'],
  ['Isha N.', 'Confirmed · non-veg · L', 'ink'],
  ['Dev P.', 'Callback · kal shaam 6 baje', 'muted'],
  ['Rohan K.', 'Waitlist → seat 87', 'blue'],
  ['Ananya S.', 'Confirmed · Jain · double XL', 'ink'],
] as const;

const FIXES = [
  { kind: 'Email', title: 'Reminder emails', note: 'Sent to everyone, opened by almost nobody.', verdict: 'Ignored' },
  { kind: 'Group chat', title: 'WhatsApp blasts', note: 'Muted by day two.', verdict: 'Muted' },
  { kind: 'By hand', title: 'Manual calling', note: 'Works until there are 300+ attendees.', verdict: "Doesn't scale" },
];

const PLANS = [
  { name: 'Free', who: 'Clubs and meetups', body: 'Student clubs and community meetups, up to a fixed attendee cap.' },
  { name: 'Pay per confirmed seat', who: 'Paid events and workshops', body: 'Organisers only pay when a seat is actually filled. Missed calls and declines cost nothing.', blue: true },
  { name: 'Plans', who: 'Conferences, HR, training', body: 'Bulk calling, team seats and integrations for organisers who run events every month.' },
];

const ROADMAP = [
  { when: 'Now', dot: 'bg-ink border-ink', body: 'Live on Bolna: confirm, collect, refill from the waitlist. English, Hindi and Hinglish.' },
  { when: 'Next', dot: 'bg-blue border-blue', body: 'Luma, Devfolio and Unstop integrations · Kannada · WhatsApp fallback' },
  { when: 'Then', dot: 'bg-paper border-ink', body: 'No-show prediction trained on real event data · QR check-in · feedback calls' },
  { when: 'Later', dot: 'bg-paper border-line', body: 'Clinics, coaching centres and any appointment-based business', faint: true },
];

const wrap = 'mx-auto max-w-[1400px] px-4 sm:px-8';

export default function Home() {
  return (
    <>
      <SiteHeader />

      {/* ───────── Hero: full screen, alive ───────── */}
      <section className="relative flex min-h-[100svh] flex-col overflow-hidden pt-20">
        <div className={`${wrap} flex w-full items-center justify-between pt-4`}>
          <Label>AI voice agent for events</Label>
          <span className="flex items-center gap-3 text-[12px]">
            <span className="relative flex size-2"><span className="animate-ping-soft absolute inset-0 rounded-full bg-blue" /><span className="relative size-2 rounded-full bg-blue" /></span>
            <span className="mono hidden text-muted sm:inline">{BRAND.agentName} is calling ·</span>
            <IstClock className="text-[12px] text-muted" />
          </span>
        </div>

        <div className={`${wrap} w-full`}>
          <h1 className="display -ml-[0.04em] text-[clamp(6rem,24vw,23rem)] font-normal leading-[0.82]">
            <RiseLetters text={BRAND.wordmark} delay={0.15} />
          </h1>
        </div>

        <div className={`${wrap} grid w-full flex-1 items-start gap-10 pb-10 pt-6 lg:grid-cols-[1.4fr_1fr]`}>
          <Reveal delay={0.6}>
            <p className="headline max-w-[20ch] text-[clamp(2rem,4.2vw,3.5rem)]">
              The voice agent that makes sure{' '}
              <RotatingText className="text-faint" items={['every seat gets used.', 'the waitlist keeps moving.', 'nobody dials by hand.', 'हर seat भर जाए.']} />
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/demo" className="h-12 px-6 text-[16px]">Get a call from {BRAND.agentName}</ButtonLink>
              <ButtonLink href="/login" tone="outline" className="h-12 px-6 text-[16px]">Open the dashboard</ButtonLink>
            </div>
          </Reveal>
          <Reveal delay={0.8} className="lg:justify-self-end">
            <LiveSeats cols={8} />
          </Reveal>
        </div>

        <div className="relative h-[clamp(150px,22vh,240px)] w-full overflow-hidden">
          <div className="absolute right-0 top-0 h-[62%] w-[34%] bg-blue" />
          <LiveWave cols={360} rows={26} seed={3} crest={0.46} className="absolute inset-x-0 bottom-0 text-ink/85" />
        </div>
      </section>

      {/* ───────── Live ticker ───────── */}
      <section className="band-dark py-4" aria-label="Calls happening now (example)">
        <Marquee speed={55}>
          {TICKER.map(([n, t, tone]) => (
            <span key={n} className="mono flex items-center gap-3 whitespace-nowrap px-8 text-[14px]">
              <span className={`size-2 rounded-full ${tone === 'blue' ? 'bg-blue' : tone === 'ink' ? 'bg-ink' : 'border border-muted'}`} />
              <span>{n}</span>
              <span className={tone === 'blue' ? 'text-blue' : tone === 'muted' ? 'text-muted' : ''}>{t}</span>
            </span>
          ))}
        </Marquee>
      </section>

      {/* ───────── Problem ───────── */}
      <section id="problem">
        <div className={`${wrap} grid gap-12 py-20 lg:grid-cols-2 lg:py-28`}>
          <div>
            <Reveal><Label>The problem</Label></Reveal>
            <Reveal delay={0.1}>
              <h2 className="headline mt-5 max-w-[16ch] text-[clamp(2.4rem,4.6vw,4rem)]">
                At free events, a huge share of registrants <span className="text-faint">never show up.</span>
              </h2>
            </Reveal>
            <Reveal delay={0.2} className="mt-10 flex items-end gap-4">
              <CountUp to={50} suffix="%" className="text-[clamp(5rem,11vw,9rem)] leading-[0.8] tracking-[-0.04em]" />
              <span className="mono mb-2 max-w-[18ch] text-[13px] text-muted">of seats at free events can sit empty (illustrative)</span>
            </Reveal>
            <ul className="mt-10">
              {['Food and swag ordered for people who never come', 'A "sold-out" room that looks half empty', 'Keen people stuck on the waitlist'].map((t, i) => (
                <Reveal key={t} delay={0.1 * i}>
                  <li className="flex items-baseline gap-5 rule-t py-5 text-[18px]"><span className="mono text-[12px] text-muted">0{i + 1}</span>{t}</li>
                </Reveal>
              ))}
            </ul>
          </div>
          <div className="flex items-center justify-center">
            <NoShowStory />
          </div>
        </div>
      </section>

      <WordDrift
        top={['Ignored', 'Muted', "Doesn't scale", 'Left on read', 'Unopened']}
        bottom={['Answered', 'Confirmed', 'Seat refilled', 'हाँ, आऊँगा', 'Waitlist moved']}
      />

      {/* ───────── Why fixes fail ───────── */}
      <section className={`${wrap} py-20 lg:py-28`}>
        <div className="grid divide-y divide-line md:grid-cols-3 md:divide-x md:divide-y-0">
          {FIXES.map((f, i) => (
            <Reveal key={f.title} delay={i * 0.12} className="flex h-full flex-col gap-4 bg-paper p-6 sm:p-8">
              <Label>{f.kind}</Label>
              <h3 className="headline relative mt-8 self-start text-[clamp(2rem,3.2vw,2.8rem)] text-faint">
                {f.title}
                <DrawLine delay={0.4 + i * 0.25} className="absolute left-0 right-0 top-[55%] h-[3px] bg-ink" />
              </h3>
              <p className="text-[17px]">{f.note}</p>
              <Pill className="mt-auto self-start">{f.verdict}</Pill>
            </Reveal>
          ))}
        </div>
        <div className="grid divide-y divide-line border-t border-line md:grid-cols-3 md:divide-x md:divide-y-0">
          <Reveal className="bg-paper p-6 sm:p-8 md:col-span-2">
            <p className="headline text-[clamp(2.4rem,5.4vw,4.6rem)]">
              <span className="text-faint">Nobody picks up a form.</span><br />People pick up a phone.
            </p>
          </Reveal>
          <Reveal delay={0.2} className="flex flex-col justify-between gap-6 bg-blue p-6 text-[#111] sm:p-8">
            <span className="animate-ring inline-block self-start text-[34px]">✆</span>
            <div>
              <div className="headline text-[2.4rem]">{BRAND.agentName}</div>
              <p className="text-[17px]">Calls everyone, in minutes.</p>
              <Pill tone="ink" className="mt-3 !bg-[#111] !text-[#f4f4f1]">● Answered</Pill>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ───────── Meet Shail: dark band ───────── */}
      <section id="meet" className="band-dark relative overflow-hidden">
        <LiveWave cols={360} rows={18} seed={7} crest={0.38} speed={0.7} className="absolute inset-x-0 bottom-0 text-ink/15" />
        <div className={`${wrap} relative grid items-center gap-14 py-20 lg:grid-cols-[1fr_1.3fr] lg:py-28`}>
          <Reveal><PhoneCall /></Reveal>
          <div>
            <Reveal><Label>Meet {BRAND.agentName}</Label></Reveal>
            <Reveal delay={0.1}>
              <h2 className="headline mt-5 text-[clamp(2.6rem,5vw,4.2rem)]">
                She phones every attendee <span className="text-faint">and writes their answers straight back to your list.</span>
              </h2>
            </Reveal>
            <Reveal delay={0.2} className="mt-8 flex flex-wrap gap-2">
              <Pill mono>English</Pill><Pill>हिन्दी</Pill><Pill mono>Hinglish</Pill><Pill tone="blue">Built on Bolna</Pill>
            </Reveal>
            <Reveal delay={0.3} className="mt-10 frame bg-panel">
              <PlayingCallLog />
            </Reveal>
          </div>
        </div>
      </section>

      {/* ───────── How it works ───────── */}
      <section id="how" className={`${wrap} py-20 lg:py-28`}>
        <Reveal><Label>How it works</Label></Reveal>
        <Reveal delay={0.1}>
          <h2 className="headline mt-5 text-[clamp(2.2rem,4.4vw,3.8rem)]">
            From spreadsheet to full room, <span className="text-faint">with no one dialling.</span>
          </h2>
        </Reveal>
        <Reveal delay={0.2} className="mt-12 hidden md:block"><FlowLoop /></Reveal>
        <ol className="mt-10 grid divide-y divide-line border-y border-line md:hidden">
          {[['Input', 'Guest list from Luma, Devfolio or a CSV'], ['Calling', `${BRAND.agentName} calls, two at a time`], ['Confirmed', 'Team, food and T-shirt saved'], ['Declined', 'Seat freed on the spot'], ['Waitlist #1', 'Next person gets the seat and a call']].map(([k, t], i) => (
            <Reveal key={k} delay={i * 0.08}>
              <li className={`flex flex-col gap-2 p-5 ${i === 1 ? 'bg-ink text-paper' : i === 4 ? 'bg-blue text-[#111]' : 'bg-paper'}`}>
                <span className="mono text-[11px] opacity-70">{k}</span><span className="text-[17px]">{t}</span>
              </li>
            </Reveal>
          ))}
        </ol>
        <p className="mono mt-6 text-center text-[12px] text-muted">↻ Until every seat is filled</p>
      </section>

      {/* ───────── Numbers band ───────── */}
      <section className="bg-blue text-[#111]">
        <div className={`${wrap} grid grid-cols-2 gap-px py-0 lg:grid-cols-4`}>
          {[
            { n: 2, s: '', l: 'calls at once, never more' },
            { n: 3, s: '', l: 'languages: English, हिन्दी, Hinglish' },
            { n: 10, s: ' hrs', l: 'a day, 10 am to 8 pm, never late' },
            { n: 100, s: '%', l: 'of freed seats offered to the waitlist' },
          ].map((x, i) => (
            <div key={x.l} className={`py-10 sm:py-14 ${i ? 'lg:border-l lg:border-[#111]/20 lg:pl-8' : ''} ${i % 2 ? 'border-l border-[#111]/20 pl-6 lg:pl-8' : ''}`}>
              <CountUp to={x.n} suffix={x.s} className="block text-[clamp(3.4rem,7vw,6rem)] leading-none tracking-[-0.04em]" />
              <p className="mono mt-3 max-w-[22ch] text-[12px]">{x.l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ───────── Hear Shail ───────── */}
      <section className={`${wrap} grid gap-12 py-20 lg:grid-cols-2 lg:py-28`}>
        <Reveal>
          <Label>Hear {BRAND.agentName}</Label>
          <h2 className="headline mt-5 text-[clamp(3rem,6.4vw,5.6rem)]">
            <span className="text-faint">Don&apos;t take our word for it.</span><br />Take her call.
          </h2>
          <ButtonLink href="/demo" className="mt-10 h-12 px-6 text-[16px]">Get a call from {BRAND.agentName}</ButtonLink>
        </Reveal>
        <Reveal delay={0.15} className="flex flex-col justify-end">
          <ul className="text-[18px]">
            {['Calls only between 10 am and 8 pm', 'Consent before every call', 'Hands off to a human on request', 'No data sold, ever'].map((g, i) => (
              <Reveal key={g} delay={0.1 * i}><li className="flex gap-4 rule-b py-4"><span className="text-blue">●</span>{g}</li></Reveal>
            ))}
          </ul>
        </Reveal>
      </section>

      <SourceStrip />

      {/* ───────── Pricing + roadmap ───────── */}
      <section id="pricing">
        <div className={`${wrap} py-20 lg:py-28`}>
          <Reveal><Label>How it makes money</Label></Reveal>
          <Reveal delay={0.05}>
            <h2 className="headline mt-5 max-w-[18ch] text-[clamp(2.4rem,4.6vw,4rem)]">
              Pay when a seat fills. <span className="text-faint">Not before.</span>
            </h2>
          </Reveal>
          <div className="mt-12 grid divide-y divide-line md:grid-cols-[1fr_1.4fr_1.2fr] md:divide-x md:divide-y-0">
            {PLANS.map((p, i) => (
              <Reveal key={p.name} delay={i * 0.12} className="h-full">
                <motion.div whileHover={{ y: -6 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                  className={`group flex h-full min-h-[380px] flex-col gap-3 p-6 sm:p-8 ${p.blue ? 'bg-blue text-[#111]' : 'bg-paper'}`}>
                  <div className="mono text-[11px] opacity-70">{p.who}</div>
                  <h3 className="headline text-[clamp(1.9rem,2.8vw,2.5rem)]">{p.name}</h3>
                  <p className="max-w-[34ch] text-[16px]">{p.body}</p>
                  <div className="mt-auto pt-8">{i === 0 ? <FreeCap /> : i === 1 ? <PerSeatMeter /> : <BulkLines />}</div>
                </motion.div>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-20"><Label>Roadmap</Label></Reveal>
          <ol className="relative mt-10 grid gap-10 sm:grid-cols-4 sm:gap-6">
            <DrawLine duration={1.6} className="absolute left-2 right-0 top-[7px] hidden h-px bg-ink sm:block" />
            {ROADMAP.map((r, i) => (
              <Reveal key={r.when} delay={0.3 + i * 0.25}>
                <li>
                  <span className={`relative block size-[15px] rounded-full border-[1.5px] ${r.dot}`} />
                  <div className="mono mt-4 text-[12px] font-medium uppercase">{r.when}</div>
                  <p className={`mt-2 text-[16px] leading-snug ${r.faint ? 'text-faint' : ''}`}>{r.body}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <SignalLine />

      {/* ───────── Closing ───────── */}
      <footer>
        <div className="grid lg:grid-cols-[1.2fr_1fr]">
          <div className="flex flex-col justify-center px-4 py-16 sm:px-8 lg:py-24">
            <Reveal>
              <p className="display text-[clamp(4.4rem,11vw,10rem)]">Every<br />seat, <span className="text-faint">filled.</span></p>
            </Reveal>
          </div>
          <div className="flex items-center justify-center bg-blue px-6 py-16">
            <FullRoom cols={12} rows={8} />
          </div>
        </div>
        <div className="band-dark">
          <div className={`${wrap} grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]`}>
            <div>
              <div className="text-[26px] font-medium tracking-[-0.02em]">{BRAND.wordmark}</div>
              <p className="mt-2 max-w-[30ch] text-[15px] text-muted">The voice agent that confirms your guests and refills every freed seat.</p>
              <ButtonLink href="/demo" tone="blue" className="mt-5">Get a call from {BRAND.agentName}</ButtonLink>
            </div>
            <nav aria-label="Product" className="text-[15px]">
              <Label>Product</Label>
              <ul className="mt-3 space-y-2">
                <li><a href="#how" className="hover:text-blue">How it works</a></li>
                <li><a href="#pricing" className="hover:text-blue">Pricing</a></li>
                <li><a href="/demo" className="hover:text-blue">Hear {BRAND.agentName}</a></li>
                <li><a href="/login" className="hover:text-blue">Organiser sign in</a></li>
              </ul>
            </nav>
            <div className="text-[15px]">
              <Label>Built by</Label>
              <p className="mt-3">{BRAND.team}</p>
              <ul className="mt-1 space-y-1 text-muted">{BRAND.members.map((m) => <li key={m}>{m}</li>)}</ul>
            </div>
            <div className="text-[15px]">
              <Label>Code</Label>
              <a href={`https://${BRAND.repo}`} className="mono mt-3 block break-all text-[13px] hover:text-blue">{BRAND.repo}</a>
              <p className="mt-3 text-muted">Built on Bolna and Firebase.</p>
            </div>
          </div>
          <div className={`${wrap} mono flex flex-wrap justify-between gap-2 rule-t py-5 text-[11px] text-muted`}>
            <span>© 2026 {BRAND.productName} · {BRAND.tagline}</span>
            <span>Bengaluru · calls 10 am to 8 pm IST</span>
          </div>
        </div>
      </footer>
    </>
  );
}
