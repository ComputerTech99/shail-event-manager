'use client';
import { useEffect, useRef } from 'react';
import { BRAND } from '@/config/brand';
import { Marquee } from './Motion';

/** Two rows of display-size words drifting in opposite directions. Divider after the problem. */
export function WordDrift({ top, bottom }: { top: string[]; bottom: string[] }) {
  const row = (words: string[], faintEvery: number) => words.map((w, i) => (
    <span key={w + i} className="flex items-center whitespace-nowrap">
      <span className={`headline px-6 text-[clamp(2.8rem,7vw,6rem)] ${i % faintEvery ? 'text-faint' : ''}`}>{w}</span>
      <span className={`size-[clamp(14px,1.6vw,22px)] rounded-full ${i % 3 === 2 ? 'bg-blue' : i % 3 === 1 ? 'border-[1.5px] border-ink' : 'bg-ink'}`} />
    </span>
  ));
  return (
    <section aria-hidden className="overflow-hidden rule-t rule-b py-6">
      <Marquee speed={60}>{row(top, 2)}</Marquee>
      <Marquee speed={70} reverse className="mt-2">{row(bottom, 2)}</Marquee>
    </section>
  );
}

/** Blue strip of the places guest lists come from. Divider before pricing. */
export function SourceStrip() {
  const items = ['Luma', 'Devfolio', 'Unstop', 'Google Forms', 'Eventbrite', 'Typeform', 'Any CSV', 'English', 'हिन्दी', 'Hinglish'];
  return (
    <section aria-label="Works with" className="bg-blue py-5 text-[#111]">
      <Marquee speed={45} reverse>
        {items.map((t) => (
          <span key={t} className="flex items-center gap-8 whitespace-nowrap px-8 text-[clamp(1.2rem,2vw,1.6rem)]">
            {t}<span className="mono text-[13px] opacity-60">✦</span>
          </span>
        ))}
      </Marquee>
    </section>
  );
}

/**
 * The live voice signal: a full-width line that speaks. Two calls' worth of waveform drawn on a canvas
 * so it costs nothing; the divider before the footer.
 */
export function SignalLine() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const css = getComputedStyle(cv);
    const draw = (ms: number) => {
      const dpr = devicePixelRatio || 1;
      const w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const t = ms / 1000;
      const lines = [
        { color: css.getPropertyValue('--ink').trim() || '#111', amp: 0.34, speed: 1.6, lw: 2 },
        { color: css.getPropertyValue('--blue').trim() || '#6b8fb8', amp: 0.24, speed: -1.1, lw: 3 },
      ];
      for (const L of lines) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 3) {
          const u = x / w;
          // speech comes in bursts: an envelope that drifts along the line
          const env = Math.max(0, Math.sin(u * 7 - t * 0.9 * Math.sign(L.speed)) ** 3) * (0.35 + 0.65 * Math.abs(Math.sin(u * 2.3 + t * 0.4)));
          const y = h / 2 + Math.sin(u * 120 + t * 9 * L.speed) * Math.sin(u * 37 - t * 4) * env * L.amp * h;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = L.color;
        ctx.lineWidth = L.lw;
        ctx.stroke();
      }
      if (!still) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <section className="relative rule-t rule-b" aria-label={`${BRAND.agentName} on the line`}>
      <canvas ref={ref} className="block h-[clamp(120px,16vw,200px)] w-full" aria-hidden />
      <div className="mono pointer-events-none absolute inset-x-0 top-3 flex justify-between px-4 text-[11px] text-muted sm:px-8">
        <span className="flex items-center gap-2"><span className="size-1.5 animate-pulse rounded-full bg-blue" />Live · 2 calls on the line</span>
        <span>{BRAND.agentName} · English · हिन्दी · Hinglish</span>
      </div>
    </section>
  );
}
