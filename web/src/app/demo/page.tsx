import type { Metadata } from 'next';
import { SiteHeader } from '@/components/landing/SiteChrome';
import { SignalLine } from '@/components/live/Dividers';
import { Reveal, RotatingText } from '@/components/live/Motion';
import { Label } from '@/components/ui';
import { BRAND } from '@/config/brand';
import { DemoCall } from './DemoCall';

export const metadata: Metadata = { title: `Hear ${BRAND.agentName}` };

const GUARDS = ['Calls only between 10 am and 8 pm', 'Consent before every call', 'Hands off to a human on request', 'No data sold, ever'];

export default function DemoPage() {
  return (
    <>
      <SiteHeader />
      <div className="mx-auto max-w-[1400px] px-4 pb-16 pt-28 sm:px-8">
        <section className="grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <div>
            <Reveal><Label>Hear {BRAND.agentName}</Label></Reveal>
            <Reveal delay={0.1}>
              <h1 className="headline mt-5 text-[clamp(2.8rem,6.4vw,5.6rem)]">
                <span className="text-faint">Don&apos;t take our word for it.</span><br />
                Take her call in <RotatingText items={['English.', 'हिन्दी.', 'Hinglish.']} every={2000} />
              </h1>
            </Reveal>
          </div>
          <ul className="text-[17px]">
            {GUARDS.map((g, i) => (
              <Reveal key={g} delay={0.2 + i * 0.08}><li className="flex gap-4 rule-b py-3"><span className="text-blue">●</span>{g}</li></Reveal>
            ))}
          </ul>
        </section>
        <Reveal delay={0.2} className="mt-12"><DemoCall /></Reveal>
      </div>
      <SignalLine />
    </>
  );
}
