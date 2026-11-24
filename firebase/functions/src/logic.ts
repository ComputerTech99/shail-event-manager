/**
 * Pure business rules (no Firestore), ported from the Apps Script backend.
 * Everything here is unit-tested in test/logic.test.ts.
 */

export type Status = "registered" | "confirmed" | "maybe" | "declined" | "waitlist" | "cancelled";

export interface Note { at: string; text: string }

export interface Registrant {
  id: string;
  eventId: string;
  name: string;
  phone: string;
  status: Status;
  teamName: string | null;
  teamSize: number | null;
  foodPref: string | null;
  tshirtSize: string | null;
  notes: Note[];
  waitlistRank: number | null;
  callbackTime: string | null;
  /** Preferred call language: "english". */
  language: string | null;
}

export interface EventInfo {
  id: string;
  /** Full event name, spoken by Shail as {event_name}. */
  name: string;
  /** Local event date "YYYY-MM-DD" (legacy: free text, spoken as-is). */
  date: string;
  /** ISO start instant, if known (e.g. from Luma). */
  startAt: string | null;
  /** IANA timezone of the event. */
  timezone: string;
  /** Short, speakable venue, spoken as {venue}. */
  venue: string;
  fullAddress: string | null;
  capacity: number;
  maxTeamSize: number;
  /** Master switch: launch and the dialer only call guests of enabled events. */
  enabled: boolean;
  /** Facts Shail may use to answer questions (timings, check-in, food, parking, what to bring). Optional. */
  info?: string | null;
}

