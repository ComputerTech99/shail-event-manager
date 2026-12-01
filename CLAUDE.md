# Shail

Shail is an event-ops platform: a Bolna voice agent, also named **Shail** (female voice), calls event registrants to confirm attendance, collect team / food / T-shirt answers, and refill freed seats from the waitlist. Team Encrypted: Ojash Kumar Gupta, Aditya Kumar, Satyam. Ideathon pitch: **24 Nov 2026**.

- `firebase/`: backend (Cloud Functions, Firestore, prompts, agent sync script). Details in `firebase/README.md`.
- `Ria Control/`: old Expo dashboard, being replaced by `web/` (Next.js, not built yet). Ask before deleting it. Its hosting stays live until `web/` is verified.

## Repository

- Fresh git history (user's choice on 2026-11-24). Branch `main`, remote `origin` = **github.com/ComputerTech99/shail-event-manager** (private until the steps in Open to-dos; history rewritten 2026-12-01 to purge a phone number; HTTPS via `gh auth setup-git`). The old `riya-event-ops` GitHub repo is deprecated (README notice pushed 2026-12-01; user to make it private and archive it) and must not be pushed to again.
- Not tracked: `firebase/.secrets.local` (tokens), `**/*.local.json` (agent backups), `node_modules`, `lib/`.
- `firebase/functions/.env.riya-event-ops-485f` **is** tracked: non-secret params only (agent ID, caller ID, dialer limits).

## Legacy identifiers (do not rename; the user decided to keep this Firebase setup)

- Firebase project `riya-event-ops-485f` (Blaze, `asia-south1`). It also names the `.env.<projectId>` file and every function URL: `https://asia-south1-riya-event-ops-485f.cloudfunctions.net/<fn>`.
- Bolna agent ID `39099f1d-2f02-4586-b51d-5bc9f3884842` (the only agent on the account). Its name is still "Riya" on Bolna until the next `sync`.
- Firestore collections: `registrants`, `calls`, `seats`, `events`, `feedback`, `promptEngine` (doc `shail`; the old doc `riya` can be deleted after a re-seed), `callQueue`.

## Key facts

- Functions: 2nd gen, TypeScript, **Node 22**, `firebase-admin@13` (14 needs newer engines).
- Functions: tools `lookupRegistrant`, `updateRegistrant`, `releaseSeat`; `bolnaWebhook`; admin `upsertEvent`, `importGuests`, `launchEvent`, `dialerStatus`, `adminSeed`, `placeCall`; scheduled `dialerTick` (every minute).
- **All outbound calls go through the `callQueue` dialer**: max 2 at once (Bolna limit), **10:00–20:00 IST only**, promotions first. Nothing calls Bolna directly except the dialer.
- `placeCall` = enqueue only, `Bearer $ADMIN_TOKEN` only (server-to-server; the web server will hold the token).
- `demoCall` (admin only) powers the dashboard's **Demo call** button: `start` resets `DEMO_REGISTRANT_ID` (R001, the
  presenter's number from `seed/registrants.local.json`) and queues a call through the dialer (refuses within 90 s of the
  last one); `status` returns a live view of that call from Bolna (no phone numbers). Web calls it via `/api/demo-call`
  with `SHAIL_ADMIN_TOKEN` + `SHAIL_API_BASE` from `web/.env.local` (gitignored); on App Hosting these must come from
  Secret Manager, never `NEXT_PUBLIC_`.
- **Firestore rules are deny-all** (deployed 2026-11-24). Browsers never read Firestore; servers use the Admin SDK.
- Calls carry six variables: `{name}`, `{registrant_id}`, `{event_name}`, `{event_date}`, `{venue}`, `{event_info}` (facts Shail may answer from, from `events/{id}.info`, max 1200 chars). All derived from `events/{id}`.
- New HTTPS functions can return Cloud Run 401 HTML after their first deploy. Redeploy with `--force`.
- Luma public pages give event details only. Guests come from the host's CSV export.

## Voice decisions (user decisions 2026-11-24)

Source of truth: `firebase/functions/src/voice.ts`, applied only by `npm run agent -- sync` (tested in `test/agent.test.ts`).

- **English by default; Hindi only when the caller asks.** Bolna `multilingual_config` with `active_language: "en"` and
  `language_switch_trigger: "caller_requested"`: speaking a few Hindi words does not switch; "Hindi mein baat karo" does.
  Bolna plays the language's `handoff_message`; the prompt says not to repeat it.
