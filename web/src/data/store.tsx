'use client';
/**
 * The single client data layer. Every screen reads through `useData()`.
 * Mock mode runs the self-animating demo in the browser. Live mode (after the backend work) will poll
 * a server route that reads Firestore with firebase-admin; the browser never talks to Firestore.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DEMO_EVENT } from './config';
import { createMockSource, type MockSetup } from './mock';
import type { Call, DataState, EventConfig, GuestInput, Source } from './types';

export type Notice = { text: string; tone: 'ok' | 'error' } | null;

interface Ctx extends DataState {
  pending: Record<string, boolean>;
  notice: Notice;
  callNow(registrantId: string): Promise<void>;
  retry(call: Call): Promise<void>;
  promote(registrantId: string): Promise<void>;
  launch(event: EventConfig, guests: GuestInput[]): Promise<void>;
  dismissNotice(): void;
}

const initial: DataState = {
  registrants: [], calls: [], callQueue: [], seatEvents: [], feedback: [], promptVersions: [], event: null,
  ready: false, error: null, source: 'mock',
};

const DataCtx = createContext<Ctx | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DataState>(initial);
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState<Notice>(null);
  const src = useRef<Source | null>(null);

  const emit = useCallback((patch: Partial<DataState>) => setState((s) => ({ ...s, ...patch })), []);
  const start = useCallback((setup?: MockSetup) => {
    src.current?.stop();
    src.current = createMockSource(emit, setup);
  }, [emit]);

  useEffect(() => {
    start();
    return () => src.current?.stop();
  }, [start]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 4500);
    return () => clearTimeout(t);
  }, [notice]);

  const run = useCallback(async (key: string, ok: string, fn: (s: Source) => Promise<unknown>) => {
    if (!src.current) return;
    setPending((p) => ({ ...p, [key]: true }));
    try {
      await fn(src.current);
      setNotice({ text: ok, tone: 'ok' });
    } catch (e) {
      setNotice({ text: e instanceof Error ? e.message : String(e), tone: 'error' });
    } finally {
      setPending((p) => {
        const next = { ...p };
        delete next[key];
        return next;
      });
    }
  }, []);

  const nameOf = useCallback((id: string) => state.registrants.find((r) => r.id === id)?.name ?? id, [state.registrants]);

  const value = useMemo<Ctx>(() => ({
    ...state,
    pending,
    notice,
    callNow: (id) => run(`call:${id}`, `${nameOf(id)} is in the call queue.`, (s) => s.placeCall({ registrantId: id, reason: 'call_now' })),
    retry: (c) => run(`call:${c.registrantId}`, `Retry for ${c.name} is in the call queue.`, (s) =>
      s.placeCall({ registrantId: c.registrantId, reason: 'retry', retryOfCallId: c.id })),
    promote: (id) => run(`promote:${id}`, `${nameOf(id)} moved off the waitlist.`, (s) => s.promote(id)),
    launch: async (event, guests) => {
      start({ event, guests });
      setNotice({ text: `${event.name} is live. Calling ${guests.length} guests.`, tone: 'ok' });
    },
    dismissNotice: () => setNotice(null),
  }), [state, pending, notice, run, nameOf, start]);

  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>;
}

export function useData(): Ctx {
  const v = useContext(DataCtx);
  if (!v) throw new Error('useData must be used inside <DataProvider>');
  return v;
}

/** Re-renders every `ms`; drives clocks and elapsed timers. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(0); // 0 on the server; real time after mount
  useEffect(() => {
    const first = setTimeout(() => setNow(Date.now()), 0);
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => { clearTimeout(first); clearInterval(t); };
  }, [ms]);
  return now;
}

export function useEvent(): EventConfig {
  return useData().event ?? DEMO_EVENT;
}
