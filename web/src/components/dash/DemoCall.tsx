'use client';
import { Loader2, Phone, PhoneCall, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { parseTranscript } from '@/components/CallLog';
import { Waveform } from '@/components/live/Motion';
import { BRAND } from '@/config/brand';
import { cx } from '@/lib/cx';
import { fmtDur } from '@/lib/format';

interface Live { status: string; transcript: string; durationSec?: number; extracted?: Record<string, unknown> | null; done: boolean; executionId?: string }
interface Status extends Live { followUp?: (Live & { name: string }) | null }

const PHASES = ['Queued', 'Ringing', 'On the line', 'Completed'] as const;
function phaseOf(status: string, done: boolean): number {
  const s = status.toLowerCase();
  if (done) return 3;
  if (s === 'in-progress' || s === 'answered') return 2;
  if (s === 'ringing' || s === 'initiated') return 1;
  return 0;
}

const LABELS: [string, string][] = [
  ['attendance', 'Attending'], ['team_name', 'Team'], ['team_size', 'Team size'], ['food_pref', 'Food'], ['tshirt_size', 'T-shirt'],
];

/** "Demo call" button + live panel: rings the presenter's phone through the real dialer and shows the call as it happens. */
export function DemoCallButton() {
  const [open, setOpen] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [since, setSince] = useState(0);
  const [live, setLive] = useState<Status | null>(null);
  const [finished, setFinished] = useState(false);
  const doneAt = useRef(0);
  const sawFollowUp = useRef(false);
  const [elapsed, setElapsed] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);

  const start = useCallback(async () => {
    setOpen(true); setStarting(true); setError(null); setNote(null); setLive(null); setElapsed(0); setFinished(false);
    doneAt.current = 0; sawFollowUp.current = false;
    try {
      const res = await fetch('/api/demo-call', { method: 'POST' });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? 'Could not start the demo call.');
      setSince(body.startedAt);
      if (body.queue?.note) setNote(String(body.queue.note));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setStarting(false);
    }
  }, []);

  // Poll while the panel is open: during the call, then a little longer in case a decline sets off a waitlist call.
  useEffect(() => {
    if (!open || !since || finished) return;
    let stop = false;
    const tick = async () => {
      try {
        const res = await fetch(`/api/demo-call?since=${since}`, { cache: 'no-store' });
        const body: Status = await res.json();
        if (stop || !res.ok) return;
        if (body.done && !doneAt.current) doneAt.current = Date.now();
        if (body.done && body.followUp && !sawFollowUp.current) { sawFollowUp.current = true; setElapsed(0); }
        setLive(body);
        // Stop once the call (and any waitlist call it set off) is over; give a decline 25 s to set one off.
        if (body.done && (body.followUp ? body.followUp.done : Date.now() - doneAt.current > 25_000)) setFinished(true);
      } catch { /* keep polling */ }
    };
    tick();
    const t = setInterval(tick, 1500);
    return () => { stop = true; clearInterval(t); };
  }, [open, since, finished]);

  // Local timer while on the line (Bolna's duration arrives with the final payload).
  const current: Live | null = live?.followUp && live.done ? live.followUp : live;
  const phase = current ? phaseOf(current.status, current.done) : 0;
  useEffect(() => {
    if (phase !== 2) return;
    const t = setInterval(() => setElapsed((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  const turns = live?.transcript ? parseTranscript(live.transcript, live.durationSec ?? elapsed, live.extracted ?? {}) : [];
  const fu = live?.followUp ?? null;
  const fuTurns = fu?.transcript ? parseTranscript(fu.transcript, fu.durationSec ?? elapsed, fu.extracted ?? {}) : [];
  useEffect(() => { scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' }); }, [turns.length, fuTurns.length, fu]);
  const answers = LABELS.filter(([k]) => live?.extracted?.[k] != null && live.extracted[k] !== '');
  const mates = Array.isArray(live?.extracted?.teammates) ? (live!.extracted!.teammates as { food_pref?: string; tshirt_size?: string }[]) : [];

  return (
    <>
      <motion.button whileTap={{ scale: 0.97 }} onClick={start} disabled={starting}
        className="relative inline-flex h-9 items-center gap-2 rounded-full bg-blue px-4 text-[14px] font-medium text-[#111] disabled:opacity-50">
        <span className="relative flex size-2"><span className="animate-ping-soft absolute inset-0 rounded-full bg-[#111]" /><span className="relative size-2 rounded-full bg-[#111]" /></span>
        <PhoneCall size={15} /> Demo call
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 flex justify-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button aria-label="Close demo call" className="absolute inset-0 bg-[#111]/50" onClick={() => setOpen(false)} />
            <motion.aside role="dialog" aria-label="Live demo call" initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 60, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 30 }}
              className="relative flex h-full w-full max-w-[560px] flex-col bg-[#111111] text-[#f1f1ec]">
              <div className="flex items-start justify-between gap-4 border-b border-white/10 p-6">
                <div>
                  <div className="mono text-[11px] text-white/50">Live demo · real phone call</div>
                  <h2 className="mt-1 text-[26px] tracking-[-0.02em]">{BRAND.agentName} is calling</h2>
                  <p className="text-[14px] text-white/60">DevSummit Bangalore · the presenter&apos;s phone</p>
                </div>
                <button onClick={() => setOpen(false)} aria-label="Close" className="rounded-full p-2 text-white/60 hover:bg-white/10 hover:text-white"><X size={18} /></button>
              </div>

              <div className="border-b border-white/10 px-6 py-5">
                <ol className="grid grid-cols-4 gap-2">
                  {PHASES.map((p, i) => (
                    <li key={p} className="flex flex-col gap-2">
                      <span className={cx('h-1 rounded-full transition-colors duration-500', i <= phase && (live || i === 0) ? 'bg-[#6b8fb8]' : 'bg-white/15')} />
                      <span className={cx('text-[12px]', i === phase ? 'text-white' : 'text-white/45')}>{p}</span>
                    </li>
                  ))}
                </ol>
                <div className="mt-5 flex items-center justify-between">
                  <div className="mono text-[40px] leading-none tracking-[-0.02em]">{fmtDur(current?.done ? current.durationSec ?? elapsed : elapsed)}</div>
                  {phase === 2 ? <Waveform bars={22} className="!h-12 text-[#6b8fb8]" />
                    : phase === 1 ? <Phone size={28} className="animate-ring text-[#6b8fb8]" />
                    : starting || (!live && !error) ? <Loader2 size={24} className="animate-spin text-white/50" /> : null}
                </div>
                {note && <p className="mt-3 text-[13px] text-[#6b8fb8]">Queued: {note}</p>}
                {error && <p className="mt-3 rounded-lg bg-white/10 px-3 py-2 text-[14px]">{error}</p>}
              </div>

              <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto p-6">
                {!turns.length && !error && (
                  <p className="pt-10 text-center text-[15px] text-white/45">
                    {phase < 2 ? 'Waiting for the phone to be answered…' : `The conversation appears here as ${BRAND.agentName} talks.`}
                  </p>
                )}
                <AnimatePresence initial={false}>
                  {turns.map((t, i) => (
                    <motion.div key={i} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                      className={cx('flex', t.who === 'agent' ? 'justify-start' : 'justify-end')}>
                      <div className="max-w-[85%]">
                        <div className={cx('rounded-2xl px-4 py-2.5 text-[15px] leading-snug',
                          t.who === 'agent' ? 'rounded-bl-sm bg-white/10' : 'rounded-br-sm bg-[#6b8fb8] text-[#111]')}>{t.text}</div>
                        <div className={cx('mt-1 flex flex-wrap gap-1.5 text-[11px] text-white/45', t.who !== 'agent' && 'justify-end')}>
                          <span>{t.who === 'agent' ? BRAND.agentName : 'Caller'}</span><span className="mono">{t.lang}</span>
                          {t.tags.map((tag) => <span key={tag} className="rounded-full bg-[#6b8fb8]/25 px-2 text-[#9db6d4]">{tag}</span>)}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {fu && (
                  <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-3 pt-2">
                    <div className="rounded-xl bg-[#6b8fb8] p-4 text-[#111]">
                      <div className="text-[13px] opacity-80">Seat freed · waitlist moves up</div>
                      <div className="mt-1 text-[17px] font-medium">{BRAND.agentName} is now calling {fu.name} from the waitlist</div>
                      <div className="mt-1 text-[13px] opacity-80">{fu.done ? 'Call finished' : phaseOf(fu.status, fu.done) === 2 ? 'On the line' : 'Ringing…'}</div>
                    </div>
                    {fuTurns.map((t, i) => (
                      <motion.div key={`fu-${i}`} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                        className={cx('flex', t.who === 'agent' ? 'justify-start' : 'justify-end')}>
                        <div className={cx('max-w-[85%] rounded-2xl px-4 py-2.5 text-[15px] leading-snug',
                          t.who === 'agent' ? 'rounded-bl-sm bg-white/10' : 'rounded-br-sm bg-[#6b8fb8] text-[#111]')}>{t.text}</div>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </div>

              {live?.done && (answers.length > 0 || mates.length > 0) && (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="border-t border-white/10 p-6">
                  <div className="text-[13px] text-white/50">Saved to the guest list</div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {answers.map(([k, label]) => (
                      <span key={k} className="rounded-full bg-white/10 px-3 py-1 text-[13px]">{label}: <b className="font-medium">{String(live.extracted![k])}</b></span>
                    ))}
                    {mates.map((m, i) => (
                      <span key={i} className="rounded-full bg-[#6b8fb8]/25 px-3 py-1 text-[13px]">Teammate {i + 2}: {[m.food_pref, m.tshirt_size].filter(Boolean).join(', ')}</span>
                    ))}
                  </div>
                </motion.div>
              )}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
