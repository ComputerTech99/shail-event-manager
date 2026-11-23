/** Numbers and lines for the organiser board (deck slide 8). Pure functions over DataState. */
import { fmtDur } from '@/lib/format';
import { outcomeOf } from './normalize';
import { latestCallBy } from './selectors';
import type { Call, Registrant, SeatEvent } from './types';

export function boardStats(registrants: Registrant[], calls: Call[]) {
  const latest = latestCallBy(calls);
  const n = (f: (r: Registrant) => boolean) => registrants.filter(f).length;
  return {
    confirmed: n((r) => r.status === 'confirmed'),
    declined: n((r) => r.status === 'cancelled' || r.status === 'declined'),
    unreachable: n((r) => {
      if (r.status === 'confirmed' || r.status === 'cancelled' || r.status === 'declined') return false;
      const c = latest.get(r.id);
      return !!c && ['no_answer', 'busy', 'failed'].includes(outcomeOf(c));
    }),
    waitlisted: n((r) => r.status === 'waitlist'),
    live: calls.filter((c) => outcomeOf(c) === 'live').length,
  };
}

export const shortName = (name: string) => {
  const [f, ...rest] = name.split(' ');
  return rest.length ? `${f} ${rest[rest.length - 1][0]}.` : f;
};

const sizeWord: Record<string, string> = { XS: 'XS', S: 'S', M: 'M', L: 'L', XL: 'XL', XXL: 'XXL' };

export interface FeedLine { id: string; callId: string; name: string; at: number; text: string; tone: 'ink' | 'muted' | 'blue' }

/** One line per call, newest first: "Confirmed · veg · M", "No answer · retry 2/3", "Waitlist → seat". */
export function feedLines(calls: Call[], registrants: Registrant[], seatEvents: SeatEvent[], limit = 8): FeedLine[] {
  const promoted = new Set(seatEvents.filter((e) => e.type === 'waitlist_called').map((e) => e.toRegistrantId));
  const perPerson = new Map<string, number>();
  const attempt = new Map<string, number>();
  for (const c of [...calls].sort((a, b) => a.startedAt - b.startedAt)) {
    const n = (perPerson.get(c.registrantId) ?? 0) + 1;
    perPerson.set(c.registrantId, n);
    attempt.set(c.id, n);
  }
  return calls.slice(0, limit).map((c) => {
    const r = registrants.find((x) => x.id === c.registrantId);
    const o = outcomeOf(c);
    const x = c.extractedData;
    let text = '';
    let tone: FeedLine['tone'] = 'muted';
    if (o === 'live') { text = c.durationSec ? `On the line · ${fmtDur(c.durationSec)}` : 'Ringing'; tone = 'ink'; }
    else if (o === 'no_answer' || o === 'busy' || o === 'failed') {
      const n = attempt.get(c.id) ?? 1;
      text = `${o === 'busy' ? 'Busy' : o === 'failed' ? 'Call failed' : 'No answer'} · retry ${Math.min(n, 3)}/3`;
    } else if (x.intent === 'confirmed' || x.attendance === 'confirmed') {
      if (r && promoted.has(r.id)) { text = 'Waitlist → confirmed seat'; tone = 'blue'; }
      else { text = ['Confirmed', x.food_pref, x.tshirt_size && sizeWord[String(x.tshirt_size)]].filter(Boolean).join(' · '); tone = 'ink'; }
    } else if (x.intent === 'maybe' || x.attendance === 'maybe') text = 'Maybe · callback booked';
    else if (x.intent === 'cancelled' || x.attendance === 'declined') text = `Declined${x.reason ? ` · ${String(x.reason).replace(/\.$/, '').toLowerCase()}` : ''}`;
    else text = 'Completed';
    return { id: `${c.id}`, callId: c.id, name: shortName(c.name), at: c.startedAt, text, tone };
  });
}

/** Grouped reasons people gave for letting their seat go. */
export function dropoutReasons(registrants: Registrant[], calls: Call[]) {
  const m = new Map<string, number>();
  const label = (s: string) => {
    const t = s.toLowerCase();
    if (/clash|interview|exam|date|internship/.test(t)) return 'Date clash';
    if (/travel|ticket|train|far|expensive/.test(t)) return 'Travel';
    if (/sick|unwell|ill|health/.test(t)) return 'Unwell';
    if (/team/.test(t)) return 'Team split';
    return 'Plans changed';
  };
  for (const r of registrants) {
    if (r.status !== 'cancelled' && r.status !== 'declined') continue;
    const call = calls.find((c) => c.registrantId === r.id && c.extractedData.reason);
    const reason = String(call?.extractedData.reason ?? r.notes ?? '');
    const k = label(reason);
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m.entries()].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count);
}
