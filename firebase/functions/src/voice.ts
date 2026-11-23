/**
 * Shail's voice pipeline on Bolna: one source of truth for STT, TTS, LLM and turn-taking.
 * Applied to the live agent only through `npm run agent -- sync` (dry run first).
 * Every value has a reason; see CLAUDE.md "Voice decisions".
 */

/** Speech-to-text. Sarvam is trained on Indian code-mixed speech; Bolna documents Deepgram nova-3 as English-only. */
export const TRANSCRIBER = {
  provider: "sarvam",
  model: "saaras:v4", // Bolna's recommended Sarvam model; saarika:v2.5 is deprecated
  language: "hi", // Bolna rejects "hi-IN" for Sarvam. "hi" transcribes Hindi, English and Hinglish.
  language_hints: ["en", "hi"],
  stream: true,
  sampling_rate: 16000,
  encoding: "linear16",
  endpointing: 400, // ms of silence before a turn ends. Lower cuts off Hindi speakers who pause mid-sentence.
  keywords: [
    "Shail", "hackathon", "veg", "non-veg", "Jain", "solo", "medium", "large", "double XL", "extra small",
    "haan", "nahi", "shayad", "shakahari", "pakka",
  ].map((k) => `${k}:2`).join(","),
} as const;

/** Text-to-speech: one female Indian voice for the whole call. Same voice id for Hindi and English. */
export const SYNTHESIZER = {
  provider: "sarvam",
  model: "bulbul:v3",
  voice: "Priya",
  voice_id: "priya", // already used on live calls; alternatives to audition: kavya, ritu, simran, shreya
  // hi-IN reads Devanagari Hindi and Latin English in one sentence (Sarvam's code-mix guidance).
  language: "hi-IN",
  speed: 1,
  buffer_size: 150, // Bolna latency guide: 100-150 for the fastest first word
} as const;

export const LLM = {
  model: "gpt-4.1-mini", // ~150 ms TTFT per Bolna's latency guide, best in class there; strong tool calls and Hinglish
  temperature: 0.3, // small variety in acknowledgements, still follows the script
  max_tokens: 150, // turns are ~20 words, but Devanagari costs 2-3x tokens per word, and tool-call JSON needs room
} as const;

export const TURN_TAKING = {
  backchanneling: false,
  use_fillers: false,
  // Indian callers say "haan", "accha", "hmm" while listening. With 1 word each one cut Shail off.
  number_of_words_for_interruption: 2,
  check_user_online_message: "Hello? Can you hear me? आवाज़ आ रही है?",
} as const;
