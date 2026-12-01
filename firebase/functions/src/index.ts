import { setGlobalOptions } from "firebase-functions/v2";
import { onRequest, type Request } from "firebase-functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { logger } from "firebase-functions";
import type { Response } from "express";
import {
  ADMIN_TOKEN, BOLNA_AGENT_ID, DEMO_REGISTRANT_ID, BOLNA_API_KEY, BOLNA_FROM_NUMBER, CALL_END_HOUR, CALL_START_HOUR, CALL_TIMEZONE,
  MAX_CONCURRENT_CALLS, REGION, TOOL_MIN_INSTANCES, TOOL_TOKEN, WEBHOOK_TOKEN,
} from "./config";
import { body, onlyPost, requireToken } from "./http";
import * as reg from "./registrants";
import { saveExecution, type BolnaExecution } from "./webhook";
import { runSeed, type SeedPayload } from "./seed";
import { dispatch, launchEvent as launch, onCallStatus, queueRegistrantCall, queueStats, sweep, type DialerDeps } from "./queue";
import { normaliseEventId, upsertEvent as upsert, type EventInput } from "./events";
import { PRESETS, runImport, type ColumnMapping, type Row } from "./importer";
import { parseCsv } from "./csv";
import type { Status } from "./logic";

setGlobalOptions({ region: REGION, invoker: "public", maxInstances: 10, memory: "256MiB", timeoutSeconds: 30 });

const dialerDeps = (): DialerDeps => ({
  apiKey: BOLNA_API_KEY.value(),
  agentId: BOLNA_AGENT_ID.value(),
  fromNumber: BOLNA_FROM_NUMBER.value(),
  maxConcurrent: Math.max(1, MAX_CONCURRENT_CALLS.value()),
  window: { startHour: CALL_START_HOUR.value(), endHour: CALL_END_HOUR.value(), timezone: CALL_TIMEZONE.value() },
  fallbackRegistrantId: DEMO_REGISTRANT_ID.value(),
});

const fail = (res: Response, err: unknown, where: string) => {
  logger.error(where, err);
  // Tool replies are read aloud by the agent: keep them speakable.
  res.status(200).json({ ok: false, message: "The system had a hiccup saving that. Carry on; an organiser will follow up." });
};

/** Admin endpoints: token-protected, JSON errors with real messages. */
const admin = (handler: (b: Record<string, unknown>, req: Request) => Promise<unknown>) =>
  async (req: Request, res: Response) => {
    if (!onlyPost(req, res) || !requireToken(req, res, ADMIN_TOKEN.value())) return;
    try {
      res.json({ ok: true, ...(await handler(body(req), req) as object) });
    } catch (err) {
      logger.warn("admin endpoint error", { path: req.path, err: String(err) });
      res.status(400).json({ ok: false, message: err instanceof Error ? err.message : String(err) });
    }
  };

// ------------------------------------------------------------------ Shail's tools

/** Custom tool: lookup_registrant { registrant_id } */
export const lookupRegistrant = onRequest({ secrets: [TOOL_TOKEN], minInstances: TOOL_MIN_INSTANCES }, async (req, res) => {
  if (!onlyPost(req, res) || !requireToken(req, res, TOOL_TOKEN.value())) return;
  try {
    res.json(await reg.lookupRegistrant(body(req).registrant_id));
  } catch (err) { fail(res, err, "lookupRegistrant"); }
});

/** Custom tool: update_registrant { registrant_id, field, value } */
export const updateRegistrant = onRequest({ secrets: [TOOL_TOKEN], minInstances: TOOL_MIN_INSTANCES }, async (req, res) => {
  if (!onlyPost(req, res) || !requireToken(req, res, TOOL_TOKEN.value())) return;
  try {
    const b = body(req);
    res.json(await reg.updateRegistrant(b.registrant_id, b.field, b.value));
  } catch (err) { fail(res, err, "updateRegistrant"); }
});

