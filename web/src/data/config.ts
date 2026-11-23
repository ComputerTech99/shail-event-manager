import type { EventConfig } from './types';

/** Mock (self-animating demo event) vs live (server-side Firestore, wired after the backend work). */
export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== 'false';

/** Bolna concurrent-call limit enforced by the backend dialer. */
export const MAX_CONCURRENT_CALLS = 2;

/** The demo event the mock runs until an organiser sets up their own. */
export const DEMO_EVENT: EventConfig = {
  type: 'conference',
  name: 'DevSummit Bangalore',
  date: 'Sat 29 Nov',
  venue: 'Bengaluru',
  capacity: 40,
  lumaUrl: null,
  jobs: { confirmByCall: true, fillFromWaitlist: true, collectFoodTshirt: true, feedbackEmail: true },
};