- **Why per-language STT:** the first live call (exec `9eb62ecf…`) used Sarvam `hi` for everything; it wrote the caller's
  English in Devanagari ("आई कैन हियर यू"), so the LLM kept flipping to Hindi.
  - English: **Bolna Syl** (`bolna`/`syl`), user's choice 2026-11-24. An API probe showed Syl accepts only language
    `hi` (rejects `en`, `en-IN`, `hi-IN`, `multi`, `auto`), so English runs Syl in `hi` mode and the prompt says English
    may arrive in Devanagari. Fallback if calls drift to Hindi: Deepgram `nova-2` `en` (proven live) in `voice.ts`.
  - Both transcribers get a `context` line describing the calls (helps short answers).
  - Hindi: Sarvam `saaras:v4` `hi` (Bolna rejects `hi-IN` for Sarvam).
- **TTS:** Sarvam `bulbul:v3` voice `priya` in both languages (`en-IN` / `hi-IN`), so it is one voice all call.
- **Script convention:** English turns in Latin only; Hindi turns with Hindi in Devanagari and English words in Latin
  (Sarvam's guidance). Still to confirm by ear on a Hindi call.
- **Tool fillers:** Bolna speaks "Just give me a moment, I'll be back with you." when `pre_call_message` is empty, and has
  no documented way to silence it. So each tool's `pre_call_message` is a per-language acknowledgement
  ({en: "Got it.", hi: "ठीक है।"} etc.) and the prompt tells the LLM not to add its own.
- **Turn-taking:** endpointing 400 ms; interruption needs 2 words ("haan"/"hmm" don't cut Shail off). Fillers and
  backchanneling off. LLM `gpt-4.1-mini` (~150 ms TTFT), temperature 0.3, max_tokens 150.
- **Replies:** answers from `{event_info}` (event facts), answers questions before returning to the flow, takes several
  answers at once, never guesses, is honest about being an AI. Tool values and saved data always English
  (`canonicalExtraction` / `normalise` map Hindi answers as a safety net).
- **Syl** is not in Bolna's public API docs; its API values (`provider: "bolna"`, `model: "syl"`, `language: "hi"`)
  came from the dashboard error and a probe with a throwaway agent (deleted). Dashboard edits are overwritten by sync:
  change `voice.ts` instead.

## Web hosting (Firebase App Hosting)

- Backend `shail-web` in **asia-southeast1** (App Hosting is not offered in asia-south1). Not connected to GitHub:
  deploy from local source with `firebase deploy --only apphosting` from the repo root (root `firebase.json`, root dir
  `web/`; `.env*` and `*.local` are excluded from the upload). Functions still deploy from `firebase/`.
- Server env and secrets in `web/apphosting.yaml`: `SHAIL_API_BASE`, `SHAIL_ADMIN_TOKEN` (= Secret Manager `ADMIN_TOKEN`),
  `DASHBOARD_PASSCODE` (Secret Manager). Never put secrets or the demo phone in `NEXT_PUBLIC_` vars on the hosted site.
- `/app` and `/api/demo-call` require the organiser passcode (`web/src/proxy.ts`, session cookie). Rotate with
  `firebase apphosting:secrets:set DASHBOARD_PASSCODE` and redeploy.

## Bolna gotchas

- MCP `update_agent` **silently ignores `tasks`** (tools, LLM, transcriber, voice). Use `npm run agent -- sync` (REST PUT; backs up the live config to `scripts/.agent-backup-*.local.json`). Always `--dry-run` first and show the user the diff.
- MCP `get_agent` prints the tool and webhook tokens in plain text. Prefer `npm run agent -- show` (redacted).
- The MCP cannot place calls or manage numbers.
- An empty `pre_call_message` makes Bolna say "Just give me a moment, I'll be back with you." We set per-language acknowledgements instead (see Voice decisions).

## Secrets: never hardcode, never print

- Secret Manager: `BOLNA_API_KEY`, `TOOL_TOKEN`, `WEBHOOK_TOKEN`, `ADMIN_TOKEN`. Local copies in `firebase/.secrets.local` (mode 600; read only with user approval).
- After changing a secret, redeploy the functions that use it (they pin the version at deploy time).
- ⚠️ **Rotate `TOOL_TOKEN` and `WEBHOOK_TOKEN`**: they have appeared in session transcripts twice (2026-11-15 and 2026-11-24). Rotating means updating the agent's tool `api_token` and `webhook_url` too.

## Commands (from `firebase/functions`)

```
npm test                          # unit tests (23)
npx tsc --noEmit                  # typecheck
npm run test:emulator             # Firestore transaction tests (needs Java 21)
npm run agent -- show             # live agent config, redacted
npm run agent -- sync --dry-run   # diff of what sync would change; then: npm run agent -- sync
npm run agent -- calls 8          # last 8 transcripts
firebase deploy --only functions:<name> --project riya-event-ops-485f --non-interactive
```

## Status (2026-11-24, ~10:45 IST)

Done and verified live:
- [x] Security fix deployed (deny-all rules; `placeCall` ADMIN_TOKEN-only).
- [x] All 12 functions deployed: Hindi→English answer mapping (webhook + save tool) and the `{event_info}` call variable.
- [x] Bolna agent synced: named **Shail**, Sarvam `saaras:v4`/`hi` STT, bulbul `priya` `hi-IN` TTS, interruption 2 words,
  bilingual prompts with "Event facts" and "Replying well". Tool tokens, webhook and empty `pre_call_message` re-checked after sync.
- [x] Re-seeded `HACK2026` = DevSummit Bangalore, Sunday 29 Nov 2026, NIMHANS, with demo facts in `events.info`.
  The 7 test registrants use the user's own number from `seed/registrants.local.json` (gitignored); the committed seed keeps placeholders.
- [x] `firebase/.secrets.local` does not exist in this clone: read tokens from Secret Manager in memory
  (`ADMIN_TOKEN="$(firebase functions:secrets:access ADMIN_TOKEN --project riya-event-ops-485f)" npm run ...`).
- [x] `web/`: landing, /demo, /login (demo-day prefilled), friendly dashboard on mock data. Demo name/phone come from `web/.env.local` (gitignored).

Not verified yet: a real call with the new voice (script convention by ear, Hinglish STT accuracy, latency).

## Runbook from 9:00 (pitch day)

0. 9:00: user asks Claude to create the new GitHub repo `ComputerTech99/shail-event-manager` (via `gh`), set it as `origin` and push. Firebase App Hosting deploys `web/` from that repo. **Live testing with the user: 15:00–16:00 IST**, so everything must be deployed before then.
1. User: Firebase console → Authentication → turn off Anonymous and Email/Password; delete unknown users.
2. `npm run agent -- sync --dry-run` → user OK → `npm run agent -- sync`.
3. Deploy `bolnaWebhook` and `updateRegistrant` (Hindi answer mapping).
4. Rotate `TOOL_TOKEN` / `WEBHOOK_TOKEN`; update the agent; redeploy.
5. User places the 8 calls in `firebase/functions/test/voice-scenarios.md` (10:00–20:00 IST window) → `npm run agent -- calls 8` → fix prompts → re-sync. Record the script-convention result here.
6. Part 2: `web/` Next.js dashboard (`shail-web`). Design reference: `docs/design.md` (Red Hat Display + JetBrains Mono, paper #F4F4F1, ink #111111, blue #6B8FB8). Mission Control copies deck slide 8. Order: data layer + Mission Control → Calls + Call detail → `/demo` → Waitlist, Inbox, Insights → Setup wizard. Deploy on Firebase App Hosting.
7. Part 3: brand config, README rewrite, secret scan, package rename. Part 4: final CLAUDE.md + `web/CLAUDE.md`; delete the Expo docs after the user OKs removing `Ria Control/`.
8. Rehearse the 60-second demo.

## Open to-dos

- [ ] **After the pitch:** set `TOOL_MIN_INSTANCES=0` in `functions/.env.riya-event-ops-485f` and redeploy
  (`--force`): the warm lookup/save copies cost money while idle.

- [x] Dialer trial-account fallback no longer hard-codes a number: it redials the phone of `DEMO_REGISTRANT_ID` (R001, in
  Firestore). **Redeploy `dialerTick` and every function that dials** (`releaseSeat`, `bolnaWebhook`, `launchEvent`,
  `placeCall`, `demoCall`) so the live code matches. History purged with `git filter-repo` and force-pushed (2026-12-01).
- [ ] **To go public (user, in GitHub settings):** close PR #1 (ImgBot) and delete branch `imgbot` (both still hold the
  old history), ask GitHub Support to remove `refs/pull/1/*` and cached commits, then switch visibility to public.

- [ ] End-to-end promotion test: decline → waitlist #1 gets a call; both land in `calls`.
- [ ] Callback scheduling: `callback_time` is free text; parse it into `notBeforeMs`.
- [ ] Event Q&A only knows name, date and venue.
- [ ] Optionally restrict `bolnaWebhook` to Bolna's IPs; optionally remove `adminSeed`.
- [ ] Bolna `calling_guardrails` is 0–23; the backend dialer enforces 10–20 IST.