/** Custom tool: release_seat { registrant_id, reason }. Promotes waitlist #1 and queues their call. */
export const releaseSeat = onRequest({ secrets: [TOOL_TOKEN, BOLNA_API_KEY], timeoutSeconds: 60 }, async (req, res) => {
  if (!onlyPost(req, res) || !requireToken(req, res, TOOL_TOKEN.value())) return;
  try {
    const b = body(req);
    res.json(await reg.releaseSeat(b.registrant_id, b.reason, dialerDeps()));
  } catch (err) { fail(res, err, "releaseSeat"); }
});

// ------------------------------------------------------------------ Bolna webhook + dialer

/** Bolna agent webhook: one POST per call status change. Frees dialer slots on terminal statuses. */
export const bolnaWebhook = onRequest({ secrets: [WEBHOOK_TOKEN, BOLNA_API_KEY], timeoutSeconds: 60 }, async (req, res) => {
  if (!onlyPost(req, res) || !requireToken(req, res, WEBHOOK_TOKEN.value(), { allowQuery: true })) return;
  try {
    const payload = body(req) as BolnaExecution;
    const saved = await saveExecution(payload);
    const freed = await onCallStatus(saved.executionId, String(payload.status ?? ""));
    if (freed) await new Promise((r) => setTimeout(r, 3000));
    const next = freed ? await dispatch(dialerDeps()) : null;
    res.json({ ok: true, ...saved, slotFreed: freed, dialled: next?.dialled ?? 0 });
  } catch (err) {
    logger.error("bolnaWebhook", err);
    res.status(400).json({ ok: false, message: err instanceof Error ? err.message : String(err) });
  }
});

/** Safety net: every minute, recover stuck slots and keep the queue moving. */
export const dialerTick = onSchedule(
  { schedule: "every 1 minutes", timeZone: "Asia/Kolkata", secrets: [BOLNA_API_KEY], timeoutSeconds: 120, retryCount: 0 },
  async () => {
    const recovered = await sweep();
    const d = await dispatch(dialerDeps());
    if (recovered || d.dialled) logger.info("dialerTick", { recovered, ...d });
  },
);

// ------------------------------------------------------------------ admin: events, import, launch

/**
 * Create/update an event. Body: { eventId?, lumaUrl?, event?: { name, date, venue, capacity, enabled, timezone, maxTeamSize } }.
 * With lumaUrl, details come from the public Luma page; `event` fields override them.
 */
export const upsertEvent = onRequest({ secrets: [ADMIN_TOKEN], timeoutSeconds: 60 }, admin((b) =>
  upsert({
    eventId: b.eventId ? String(b.eventId) : undefined,
    lumaUrl: b.lumaUrl ? String(b.lumaUrl) : undefined,
    event: (b.event ?? {}) as EventInput,
    dryRun: b.dryRun === true,
  })));

/**
 * Import guests. Body: { eventId, csv? | rows?, mapping?: ColumnMapping | "luma", lumaUrl?, event?, dryRun? }.
 * If lumaUrl/event is given, the event is created or updated first.
 */
