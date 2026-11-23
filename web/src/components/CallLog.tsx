import { fmtDur } from '@/lib/format';
import { cx } from '@/lib/cx';
import { Pill } from './ui';

export interface Turn { who: 'agent' | 'caller'; text: string; at: number; lang: 'EN' | 'HI'; tags: string[] }

const HINDI = /\b(haan|han|nahi|nahin|hai|hain|hoon|kya|karo|mein|aap|theek|accha|acha|kal|shaam|pakka|chalega|abhi|baad|baje|log|aaunga|aaungi|shayad|bolo|ji|matlab|kaise|kitne)\b/gi;

/** EN or HI per turn: Devanagari, or two or more common Hindi words in Roman script. */
export function langOf(text: string): 'EN' | 'HI' {
  if (/[ऀ-ॿ]/.test(text)) return 'HI';
  return (text.match(HINDI)?.length ?? 0) >= 2 ? 'HI' : 'EN';
}

/** Splits a Bolna transcript ("assistant: …" / "user: …") into timed turns with extracted-answer tags. */
export function parseTranscript(transcript: string, durationSec: number | null, extracted: Record<string, unknown>): Turn[] {
  const rows = transcript.split('\n').map((l) => /^\s*(assistant|agent|bot|user|caller)\s*:\s*(.*)$/i.exec(l)).filter(Boolean) as RegExpExecArray[];
  const words = rows.map((m) => Math.max(3, m[2].split(/\s+/).length));
  const total = words.reduce((a, b) => a + b, 0) || 1;
  const span = Math.max(durationSec ?? 0, rows.length * 3);
  /** [tag, extracted value, what Shail's question must mention, how the answer must match]. */
  const esc = (v: string) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const want: [string, unknown, RegExp, (v: string, t: string) => boolean][] = [
    ['attending', extracted.intent ?? extracted.attendance, /joining|coming|attend|count on|आ रहे|aa rahe/i,
      (_v, t) => /\b(yes|yeah|haan|coming|sure|pakka|can't|cannot|not sure|nahi|shayad)\b|हाँ|नहीं|शायद/i.test(t)],
    ['team', extracted.team_size, /how many|कितने|kitne/i, (v, t) => new RegExp(`(^|\\D)${esc(v)}(\\D|$)`).test(t) || /\b(one|two|three|four|solo|ek|do|teen|chaar)\b/i.test(t)],
    ['food', extracted.food_pref, /veg|food|खाना|lunch/i, (v, t) => new RegExp(`(^|\\s)${esc(v)}\\b`, 'i').test(t)],
    ['t-shirt', extracted.tshirt_size, /t-shirt|size/i, (v, t) => new RegExp(`\\b${esc(v)}\\b`, 'i').test(t) || /medium|large|small|double xl/i.test(t)],
  ];
  const used = new Set<string>();
  let acc = 0;
  let lastAgent = '';
  return rows.map((m, i) => {
    const who = /assistant|agent|bot/i.test(m[1]) ? 'agent' : 'caller';
    const text = m[2].trim();
    const at = Math.round((acc / total) * span);
    acc += words[i];
    const tags: string[] = [];
    if (who === 'agent') lastAgent = text;
    else {
      for (const [k, v, asked, matches] of want) {
        if (v == null || used.has(k) || !asked.test(lastAgent)) continue;
        const val = String(v);
        if (!matches(val, text)) continue;
        tags.push(`${k}: ${k === 'attending' ? (val === 'confirmed' ? 'yes' : val === 'cancelled' ? 'no' : val) : val}`);
        used.add(k);
      }
    }
    return { who, text, at, lang: langOf(text), tags };
  });
}

/** The deck's call log: mono rows, speaker in caps, answers as blue pills. */
export function CallLog({ turns, agentName, callerName, live, className }: {
  turns: Turn[]; agentName: string; callerName: string; live?: boolean; className?: string;
}) {
  return (
    <ol className={cx('mono text-[13px]', className)}>
      {turns.map((t, i) => (
        <li key={i} className="grid grid-cols-[3.2rem_4.8rem_1fr] items-baseline gap-x-3 rule-b px-4 py-3 sm:grid-cols-[3.6rem_6rem_1fr_2rem]">
          <span className="text-muted">{fmtDur(t.at).padStart(5, '0')}</span>
          <span className={cx('truncate uppercase', t.who === 'agent' ? 'text-ink font-medium' : 'text-muted')}>
            {t.who === 'agent' ? agentName : callerName}
          </span>
          <span className="min-w-0 leading-relaxed">
            {t.text}
            {t.tags.map((tag) => <Pill key={tag} tone="blue" mono className="ml-2 align-middle">{tag}</Pill>)}
          </span>
          <span className="hidden text-right text-[10px] text-faint sm:block" title={t.lang === 'HI' ? 'Hindi or Hinglish' : 'English'}>{t.lang}</span>
        </li>
      ))}
      {live && (
        <li className="flex items-center gap-2 px-4 py-3 text-muted">
          <span className="size-1.5 animate-pulse rounded-full bg-blue" /> on the line
        </li>
      )}
    </ol>
  );
}
