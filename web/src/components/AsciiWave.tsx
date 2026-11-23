import { cx } from '@/lib/cx';

const RAMP = " .:;,1ls5S0$";

function waveLines(cols: number, rows: number, seed: number, crest: number): string[] {
  const lines: string[] = [];
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let y = 0; y < rows; y++) {
    let line = '';
    for (let x = 0; x < cols; x++) {
      const t = x / cols;
      const h = crest + 0.18 * Math.sin(t * 6.3 + seed) + 0.12 * Math.sin(t * 15.1 + seed * 2) + 0.06 * Math.sin(t * 37 + seed);
      const depth = y / rows - (1 - h);
      if (depth < -0.08) { line += rnd() > 0.985 ? '.' : ' '; continue; }
      const d = Math.min(1, Math.max(0, (depth + 0.08) * 2.2 + (rnd() - 0.5) * 0.35));
      line += RAMP[Math.min(RAMP.length - 1, Math.floor(d * RAMP.length))];
    }
    lines.push(line);
  }
  return lines;
}

/** Decorative ASCII-art wave, as printed across the deck. Deterministic, so server and client match. */
export function AsciiWave({ cols = 120, rows = 18, seed = 1, className, crest = 0.45 }: {
  cols?: number; rows?: number; seed?: number; className?: string; crest?: number;
}) {
  const lines = waveLines(cols, rows, seed, crest);
  return (
    <pre aria-hidden className={cx('mono pointer-events-none select-none overflow-hidden text-[8px] leading-[9px]', className)}>
      {lines.join('\n')}
    </pre>
  );
}
