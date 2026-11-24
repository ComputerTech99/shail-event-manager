import { test } from "node:test";
import assert from "node:assert/strict";
import { applyDesired } from "../scripts/agent";

const live = () => ({
  agent_name: "Riya",
  tasks: [{
    tools_config: {
      transcriber: { provider: "sarvam", model: "saaras:v4", language: "hi", vad_threshold: 0.5 },
      synthesizer: { provider: "sarvam", provider_config: { voice_id: "priya", language: "hi-IN" } },
      llm_agent: { llm_config: { model: "gpt-4.1-mini", temperature: 0.3 } },
      api_tools: {
        tools: [{ name: "lookup_registrant", pre_call_message: "" }, { name: "update_registrant" }, { name: "release_seat" }],
        tools_params: {
          lookup_registrant: { url: "u1", api_token: "Bearer secret", pre_call_message: "" },
          update_registrant: { url: "u2", api_token: "Bearer secret" },
          release_seat: { url: "u3", api_token: "Bearer secret" },
        },
      },
    },
    task_config: { hangup_after_silence: 12 },
  }],
});
const prompts = { system: "S", welcome: "W", hangup: "H", extraction: "E" };

test("applyDesired: English by default, Hindi only when the caller asks", () => {
  const tc = applyDesired(live(), prompts).tasks[0].tools_config;
  assert.equal(tc.transcriber.provider, "bolna");
  assert.equal(tc.transcriber.model, "syl");
  assert.equal(tc.transcriber.language, "hi", "Syl only accepts 'hi'");
  assert.ok(tc.transcriber.context, "context helps short answers");
  assert.equal(tc.transcriber.vad_threshold, 0.5, "keeps live-only transcriber fields");
  assert.equal(tc.synthesizer.provider_config.language, "en-IN");
  const ml = tc.multilingual_config;
  assert.equal(ml.enabled, true);
  assert.equal(ml.active_language, "en");
  assert.equal(ml.language_switch_trigger, "caller_requested");
  assert.deepEqual(Object.keys(ml.languages).sort(), ["en", "hi"]);
  assert.equal(ml.languages.hi.transcriber.provider, "sarvam");
  assert.equal(ml.languages.en.transcriber.model, "syl");
  assert.equal(ml.languages.hi.synthesizer.provider_config.language, "hi-IN");
  assert.equal(ml.languages.en.synthesizer.provider_config.voice_id, ml.languages.hi.synthesizer.provider_config.voice_id, "same voice in both languages");
});

test("applyDesired: tool fillers become short per-language acknowledgements; tokens untouched", () => {
  const cfg = applyDesired(live(), prompts);
  const tc = cfg.tasks[0].tools_config;
  for (const t of tc.api_tools.tools) assert.ok(t.pre_call_message.en && t.pre_call_message.hi, t.name);
  assert.equal(tc.api_tools.tools_params.update_registrant.pre_call_message.en, "Got it.");
  assert.equal(tc.api_tools.tools_params.release_seat.api_token, "Bearer secret");
  assert.equal(cfg.agent_name, "Shail");
  assert.equal(cfg.agent_welcome_message, "W");
  assert.equal(cfg.tasks[0].task_config.call_cancellation_prompt, "H");
  assert.equal(cfg.tasks[0].task_config.hangup_after_silence, 12, "keeps other task_config fields");
});