export const importGuests = onRequest({ secrets: [ADMIN_TOKEN], timeoutSeconds: 300, memory: "512MiB" }, admin(async (b) => {
  let eventId = normaliseEventId(b.eventId);
  let eventResult: unknown = null;
  if (b.lumaUrl || b.event) {
    const r = await upsert({
      eventId: eventId || undefined,
      lumaUrl: b.lumaUrl ? String(b.lumaUrl) : undefined,
      event: (b.event ?? {}) as EventInput,
      dryRun: b.dryRun === true,
    });
    eventId = r.eventId;
    eventResult = r;
  }
  if (!eventId) throw new Error("Pass eventId (or lumaUrl to create the event).");

  const rows: Row[] = typeof b.csv === "string" ? parseCsv(b.csv) : Array.isArray(b.rows) ? (b.rows as Row[]) : [];
  if (!rows.length) return { event: eventResult, imported: null, message: "No rows given; event saved only." };
  if (rows.length > 5000) throw new Error("At most 5000 rows per import.");

  const mapping: ColumnMapping | undefined =
    typeof b.mapping === "string" ? PRESETS[b.mapping] : (b.mapping as ColumnMapping | undefined) ?? PRESETS.luma;
  if (!mapping?.phone || !mapping?.name) throw new Error(`Mapping needs at least "name" and "phone". Presets: ${Object.keys(PRESETS).join(", ")}.`);
  const missing = [mapping.phone, ...(Array.isArray(mapping.name) ? mapping.name : [mapping.name])]
    .filter((c) => !(c in rows[0]));
  if (missing.length && !("first_name" in rows[0])) {
    throw new Error(`Columns not found in the rows: ${missing.join(", ")}. Found: ${Object.keys(rows[0]).join(", ")}.`);
  }
  if (b.dryRun === true && eventResult && (eventResult as { created: boolean }).created) {
    return { event: eventResult, imported: null, message: "Dry run: the event doesn't exist yet, so guests can't be planned. Run without dryRun to create it." };
  }
  return { event: eventResult, imported: await runImport(eventId, rows, mapping, b.dryRun === true) };
}));

/**
 * Queue a Shail call to every guest of an event. Body: { eventId, statuses?: ["registered"], dryRun?, force? }.
 * The dialer keeps at most MAX_CONCURRENT_CALLS (2) calls running and only dials inside calling hours.
 */
export const launchEvent = onRequest({ secrets: [ADMIN_TOKEN, BOLNA_API_KEY], timeoutSeconds: 120 }, admin(async (b) => {
  const eventId = normaliseEventId(b.eventId);
  if (!eventId) throw new Error("Pass eventId.");
  const statuses = Array.isArray(b.statuses) ? (b.statuses as Status[]) : undefined;
  return launch(eventId, { statuses, dryRun: b.dryRun === true, force: b.force === true }, dialerDeps());
}));

/** Queue counts, optionally for one event. Body: { eventId? } */
export const dialerStatus = onRequest({ secrets: [ADMIN_TOKEN] }, admin(async (b) => {
  const evId = b.eventId ? normaliseEventId(b.eventId) : undefined;
  const db = (await import("./db")).firestore();
  const qSnap = await (evId ? db.collection("callQueue").where("eventId", "==", evId) : db.collection("callQueue")).get();
  const rSnap = await (evId ? db.collection("registrants").where("eventId", "==", evId) : db.collection("registrants")).get();
  const cSnap = await db.collection("calls").get();
  return {
    counts: await queueStats(evId),
    maxConcurrent: MAX_CONCURRENT_CALLS.value(),
    queue: qSnap.docs.map((d) => ({ id: d.id, ...d.data(), updatedAt: undefined })),
    registrants: rSnap.docs.map((d) => ({
      id: d.id,
      name: d.get("name"),
      phone: d.get("phone"),
      status: d.get("status"),
      waitlistRank: d.get("waitlistRank"),
      teamName: d.get("teamName"),
      teamSize: d.get("teamSize"),
      foodPref: d.get("foodPref"),
      tshirtSize: d.get("tshirtSize"),
      language: d.get("language"),
      lastCall: d.get("lastCall"),
      notes: d.get("notes"),
    })),
    calls: cSnap.docs
      .filter((d) => !d.id.startsWith("_") && (!evId || d.get("eventId") === evId))
      .map((d) => ({
        executionId: d.id,
        registrantId: d.get("registrantId"),
        eventId: d.get("eventId"),
        trigger: d.get("trigger"),
        status: d.get("status"),
        durationSec: d.get("durationSec"),
        terminationReason: d.get("terminationReason"),
        extractedData: d.get("extractedData"),
        transcript: d.get("transcript"),
      })),
  };
}));

/** Seeding endpoint used by scripts/seed.ts. */
export const adminSeed = onRequest({ secrets: [ADMIN_TOKEN] }, admin(async (b) => runSeed(b as SeedPayload)));

