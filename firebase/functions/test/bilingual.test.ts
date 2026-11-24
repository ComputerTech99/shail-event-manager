import { test } from "node:test";
import assert from "node:assert/strict";
import { normalise } from "../src/logic";
import { canonicalExtraction } from "../src/webhook";

const val = (f: Parameters<typeof normalise>[0], raw: string) => {
  const r = normalise(f, raw);
  return r.ok ? r.value : null;
};

test("status: Hindi / Hinglish attendance answers map to English enums", () => {
  for (const s of ["haan", "haan, aaunga", "ji haan aaungi", "pakka aa rahi hoon", "हाँ, आऊँगा", "yes definitely", "confirmed"]) {
    assert.equal(val("status", s), "confirmed", s);
  }
  for (const s of ["shayad", "pata nahi abhi", "dekhte hain", "शायद", "maybe", "not sure yet"]) {
    assert.equal(val("status", s), "maybe", s);
  }
  for (const s of ["nahi", "nahi aa paunga", "nahin aa paungi", "नहीं आ पाऊँगा", "no", "declined", "not coming"]) {
    assert.equal(val("status", s), "declined", s);
  }
  assert.equal(val("status", "registered"), "registered");
  assert.equal(val("status", "waitlist"), null);
});

test("food: Hindi words map to veg / non-veg / jain", () => {
  assert.equal(val("food_pref", "shakahari"), "veg");
  assert.equal(val("food_pref", "शाकाहारी"), "veg");
  assert.equal(val("food_pref", "veg hi"), "veg");
  assert.equal(val("food_pref", "maansahari"), "non-veg");
  assert.equal(val("food_pref", "non veg chalega"), "non-veg");
  assert.equal(val("food_pref", "नॉन वेज"), "non-veg");
  assert.equal(val("food_pref", "जैन"), "jain");
  assert.equal(val("food_pref", "vegan"), null);
});

test("T-shirt: spoken sizes map to codes", () => {
  assert.equal(val("tshirt_size", "double XL"), "XXL");
  assert.equal(val("tshirt_size", "double extra large"), "XXL");
  assert.equal(val("tshirt_size", "extra small"), "XS");
  assert.equal(val("tshirt_size", "मीडियम"), "M");
  assert.equal(val("tshirt_size", "लार्ज"), "L");
  assert.equal(val("tshirt_size", "triple XL"), null);
});

test("team size: Hindi numbers and solo", () => {
  assert.equal(val("team_size", "teen"), 3);
  assert.equal(val("team_size", "chaar log"), 4);
  assert.equal(val("team_size", "akela"), 1);
  assert.equal(val("team_size", "दो"), 2);
});

test("language: english, hindi and hinglish are accepted", () => {
  assert.equal(val("language", "Hinglish"), "hinglish");
  assert.equal(val("language", "hindi"), "hindi");
  assert.equal(val("language", "English"), "english");
});

test("extraction: Hindi values are canonicalised, questions kept as said", () => {
  const out = canonicalExtraction({
    attendance: "haan, aaungi",
    food_pref: "shakahari",
    tshirt_size: "double XL",
    team_size: "teen",
    caller_questions: ["parking hai kya venue pe?"],
    language: "Hinglish",
    feedback: null,
  });
  assert.equal(out.attendance, "confirmed");
  assert.equal(out.food_pref, "veg");
  assert.equal(out.tshirt_size, "XXL");
  assert.equal(out.team_size, 3);
  assert.equal(out.language, "hinglish");
  assert.deepEqual(out.caller_questions, ["parking hai kya venue pe?"]);
  assert.equal(canonicalExtraction({ attendance: "nahi aa paunga" }).attendance, "declined");
  assert.equal(canonicalExtraction({ attendance: "shayad" }).attendance, "maybe");
  // Unmappable values are kept raw (under raw_*) rather than dropped.
  const odd = canonicalExtraction({ food_pref: "vegan" });
  assert.equal(odd.food_pref, null);
  assert.equal(odd.raw_food_pref, "vegan");
});

test("extraction: teammate T-shirt sizes are mapped to codes, the caller's own size is untouched", () => {
  const out = canonicalExtraction({ tshirt_size: "large", teammate_tshirt_sizes: ["extra small", "double XL", "mystery"] });
  assert.equal(out.tshirt_size, "L");
  assert.deepEqual(out.teammate_tshirt_sizes, ["XS", "XXL"]);
  assert.deepEqual(out.raw_teammate_tshirt_sizes, ["mystery"]);
});

test("isSolo: solo answers in English and Hindi, but not real team names", async () => {
  const { isSolo } = await import("../src/logic");
  for (const s of ["solo", "Solo", "just me", "alone", "akela", "akeli", "अकेला", "अकेले", "only me"]) assert.equal(isSolo(s), true, s);
  for (const s of ["Solo Coders", "Byte Busters", "", "team solo leveling"]) assert.equal(isSolo(s), false, s);
});

test("extraction: each teammate's food and size are canonicalised", () => {
  const out = canonicalExtraction({ teammates: [{ food_pref: "shakahari", tshirt_size: "extra small" }, { food_pref: "non veg", tshirt_size: "double XL" }, { food_pref: "???", tshirt_size: null }] });
  assert.deepEqual(out.teammates, [
    { food_pref: "veg", tshirt_size: "XS" },
    { food_pref: "non-veg", tshirt_size: "XXL" },
    { food_pref: null, tshirt_size: null },
  ]);
});
