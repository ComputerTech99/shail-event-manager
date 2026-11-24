import { test } from "node:test";
import assert from "node:assert/strict";
import { liveView } from "../src/bolna";

test("liveView: maps Bolna's execution to a small live view", () => {
  const v = liveView({
    id: "e1", status: "in-progress", transcript: "assistant: Hi\nuser: yeah", conversation_duration: 12.4,
    extracted_data: { attendance: "confirmed" }, telephony_data: { duration: "15" }, user_number: "+919000000000",
  });
  assert.deepEqual(v, { executionId: "e1", status: "in-progress", transcript: "assistant: Hi\nuser: yeah", durationSec: 12, extracted: { attendance: "confirmed" }, done: false });
});

test("liveView: terminal statuses are done; missing fields are safe", () => {
  assert.equal(liveView({ id: "e2", status: "completed" }).done, true);
  assert.equal(liveView({ id: "e3", status: "call-disconnected" }).done, true);
  assert.equal(liveView({ id: "e4", status: "no-answer" }).done, true);
  const v = liveView({ id: "e5" });
  assert.equal(v.status, "queued");
  assert.equal(v.transcript, "");
  assert.equal(v.durationSec, 0);
  assert.equal("user_number" in v, false, "never returns the phone number");
});

test("pickFollowUp: the latest waitlist promotion queued after the demo started", async () => {
  const { pickFollowUp } = await import("../src/bolna");
  const items = [
    { id: "promo_R004", reason: "waitlist_promotion", createdAtMs: 1_000, registrantId: "R004", status: "done", executionId: "old" },
    { id: "call_now_R001", reason: "call_now", createdAtMs: 5_000, registrantId: "R001", status: "done", executionId: "demo" },
    { id: "promo_R005", reason: "waitlist_promotion", createdAtMs: 9_000, registrantId: "R005", status: "active", executionId: "new" },
  ];
  assert.equal(pickFollowUp(items, 5_000)?.id, "promo_R005");
  assert.equal(pickFollowUp(items, 10_000), null);
  assert.equal(pickFollowUp([], 0), null);
});
