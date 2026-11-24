/**
 * Shail's voice pipeline on Bolna: one source of truth for STT, TTS, LLM, language switching and turn-taking.
 * Applied to the live agent only through `npm run agent -- sync` (dry run first).
 *
 * Language policy (user decision, 2026-11-24): English by default; switch to Hindi only when the caller asks.
 * Bolna does this natively with multilingual_config + language_switch_trigger "caller_requested"
 * (docs: customizations/multilingual-config-reference, language-switching-behavior).
 * First live call showed why one Hindi transcriber for everything fails: Sarvam in "hi" mode wrote the caller's
 * English in Devanagari ("आई कैन हियर यू"), so the LLM kept flipping to Hindi.
 */

const KEYWORDS = [
  'Shail', 'hackathon', 'veg', 'non-veg', 'Jain', 'solo', 'medium', 'large', 'double XL', 'extra small',
  'haan', 'nahi', 'theek hai', 'Hindi',
].map((k) => `${k}:2`).join(',');

/** What the calls are about: helps speech-to-text with short answers. Shown in Bolna as "Context". */
const CONTEXT = 'Phone calls confirming attendance for a tech event in Bengaluru. Callers answer yes or no, '
  + 'team names, team size, food (veg, non-veg or Jain) and T-shirt sizes from extra small to double XL.';

/**
 * English speech-to-text: Bolna's own Syl (user decision 2026-11-24), built for short Indian phone replies
 * ("yes", "haan", "ji", "theek hai"). A probe of Bolna's API showed Syl accepts only language "hi"
 * (en, en-IN, hi-IN, multi and auto are rejected), so English calls run Syl in "hi" mode. The prompt tells the
 * LLM that English may arrive in Devanagari. Fallback if calls drift to Hindi: Deepgram nova-2 "en".
 */
export const TRANSCRIBER_EN = {
  provider: 'bolna',
  model: 'syl',
  language: 'hi',
  context: CONTEXT,
  stream: true,
  sampling_rate: 16000,
  encoding: 'linear16',
  endpointing: 400, // ms of silence before a turn ends
  keywords: KEYWORDS,
} as const;

/** Hindi / Hinglish speech-to-text, used only after the caller asks for Hindi. */
export const TRANSCRIBER_HI = {
  provider: 'sarvam',
  model: 'saaras:v4', // Bolna's recommended Sarvam model
  language: 'hi', // Bolna rejects "hi-IN" for Sarvam
  context: CONTEXT,
  stream: true,
  sampling_rate: 16000,
  encoding: 'linear16',
  endpointing: 400,
} as const;

/** One voice for the whole call, in both languages: the same Sarvam speaker, only the language changes. */
const voice = (language: 'en-IN' | 'hi-IN') => ({
  provider: 'sarvam',
  stream: true,
  buffer_size: 150, // Bolna latency guide: 100-150 for the fastest first word
  provider_config: { model: 'bulbul:v3', voice: 'Priya', voice_id: 'priya', language, speed: 1 },
});
export const SYNTHESIZER_EN = voice('en-IN');
export const SYNTHESIZER_HI = voice('hi-IN');

export const MULTILINGUAL = {
  enabled: true,
  active_language: 'en',
  language_switch_trigger: 'caller_requested',
  languages: {
    en: { transcriber: TRANSCRIBER_EN, synthesizer: SYNTHESIZER_EN, agent_name: 'Shail',
      handoff_message: 'Sure, switching to English.' },
    hi: { transcriber: TRANSCRIBER_HI, synthesizer: SYNTHESIZER_HI, agent_name: 'Shail',
      handoff_message: 'ज़रूर, अब हिंदी में बात करते हैं।' },
  },
} as const;

/**
 * Spoken while a tool runs. Bolna has no documented way to make this silent (an empty string falls back to
 * "Just give me a moment, I'll be back with you."), so each one doubles as Shail's acknowledgement.
 * The prompt tells the LLM not to add its own acknowledgement after a tool call.
 */
export const PRE_CALL: Record<string, { en: string; hi: string }> = {
  lookup_registrant: { en: 'Great.', hi: 'बढ़िया।' },
  update_registrant: { en: 'Got it.', hi: 'ठीक है।' },
  release_seat: { en: 'No worries at all.', hi: 'कोई बात नहीं।' },
};

export const LLM = {
  model: 'gpt-4.1-mini', // ~150 ms TTFT per Bolna's latency guide; strong tool calls and Hinglish
  temperature: 0.3,
  max_tokens: 150, // turns are ~20 words, but Devanagari costs 2-3x tokens per word, and tool-call JSON needs room
} as const;

export const TURN_TAKING = {
  backchanneling: false,
  use_fillers: false,
  // Indian callers say "haan", "accha", "hmm" while listening. With 1 word each one cut Shail off.
  number_of_words_for_interruption: 2,
  check_user_online_message: 'Hello? Can you hear me?',
} as const;
