import type { Metadata } from 'next';
import { SiteHeader } from '@/components/landing/SiteChrome';
import { Label } from '@/components/ui';
import { BRAND } from '@/config/brand';
import { DemoCall } from './DemoCall';

export const metadata: Metadata = { title: `Hear ${BRAND.agentName}` };

const GUARDS = ['Calls only between 10 am and 8 pm', 'Consent before every call', 'Hands off to a human on request', 'No data sold, ever'];

export default function DemoPage() {
  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-10 pt-20 sm:px-8">
      <SiteHeader />
      <section className="frame grid lg:grid-cols-[1.3fr_1fr]">
        <div className="p-5 sm:p-7 lg:rule-r">
          <Label>Hear {BRAND.agentName}</Label>
          <h1 className="headline mt-4 text-[clamp(2.6rem,6vw,4.6rem)]">
            <span className="text-faint">Don&apos;t take our word for it.</span><br />Take her call.
          </h1>
        </div>
        <ul className="rule-t p-5 text-[15px] sm:p-7 lg:border-t-0">
          {GUARDS.map((g) => <li key={g} className="rule-b py-2.5"><span className="mr-3 text-muted">—</span>{g}</li>)}
        </ul>
      </section>
      <div className="mt-6"><DemoCall /></div>
    </div>
  );
}