/** Longest event_info we send per call: keeps the prompt small and the reply fast. */
export const MAX_EVENT_INFO = 1200;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** "2026-12-13" → "Saturday, 13 December 2026" (in the event's timezone). Free text passes through. */
export function spokenDate(e: Pick<EventInfo, "date" | "startAt" | "timezone">): string {
  const tz = e.timezone || "Asia/Kolkata";
  let instant: Date | null = null;
  if (e.startAt && !Number.isNaN(Date.parse(e.startAt))) instant = new Date(e.startAt);
  else if (ISO_DATE.test(e.date)) instant = new Date(`${e.date}T12:00:00Z`);
  if (!instant) return e.date;
  const parts = new Intl.DateTimeFormat("en-GB", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: ISO_DATE.test(e.date) && !e.startAt ? "UTC" : tz,
  }).formatToParts(instant);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("weekday")}, ${get("day")} ${get("month")} ${get("year")}`;
}

/** Shail's call variables, derived from the registrant and their event. */
export function callVariables(r: Pick<Registrant, "id" | "name">, e: EventInfo | null): Record<string, string> {
  return {
    name: r.name,
    first_name: r.name.trim().split(/\s+/)[0] || "there",
    registrant_id: r.id,
    event_name: e?.name ?? "",
    event_date: e ? spokenDate(e) : "",
    venue: e?.venue ?? "",
    event_info: (e?.info ?? "").trim().slice(0, MAX_EVENT_INFO),
  };
}

/** Agent-facing field names (snake_case, as in the tool schema) → Firestore fields. */
export const FIELD_TO_DOC = {
  status: "status",
  team_name: "teamName",
  team_size: "teamSize",
  food_pref: "foodPref",
  tshirt_size: "tshirtSize",
  notes: "notes",
  callback_time: "callbackTime",
  language: "language",
} as const;
export type AgentField = keyof typeof FIELD_TO_DOC;

/** Questions Shail asks, in call-flow order. */
export const QUESTION_FIELDS = ["status", "team_name", "team_size", "food_pref", "tshirt_size"] as const;

export const TSHIRT_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
export const DEFAULT_MAX_TEAM_SIZE = 4;

export type Result<T> = { ok: true; value: T } | { ok: false; message: string };

export function normaliseId(id: unknown): string {
  return String(id ?? "").trim().toUpperCase();
}

/** "solo", "just me", "akela"…: a team of one. A real team name containing "solo" ("Solo Coders") is not. */
export function isSolo(v: unknown): boolean {
  return /^(solo|alone|just me|only me|me alone|akela|akeli|akele|अकेला|अकेली|अकेले)$/i.test(String(v ?? "").trim());
}

export function isAgentField(f: string): f is AgentField {
  return Object.prototype.hasOwnProperty.call(FIELD_TO_DOC, f);
}

// ------------------------------------------------------------------ spoken answers (English, Hindi, Hinglish)

/** Lower-case words, keeping Devanagari letters and vowel marks. */
function tokens(v: string): string[] {
  return v.toLowerCase().split(/[^\p{L}\p{M}\p{N}-]+/u).filter(Boolean);
}
/** True if any phrase occurs as whole words in the text. */
function has(v: string, phrases: string[]): boolean {
  const t = ` ${tokens(v).join(" ")} `;
  return phrases.some((p) => t.includes(` ${tokens(p).join(" ")} `));
}

const MAYBE = ["maybe", "not sure", "shayad", "shaayad", "शायद", "pata nahi", "pata nahin", "पता नहीं", "dekhte hain", "देखते हैं", "sure nahi"];
const DECLINED = [
  "no", "nope", "declined", "not coming", "can't come", "cannot come", "won't", "nahi", "nahin", "nai", "नहीं", "नही",
];
const CONFIRMED = [
  "yes", "yeah", "yep", "sure", "definitely", "confirmed", "attending", "coming", "haan", "han", "haa", "ha", "ji",
  "हाँ", "हां", "जी", "pakka", "पक्का", "aaunga", "aaungi", "aaenge", "aayenge", "aa raha", "aa rahi", "aa rahe",
  "आऊँगा", "आऊंगा", "आऊँगी", "आऊंगी", "आ रहा", "आ रही",
];

/** Attendance from a spoken answer. "Not sure" beats "no", which beats "yes" ("nahi aa paunga" has no yes-word). */
export function statusFrom(v: string): Status | null {
  if (has(v, MAYBE)) return "maybe";
  if (has(v, DECLINED)) return "declined";
  if (has(v, CONFIRMED)) return "confirmed";
  return null;
}

export function foodFrom(v: string): string | null {
  if (has(v, ["non-veg", "non veg", "nonveg", "non-vegetarian", "non vegetarian", "maansahari", "mansahari", "मांसाहारी", "नॉन वेज", "नॉन-वेज", "नॉनवेज"])) return "non-veg";
  if (has(v, ["jain", "जैन"])) return "jain";
  if (has(v, ["veg", "vegetarian", "shakahari", "shaakahari", "शाकाहारी", "वेज"])) return "veg";
  return null;
}

const SIZE_WORDS: Record<string, string> = {
  EXTRASMALL: "XS", SMALL: "S", MEDIUM: "M", LARGE: "L", EXTRALARGE: "XL", "2XL": "XXL", DOUBLEXL: "XXL",
  DOUBLEEXTRALARGE: "XXL", XXLARGE: "XXL",
  "स्मॉल": "S", "मीडियम": "M", "मिडियम": "M", "लार्ज": "L", "एक्सएल": "XL", "एक्स्ट्रालार्ज": "XL", "डबलएक्सएल": "XXL",
};

const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, solo: 1,
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, akela: 1, akeli: 1, akele: 1,
  "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5, "पाँच": 5, "अकेला": 1, "अकेली": 1,
};

export function normalise(field: AgentField, raw: unknown, maxTeamSize = DEFAULT_MAX_TEAM_SIZE): Result<string | number> {
  const v = String(raw ?? "").trim();
  if (!v) return { ok: false, message: "Value is empty. Ask the caller again." };
  const low = v.toLowerCase();
  switch (field) {
    case "status": {
      if (low === "registered") return { ok: true, value: "registered" };
      const s = statusFrom(v);
      return s ? { ok: true, value: s } : { ok: false, message: "Status must be confirmed, maybe or declined." };
    }
    case "food_pref": {
      const f = foodFrom(v);
      return f ? { ok: true, value: f } : { ok: false, message: "Food preference must be veg, non-veg or jain." };
    }
    case "tshirt_size": {
      const compact = v.toUpperCase().replace(/[\s-]+/g, "").replace(/SIZE$/, "");
      const s = SIZE_WORDS[compact] ?? compact;
      return TSHIRT_SIZES.includes(s)
        ? { ok: true, value: s }
        : { ok: false, message: `T-shirt size must be one of ${TSHIRT_SIZES.join(", ")}.` };
    }
    case "team_size": {
      const n = tokens(v).map((t) => NUMBER_WORDS[t] ?? (/^\d+$/.test(t) ? Number(t) : NaN)).find(Number.isFinite) ?? NaN;
      if (!Number.isFinite(n) || n < 1) return { ok: false, message: `Team size must be a number from 1 to ${maxTeamSize}.` };
      if (n > maxTeamSize) {
        return {
          ok: false,
          message: `Teams can have at most ${maxTeamSize} members. Politely tell the caller and ask which ${maxTeamSize} will attend.`,
        };
      }
      return { ok: true, value: n };
    }
    case "language": {
      const map: Record<string, string> = {
        english: "english", en: "english", hindi: "hindi", hi: "hindi", hinglish: "hinglish", mixed: "hinglish",
      };
      return map[low] ? { ok: true, value: map[low] } : { ok: false, message: "Language must be english, hindi or hinglish." };
    }
    default:
      return { ok: true, value: v };
  }
}

/** What Shail already knows vs. still has to ask. */
export function summarise(r: Registrant) {
  const answered: Record<(typeof QUESTION_FIELDS)[number], boolean> = {
    status: r.status === "confirmed",
    team_name: !!r.teamName,
    team_size: r.teamSize != null,
    food_pref: !!r.foodPref,
    tshirt_size: !!r.tshirtSize,
  };
  const note =
    r.status === "cancelled" ? "This person previously cancelled and their seat was released."
    : r.status === "waitlist" ? `This person is on the waitlist at rank ${r.waitlistRank}.`
    : "";
  return {
    already_known: QUESTION_FIELDS.filter((f) => answered[f]),
    still_needed: QUESTION_FIELDS.filter((f) => !answered[f]),
    note,
  };
}

/** The registrant as the agent sees it: no phone number. */
export function agentView(r: Registrant) {
  return {
    id: r.id,
    name: r.name,
    status: r.status,
    team_name: r.teamName ?? "",
    team_size: r.teamSize ?? "",
    food_pref: r.foodPref ?? "",
    tshirt_size: r.tshirtSize ?? "",
    callback_time: r.callbackTime ?? "",
    language: r.language ?? "",
    waitlist_rank: r.waitlistRank ?? "",
    notes: r.notes.map((n) => n.text).join(" | "),
  };
}

export interface ReleasePlan {
  alreadyCancelled: boolean;
  wasWaitlisted: boolean;
  promotedId: string | null;
  /** New ranks for everyone still on the waitlist (1..n). */
  renumber: { id: string; rank: number }[];
}

/**
 * Decide what release_seat does. `waitlist` is everyone in the event with
 * status "waitlist" (any order; sorted here by rank, unranked last).
 */
export function planRelease(target: Registrant, waitlist: Registrant[]): ReleasePlan {
  if (target.status === "cancelled") {
    return { alreadyCancelled: true, wasWaitlisted: false, promotedId: null, renumber: [] };
  }
  const queue = waitlist
    .filter((r) => r.id !== target.id)
    .sort((a, b) => (a.waitlistRank ?? Infinity) - (b.waitlistRank ?? Infinity));
  const wasWaitlisted = target.status === "waitlist";
  // A waitlisted person leaving frees no seat; anyone else's seat goes to the head of the queue.
  const promoted = wasWaitlisted ? null : queue.shift() ?? null;
  return {
    alreadyCancelled: false,
    wasWaitlisted,
    promotedId: promoted?.id ?? null,
    renumber: queue.map((r, i) => ({ id: r.id, rank: i + 1 })),
  };
}

export function nextWaitlistRank(waitlist: Registrant[]): number {
  return waitlist.reduce((m, r) => Math.max(m, r.waitlistRank ?? 0), 0) + 1;
}