/**
 * Organiser "Call now" / "Retry" / "Promote" from the Shail web server (server-to-server only).
 * Body: { registrantId, reason: "call_now" | "retry" | "waitlist_promotion" }. Requires `Bearer $ADMIN_TOKEN`.
 * Only enqueues into `callQueue`; the dialer places the call (max 2 at once, 10-20 IST, promotions first).
 */
export const placeCall = onRequest({ secrets: [ADMIN_TOKEN, BOLNA_API_KEY], timeoutSeconds: 60 }, admin((b) =>
  queueRegistrantCall(b.registrantId, b.reason, dialerDeps())));

/**
 * Dashboard "Demo call" for presenting to judges. Admin token only (called by the web server, never the browser).
 * - { action: "start" }: reset the demo registrant's answers so Shail asks everything, then queue the call through the
 *   normal dialer (calling window and concurrency rules apply). Refuses if a demo call began in the last 90 seconds.
 * - { action: "status", since }: the demo registrant's latest call since `since` (ms), as a live view from Bolna.
 */
export const demoCall = onRequest({ secrets: [ADMIN_TOKEN, BOLNA_API_KEY], timeoutSeconds: 60 }, admin(async (b) => {
  const { firestore: db } = await import("./db");
  const { getExecution, pickFollowUp } = await import("./bolna");
  const id = DEMO_REGISTRANT_ID.value();
  const ref = db().collection("registrants").doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new Error(`Demo registrant ${id} not found. Re-seed the demo data.`);
  const eventId = String(snap.get("eventId") ?? "");

  if (b.action === "start") {
    const last = Date.parse(String(snap.get("lastCall.at") ?? ""));
    if (Number.isFinite(last) && Date.now() - last < 90_000) {
      throw new Error("A demo call started less than a minute and a half ago. Wait for it to finish.");
    }
    const running = await db().collection("callQueue").where("eventId", "==", eventId).where("status", "in", ["dialing", "active"]).get();
    if (!running.empty) throw new Error("A call for the demo event is still running. Wait for it to finish, then try again.");
    // Restore the whole demo event (guests, waitlist, seats, queue) to its seeded state, so a decline can promote again.
    const seed = await db().collection("_demo").doc("seed").get();
    if (seed.exists) {
      await runSeed({ events: seed.get("events"), registrants: seed.get("registrants"), snapshot: false });
    }
    const startedAt = Date.now();
    const q = await queueRegistrantCall(id, "call_now", dialerDeps());
    return { startedAt, registrantId: id, name: snap.get("name"), queue: { status: q.status, note: q.note, executionId: q.executionId } };
  }

  if (b.action === "status") {
    const since = Number(b.since ?? 0);
    const fresh = (await ref.get()).get("lastCall") as { executionId?: string; at?: string } | undefined;
    const main = !fresh?.executionId || Date.parse(fresh.at ?? "") < since - 5_000
      ? { status: "queued", done: false, transcript: "" }
      : await getExecution(BOLNA_API_KEY.value(), fresh.executionId);

    // A decline frees the seat and calls waitlist #1: follow that call too.
    const promos = (await db().collection("callQueue").where("reason", "==", "waitlist_promotion").get()).docs
      .map((d) => ({ id: d.id, ...d.data() } as { id: string; reason?: string; createdAtMs?: number; registrantId?: string; status?: string; executionId?: string | null }));
    const p = pickFollowUp(promos, since - 5_000);
    let followUp = null;
    if (p) {
      const who = p.registrantId ? await db().collection("registrants").doc(p.registrantId).get() : null;
      const view = p.executionId ? await getExecution(BOLNA_API_KEY.value(), p.executionId) : { status: p.status ?? "queued", done: false, transcript: "" };
      followUp = { name: who?.get("name") ?? "the next guest", waitlistRank: 1, ...view };
    }
    return { ...main, followUp };
  }
  throw new Error('Pass action "start" or "status".');
}));
