'use client';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { BRAND } from '@/config/brand';
import { Waveform } from './Motion';

const LINES = [
  { lang: 'English', text: `Hi Aarav! This is ${BRAND.agentName} from the DevSummit team.` },
  { lang: 'Hinglish', text: 'Haan haan, sun pa raha hoon. Bolo!' },
  { lang: 'हिन्दी', text: 'बढ़िया! आप Saturday को आ रहे हैं ना?' },
  { lang: 'Hinglish', text: 'Pakka aaunga. Veg khaana, medium T-shirt.' },
  { lang: 'English', text: "Done. You're all set. See you Saturday!" },
];

/** A phone on a live call: rings, picks up, then talks through English, Hindi and Hinglish. */
export function PhoneCall() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(-1); // -1 = ringing
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((x) => (x >= LINES.length - 1 ? -1 : x + 1)), 2600);
    const c = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => { clearInterval(t); clearInterval(c); };
  }, [reduce]);
  const shown = reduce ? 0 : i;
  const ringing = shown < 0;
  const caller = shown % 2 === 1;
  return (
    <div className="relative mx-auto w-full max-w-[340px] rounded-[44px] border border-[#f1f1ec]/25 bg-[#0b0b0b] p-3 shadow-none">
      <div className="rounded-[34px] border border-[#f1f1ec]/10 bg-[#161615] px-6 pb-8 pt-10 text-[#f1f1ec]">
        <div className="mx-auto mb-8 h-1.5 w-20 rounded-full bg-[#f1f1ec]/15" />
        <div className="mono text-center text-[11px] text-[#f1f1ec]/50">{ringing ? 'Incoming call' : `On call · 00:${String(secs % 60).padStart(2, '0')}`}</div>
        <div className="mt-3 flex justify-center">
          <span className="relative grid size-20 place-items-center rounded-full bg-[#6b8fb8] text-[28px] text-[#111]">
            {ringing && <span className="animate-ping-soft absolute inset-0 rounded-full bg-[#6b8fb8]" />}
            <span className="relative">S</span>
          </span>
        </div>
        <div className="mt-4 text-center text-[24px] tracking-[-0.02em]">{BRAND.agentName}</div>
        <div className="mono text-center text-[11px] text-[#f1f1ec]/50">DevSummit Bangalore</div>
        <div className={`mt-6 flex justify-center ${caller ? 'text-[#f1f1ec]/40' : 'text-[#6b8fb8]'}`}>
          <Waveform bars={26} active={!ringing} />
        </div>
        <div className="mt-4 h-[84px]">
          <AnimatePresence mode="wait">
            {!ringing && (
              <motion.div key={shown} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35 }} className="text-center">
                <div className="mono text-[10px] text-[#f1f1ec]/45">{caller ? 'AARAV' : BRAND.agentName.toUpperCase()} · {LINES[shown].lang}</div>
                <p className="mt-1.5 text-[16px] leading-snug">{LINES[shown].text}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="mt-4 flex justify-center gap-10">
          <span className="grid size-12 place-items-center rounded-full bg-[#f1f1ec]/10 text-[18px]">✕</span>
          <span className={`grid size-12 place-items-center rounded-full bg-[#6b8fb8] text-[18px] text-[#111] ${ringing ? 'animate-ring' : ''}`}>✆</span>
        </div>
      </div>
    </div>
  );
}
