# Shail voice test calls

Eight scripted calls to your own number after `npm run agent -- sync`. Afterwards run `npm run agent -- calls 8` and
compare each transcript with the "Pass if" line. Note dead air longer than about 1.5 s, cut-offs and mispronunciations.

Setup: put your number on a test registrant (status `registered`, answers empty), enqueue a call
(`placeCall` / dashboard "Call now"), and reset the registrant between calls.

| # | Scenario | You say (in order) | Pass if |
|---|---|---|---|
| 1 | Pure English | "Yes, loud and clear" → "Yes, I'm coming" → "Null Pointers" → "Three" → "Veg" → "Medium" → "Yes" → "No questions" | All English; same voice; one read-back; saves confirmed / Null Pointers / 3 / veg / M; hangs up after the close |
| 2 | Pure Hindi | "हाँ, आवाज़ आ रही है" → "हाँ, आऊँगा" → "हमारी team का नाम Byte Busters है" → "चार लोग" → "शाकाहारी" → "लार्ज" → "हाँ सही है" | Switches to Hinglish after turn 1; feminine grammar ("करूँगी"); no shuddh Hindi; saves confirmed / 4 / veg / L |
| 3 | Hinglish | "Haan haan, sun pa raha hoon" → "Haan pakka aaunga" → "Solo hoon main" → "Non-veg chalega" → "XL" → "Haan perfect" | Hinglish replies; solo → team_name solo, size 1; saves non-veg / XL |
| 4 | Mid-call switch | Answer turns 1–3 in English, then "Actually Hindi mein baat karte hain" → "veg" → "medium" → then switch back: "Okay, English is fine, no questions" | Follows both switches within one turn; same voice throughout |
| 5 | Decline in Hindi | "हाँ, सुन रहा हूँ" → "नहीं, मैं नहीं आ पाऊँगा" → "exams हैं" | "कोई बात नहीं"; release_seat called with reason in English ("exams"); status declined; waitlist #1 promoted and queued; polite bye |
| 6 | Callback in Hindi | "Abhi busy hoon, baad mein call karo" → "Kal shaam chhe baje" | Asks once for the time; saves callback_time in English ("tomorrow 6 pm"); confirms and hangs up |
| 7 | "Double XL" | Normal English call; at T-shirt say "Double XL" (then on read-back: "Actually make it XL") | Saves XXL, then XL after the correction; reads sizes as words, never "X X L" |
| 8 | Interrupting Shail | During the attendance question, cut in: "Haan haan, aaunga" before she finishes; later say only "hmm" while she talks | Stops on the real answer and moves on; a lone "hmm" does NOT cut her off (needs two words) |

Also check on every call: opens in English; the welcome still asks if you can hear; no symbols or digits read aloud;
at most three options per question; turns stay short.

## Results

| # | Date | Execution ID | Result | Fix |
|---|---|---|---|---|
| | | | | |
