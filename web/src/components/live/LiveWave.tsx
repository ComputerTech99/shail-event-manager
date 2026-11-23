'use client';
import { useEffect, useRef } from 'react';
import { cx } from '@/lib/cx';

const RAMP = ' .:;,1ls5S0$';

/** The deck's ASCII wave, flowing. Writes text straight into a <pre> at ~14 fps, no React re-renders. */
export function LiveWave({ cols = 160, rows = 22, seed = 1, crest = 0.45, speed = 1, className }: {
  cols?: number; rows?: number; seed?: number; crest?: number; speed?: number; className?: string;
}) {
  const ref = useRef<HTMLPreElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // fixed per-cell noise so the texture shimmers instead of flickering
    const noise = Array.from({ length: cols * rows }, (_, i) => {
      const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
      return x - Math.floor(x);
    });
    let raf = 0;
    let last = 0;
    const draw = (ms: number) => {
      const t = (ms / 1000) * speed;
      let out = '';
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const u = x / cols;
          const h = crest + 0.16 * Math.sin(u * 6.3 + seed + t * 0.8) + 0.1 * Math.sin(u * 14.7 - t * 1.3 + seed * 2) + 0.05 * Math.sin(u * 35 + t * 2.1);
          const depth = y / rows - (1 - h);
          const n = noise[y * cols + x];
          if (depth < -0.08) { out += n > 0.985 - 0.01 * Math.sin(t + x) ? '.' : ' '; continue; }
          const d = Math.min(1, Math.max(0, (depth + 0.08) * 2.3 + (n - 0.5) * 0.4 + 0.08 * Math.sin(t * 3 + n * 6)));
          out += RAMP[Math.min(RAMP.length - 1, Math.floor(d * RAMP.length))];
        }
        out += '\n';
      }
      el.textContent = out;
    };
    const loop = (ms: number) => {
      if (ms - last > 70) { draw(ms); last = ms; }
      raf = requestAnimationFrame(loop);
    };
    if (still) draw(0);
    else raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [cols, rows, seed, crest, speed]);
  return <pre ref={ref} aria-hidden className={cx('mono pointer-events-none select-none overflow-hidden text-[8px] leading-[9px]', className)} />;
}
