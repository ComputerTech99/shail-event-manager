<div align="center">

# Shail

### Every seat, filled.

An AI voice agent that phones every guest of an event in **English or Hindi**, confirms who is actually coming,
collects team, food and T-shirt answers mid-call, and **refills every freed seat from the waitlist**, with no human in the loop.

[![Live site](https://img.shields.io/badge/live-shail--web-111111?style=flat-square)](https://shail-web--riya-event-ops-485f.asia-southeast1.hosted.app/)
[![Voice: Bolna](https://img.shields.io/badge/voice-Bolna-6B8FB8?style=flat-square)](https://bolna.ai)
[![Backend: Firebase](https://img.shields.io/badge/backend-Cloud%20Functions%20v2-FFCA28?style=flat-square&logo=firebase&logoColor=black)](./firebase)
[![Web: Next.js](https://img.shields.io/badge/web-Next.js%2016-000000?style=flat-square&logo=nextdotjs&logoColor=white)](./web)
[![TypeScript](https://img.shields.io/badge/TypeScript-Node%2022-3178C6?style=flat-square&logo=typescript&logoColor=white)](./firebase/functions)
[![Tests](https://img.shields.io/badge/unit%20tests-33%20passing-16A34A?style=flat-square)](#testing)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](./LICENSE)

**[Live site](https://shail-web--riya-event-ops-485f.asia-southeast1.hosted.app/)** ·
**[Try the demo](https://shail-web--riya-event-ops-485f.asia-southeast1.hosted.app/demo)** ·
**[How it works](#architecture)** ·
**[Run it yourself](#running-it-yourself)**

Built by **Team Encrypted**: [Ojash Kumar Gupta](https://ojashkgupta.online) · Aditya Kumar · Satyam. Pitched at an ideathon on 24 November 2026.

</div>

---

## Contents

1. [The problem](#the-problem)
2. [What Shail does](#what-shail-does)
3. [A call with Shail](#a-call-with-shail)
4. [Architecture](#architecture)
5. [The waitlist chain](#the-waitlist-chain)
6. [The dialer](#the-dialer)
7. [Voice: English first, Hindi on request](#voice-english-first-hindi-on-request)
8. [Mid-call tools](#mid-call-tools)
9. [After the call](#after-the-call)
10. [Web: site, demo and organiser dashboard](#web-site-demo-and-organiser-dashboard)
11. [Data model](#data-model)
12. [Cloud Functions](#cloud-functions)
13. [Security](#security)
14. [Testing](#testing)
15. [Running it yourself](#running-it-yourself)
16. [Repository layout](#repository-layout)
17. [Lessons from live calls](#lessons-from-live-calls)
18. [Roadmap](#roadmap)
19. [History](#history)

---

## The problem

A free event fills its registration list fast, and then a large share of those people never show up. Meanwhile a
waitlist of people who *would* come sits unused.

Organisers try to fix this by hand: calling or messaging every registrant to confirm, then chasing team names, food
preferences and T-shirt sizes. When someone drops out the day before, nobody has time to work through the waitlist.
The result is empty seats, wrong catering counts and wasted merch.

## What Shail does

The organiser imports the guest list and presses **Launch**. Shail then:

- **calls every registrant**, at most two at a time, only between 10:00 and 20:00 in the guest's time zone;
- **confirms attendance** (yes / maybe / no) and, for those coming, **team name and size, food preference and T-shirt size**,
  saving each answer **the moment it is clear**, while the guest is still talking;
- **answers questions** about the event from facts the organiser provides, and says so honestly when she doesn't know;
- **speaks English by default and switches to Hindi** when the guest asks;
- when someone cancels, **frees the seat, promotes waitlist #1, renumbers the waitlist and calls the promoted person**,
  in one database transaction. If that person also declines, the chain continues.

## A call with Shail

```
Shail:  Hi Aman! This is Shail from the DevSummit team. Can you hear me okay?
Aman:   Yeah, hi.
        └─ lookup_registrant → still_needed: [status, team, food_pref, tshirt_size]
Shail:  Will you be joining us at DevSummit Bangalore on Sunday, 29 November?
Aman:   Yes, I'll be there. Veg food, and a medium T-shirt.
        └─ update_registrant(status=confirmed) · (food_pref=veg) · (tshirt_size=M)
Shail:  Got it. Are you coming solo or with a team?
Aman:   Team. Byte Busters, five of us.
        └─ update_registrant(team_size=5) → ok:false, max 4
Shail:  Teams can be four at most. How many will it be?
Aman:   Okay, four.                         └─ update_registrant(team_size=4)
Shail:  So that's team Byte Busters, four of you, veg, medium T-shirt. All good?
Aman:   Make it large.                      └─ update_registrant(tshirt_size=L)
Shail:  Done. Any questions about the event?
Aman:   Is there parking?
Shail:  (answers from the event facts, or says she'll pass it on)
Shail:  You're all set. See you on Sunday!
```

**Call flow:** hearing check → attendance → solo or team (then name and size) → food → T-shirt (each teammate's
food and T-shirt separately when asked) → one-sentence read-back → questions → warm close.

**Behaviour rules** (from [`shail-system.md`](./firebase/prompt/shail-system.md)):

- One question per turn, but several answers in one breath are all taken.
- Never asks again for something already known: `lookup_registrant` returns `still_needed`.
- Answer changes, even after the read-back, are saved immediately.
- Never guesses. If an answer is unclear, she asks again; if a fact isn't in `{event_info}`, she doesn't invent it.
- **Busy?** asks for a callback time. **Maybe?** saves it and when they'll know. **No?** asks gently for one reason,
  calls `release_seat` and ends kindly.
- Honest about being an AI if asked. Hangs up cleanly after the close.

Every call carries six variables built from the event and registrant records: `{name}`, `{registrant_id}`,
`{event_name}`, `{event_date}` (spoken form), `{venue}` and `{event_info}` (up to 1,200 characters of event facts).

---

## Architecture

```mermaid
flowchart LR
    subgraph Web["shail-web · Next.js on Firebase App Hosting"]
        Site["Landing · /demo · /login"]
        Dash["/app organiser dashboard<br/>(passcode, server-side session)"]
        API["/api/demo-call<br/>(server holds ADMIN_TOKEN)"]
    end

    subgraph Firebase["Firebase · asia-south1"]
        FS[("Cloud Firestore<br/>events · registrants · calls<br/>callQueue · seats · feedback · promptEngine")]
        Dialer["Dialer<br/>launchEvent · placeCall · demoCall · dialerTick"]
        Tools["Mid-call tools<br/>lookupRegistrant · updateRegistrant · releaseSeat"]
        Webhook["bolnaWebhook"]
        Admin["Admin API<br/>upsertEvent · importGuests · dialerStatus · adminSeed"]
    end

    subgraph Bolna["Bolna Voice AI"]
        Agent["Shail<br/>gpt-4.1-mini · Syl / Sarvam STT · Sarvam bulbul:v3 TTS"]
    end

    Phone(("Guest's phone"))

    Dash --> API -->|"Bearer ADMIN_TOKEN"| Dialer
    Admin --> FS
    Dialer <-->|"claim a slot in a transaction"| FS
    Dialer -->|"POST /call + 6 variables"| Agent
    Agent <--> Phone
    Agent <-->|"HTTPS tools, Bearer TOOL_TOKEN"| Tools
    Tools <-->|"transactions + waitlist promotion"| FS
    Tools -->|"enqueue promoted guest"| Dialer
    Agent -->|"status, transcript, extraction"| Webhook
    Webhook -->|"save call, free slot, dial next"| FS
```

Design rules:

- **Firestore is the single source of truth.** The agent's tools, the webhook and the dialer all read and write the same documents.
- **Every outbound call goes through one queue.** Nothing calls Bolna directly except the dialer, so the 2-call
  account limit, the calling window and promotion priority always hold.
- **Browsers never touch Firestore or Bolna.** Firestore rules are deny-all; servers use the Admin SDK.
- **Business logic is pure and tested.** Validation, waitlist planning, call variables and dialer decisions live in
  [`logic.ts`](./firebase/functions/src/logic.ts) and [`queue.ts`](./firebase/functions/src/queue.ts) as
  side-effect-free functions; the HTTP handlers only wrap them.

---

## The waitlist chain

```mermaid
sequenceDiagram
    participant A as Aman (registered)
    participant S as Shail (Bolna)
    participant F as releaseSeat
    participant DB as Firestore
    participant Q as callQueue dialer
    participant P as Priya (waitlist #1)

    S->>A: Will you be joining us on Sunday?
    A->>S: Sorry, can't make it. Exams.
    S->>F: release_seat(registrant_id, reason="exams")
    activate F
    F->>DB: one transaction: Aman → cancelled, Priya → registered,<br/>waitlist renumbered 1..n, seats: released+1, promotions+1
    F->>Q: enqueue Priya at priority 0 (ahead of launch calls)
    deactivate F
    S->>A: No worries, thanks for letting us know. Bye!
    Q->>P: dial as soon as a slot is free
    Note over P: "Good news, a seat opened up for you!"
```

- **All or nothing.** Cancellation, promotion, renumbering and seat counters commit together. Two people cancelling at
  the same instant can't both promote the same waitlisted person.
- **No overbooking on a change of heart.** Someone who cancels and later says yes again goes back on the waitlist.
- **The chain continues.** If the promoted person declines, their call triggers `release_seat` again.

## The dialer

The Bolna account allows **two simultaneous calls**. Launches, waitlist promotions, organiser retries and the demo
button all go through [`queue.ts`](./firebase/functions/src/queue.ts):

```
pending ──claim (transaction)──▶ dialing ──Bolna accepted──▶ active ──webhook: call ended──▶ done
   │                               ├──retryable 429/5xx──▶ pending (2-min backoff, max 3 attempts)
   │                               └──fatal error────────▶ failed
   └──guest no longer eligible──▶ skipped                      └──no final webhook──▶ timeout
```

- **Priority:** promotions, *Call now* and *Retry* are priority 0; launch calls are 10, so a freed seat is filled first.
- **Slot claiming in a transaction:** two dialer runs at the same moment can never exceed `MAX_CONCURRENT_CALLS`.
- **One call per number:** a queued call waits while the same number already has a call in flight.
- **Calling window:** `CALL_START_HOUR`–`CALL_END_HOUR` in the recipient's time zone (default 10:00–20:00 IST).
- **Event switch:** guests of disabled events are never dialled; disabling an event pauses its queue.
- **Self-healing:** `dialerTick` runs every minute: times out calls with no final webhook after 15 minutes, recovers
  dials stuck for 3 minutes, and fills free slots. Every webhook that ends a call also dials the next one immediately.

---

## Voice: English first, Hindi on request

The voice configuration lives in [`voice.ts`](./firebase/functions/src/voice.ts) and is pushed to Bolna only by
`npm run agent -- sync` (tested in `test/agent.test.ts`), so the dashboard can't drift from git.

| | English | Hindi |
| :--- | :--- | :--- |
| Switching | default (`active_language: "en"`) | only when the caller asks (`language_switch_trigger: "caller_requested"`); a few Hindi words don't switch |
| Speech-to-text | Bolna **Syl** | Sarvam **saaras:v4** |
| Text-to-speech | Sarvam **bulbul:v3**, voice `priya`, `en-IN` | the same voice, `hi-IN`, so it is one voice all call |
| Script | Latin only | Hindi in Devanagari, English words in Latin |

- **LLM:** `gpt-4.1-mini` (~150 ms to first token), temperature 0.3, max 150 tokens.
- **Turn-taking:** 400 ms endpointing; interrupting Shail takes two words, so "haan" or "hmm" don't cut her off.
- **Tool acknowledgements:** with an empty `pre_call_message`, Bolna says "Just give me a moment, I'll be back with
  you." before every tool call. Each tool instead gets a short per-language acknowledgement ("Got it." / "ठीक है।").
- **Saved data is always English.** Tool values are English whatever language is spoken, and the webhook and save
  tool map Hindi answers to English as a safety net.

## Mid-call tools

Shail calls three authenticated HTTPS endpoints while she talks (`Authorization: Bearer $TOOL_TOKEN`).

| Tool | Input | What it does |
| :--- | :--- | :--- |
| `lookup_registrant` | `registrant_id` | Known answers, event details and **`still_needed`**: the questions Shail may still ask, in order. |
| `update_registrant` | `registrant_id, field, value` | Validates and normalises one answer: `status`, `team_name`, `team_size` (1 to the event max), `food_pref` (veg / non-veg / jain), `tshirt_size` (XS–XXL), `callback_time`, `notes`. Invalid input returns `ok:false` with a reason Shail says in her own words. |
| `release_seat` | `registrant_id, reason` | Cancels the seat and starts the [waitlist chain](#the-waitlist-chain). |

## After the call

`bolnaWebhook` receives every status update and the final payload, and:

- stores status, termination reason, who hung up, duration, transcript, summary, recording URL, extracted data,
  status history and the raw payload in `calls/{executionId}`;
- **ignores out-of-order deliveries**, so a late "ringing" can't overwrite "completed";
- links the call to the registrant by `registrant_id`, falling back to the phone number;
- **fills in answers** from Bolna's post-call extraction ([`shail-extraction.txt`](./firebase/prompt/shail-extraction.txt)),
  so anything a tool call missed still reaches the registrant;
- writes caller questions and feedback to `feedback/{executionId}` for the organiser inbox;
- marks the queue item done and dials the next call.

---

## Web: site, demo and organiser dashboard

[`web/`](./web) is a Next.js 16 app (`shail-web`) on **Firebase App Hosting**, styled after the pitch deck
([`docs/design.md`](./docs/design.md): Red Hat Display + JetBrains Mono, paper `#F4F4F1`, ink `#111111`, one blue accent `#6B8FB8`).

| Route | What it is |
| :--- | :--- |
| [`/`](https://shail-web--riya-event-ops-485f.asia-southeast1.hosted.app/) | Landing page: the problem, the seat grid, how Shail works. |
| [`/demo`](https://shail-web--riya-event-ops-485f.asia-southeast1.hosted.app/demo) | "Don't take our word for it. Take her call." |
| `/login` | Organiser sign-in (passcode, server-side session cookie). |
| `/app` | **Mission Control**: confirmed / declined / unreachable / waitlisted, live seat map, drop-out reasons, food and T-shirt tallies, live call feed, and the **Demo call** button. |
| `/app/calls` | Call log and call detail: transcript with extracted answers as tags. |
| `/app/waitlist` · `/app/inbox` · `/app/insights` | Ranked waitlist, callbacks and caller questions, catering and merch counts with CSV export. |
| `/app/setup` | Wizard: event type → details from an event link (Luma and other platforms) → CSV guest import → launch. |

**Demo call:** the dashboard's button posts to `/api/demo-call`; the web server (which alone holds `ADMIN_TOKEN`)
asks `demoCall` to reset the presenter's registrant and queue a call through the dialer, then polls a live,
phone-number-free view of that call. Declining on the call sets off the real waitlist chain.

> The dashboard screens other than Demo call currently run on demo data (`NEXT_PUBLIC_USE_MOCK=true`); wiring them to
> Firestore through a server-only Admin SDK read path is on the [roadmap](#roadmap).

---

## Data model

| Collection | Document | Key fields |
| :--- | :--- | :--- |
| `events` | `{eventId}` | name, date, startAt, timezone, venue, fullAddress, capacity, maxTeamSize, **info** (facts for Shail), enabled, source |
| `registrants` | `{id}` | eventId, name, phone (E.164), status, teamName, teamSize, foodPref, tshirtSize, notes[], waitlistRank, callbackTime, lastCall |
| `seats` | `{eventId}` | capacity, held, released, promotions |
| `calls` | `{executionId}` | status, terminationReason, hangupBy, durationSec, transcript, extractedData, summary, recordingUrl, statusHistory[], registrantId, trigger |
| `callQueue` | `{id}` | registrantId, eventId, reason, priority, status, attempts, notBeforeMs, startedAtMs, allowedStatuses |
| `feedback` | `{executionId}` | feedback, callerQuestions |
| `promptEngine` | `shail` | system prompt, welcome message, extraction prompt (mirrors [`firebase/prompt/`](./firebase/prompt)) |

Registrant statuses: `registered`, `confirmed`, `maybe`, `declined`, `waitlist`, `cancelled`.

## Cloud Functions

Base URL: `https://asia-south1-<project-id>.cloudfunctions.net` · 2nd gen · TypeScript · Node 22.

| Function | Trigger | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `lookupRegistrant` | HTTPS | `Bearer $TOOL_TOKEN` | Known answers, event details and `still_needed` |
| `updateRegistrant` | HTTPS | `Bearer $TOOL_TOKEN` | Validate and save one answer |
| `releaseSeat` | HTTPS | `Bearer $TOOL_TOKEN` | Cancel, promote waitlist #1, renumber, enqueue the promotion call |
| `bolnaWebhook` | HTTPS | webhook token | Save call data, fill in answers, free the slot, dial next |
| `placeCall` | HTTPS | `Bearer $ADMIN_TOKEN` | Enqueue a call (server-to-server only) |
| `demoCall` | HTTPS | `Bearer $ADMIN_TOKEN` | `start`: reset the demo registrant and queue a call; `status`: live view of it |
| `dialerTick` | Scheduler, every minute | — | Time out stale calls, recover stuck dials, fill free slots |
| `upsertEvent` | HTTPS | `Bearer $ADMIN_TOKEN` | Create or update an event, by hand or from a Luma link |
| `importGuests` | HTTPS | `Bearer $ADMIN_TOKEN` | CSV import with capacity and waitlist assignment |
| `launchEvent` | HTTPS | `Bearer $ADMIN_TOKEN` | Queue calls to every eligible guest of an enabled event |
| `dialerStatus` | HTTPS | `Bearer $ADMIN_TOKEN` | Queue counts, items, registrants and recent calls |
| `adminSeed` | HTTPS | `Bearer $ADMIN_TOKEN` | Reset the demo event |

## Security

- **Firestore rules are deny-all.** No browser reads or writes Firestore; Cloud Functions and the web server use the Admin SDK.
- **Every endpoint needs a token** and returns 401 without one, compared in constant time. The agent's tools, Bolna's
  webhook and admins each have their **own** token, so one leak can't unlock the others.
- **Secrets live in Google Secret Manager:** `BOLNA_API_KEY`, `TOOL_TOKEN`, `WEBHOOK_TOKEN`, `ADMIN_TOKEN`,
  `DASHBOARD_PASSCODE`. None are in the repo; `.secrets.local`, `*.local.json` and `.env*.local` are git-ignored.
- **The browser never holds a token.** The dashboard is behind a passcode with a server-side session; the demo call
  goes through a server route. Nothing secret is ever a `NEXT_PUBLIC_` variable.
- **No personal numbers in git.** Demo phone numbers live only in Firestore and git-ignored local seed files.

## Testing

```bash
cd firebase/functions
npm test               # 33 unit tests: validation and limits, waitlist planning, spoken dates, call variables,
                       # E.164 numbers, webhook mapping, Hindi→English answers, Luma parsing, CSV import,
                       # dialer helpers, demo call, and the Bolna agent config that sync would push
npx tsc --noEmit       # typecheck
npm run test:emulator  # Firestore emulator: real transactions for update / release / promotion /
                       # renumbering / webhook linking (needs Java 21)
```

Every change to the voice was also checked with live calls; the scenarios are in
[`voice-scenarios.md`](./firebase/functions/test/voice-scenarios.md).

---

## Running it yourself

**You need:** Node 22, the Firebase CLI, a Firebase project on the Blaze plan, a Bolna account with one agent, and
Java 21 for the emulator tests.

### Backend

```bash
cd firebase/functions
npm install

firebase functions:secrets:set BOLNA_API_KEY
firebase functions:secrets:set TOOL_TOKEN
firebase functions:secrets:set WEBHOOK_TOKEN
firebase functions:secrets:set ADMIN_TOKEN

# Non-secret params go in functions/.env.<project-id>:
#   BOLNA_AGENT_ID=...  BOLNA_FROM_NUMBER=  MAX_CONCURRENT_CALLS=2  CALL_START_HOUR=10  CALL_END_HOUR=20

npm run deploy
```

### Agent

```bash
npm run agent -- show             # live agent config, tokens redacted
npm run agent -- sync --dry-run   # diff of what sync would change
npm run agent -- sync             # push prompts, tools, voice and webhook from git to Bolna
npm run agent -- calls 8          # last 8 transcripts
```

### Run an event

```bash
npm run event  -- --luma https://luma.com/<event> --capacity 40   # creates the event, disabled
npm run import -- --event LUMA-<ID> --csv guests.csv --dry-run    # preview
npm run import -- --event LUMA-<ID> --csv guests.csv
npm run event  -- --id LUMA-<ID> --enable
npm run launch -- --event LUMA-<ID> --dry-run                     # counts + sample call variables
npm run launch -- --event LUMA-<ID>
npm run dialer -- --event LUMA-<ID>                               # watch the queue
```

### Web

```bash
cd web
npm install
npm run dev                       # http://localhost:3000; config in web/.env.local
firebase deploy --only apphosting # from the repo root; secrets come from Secret Manager (see web/apphosting.yaml)
```

---

## Repository layout

```text
.
├── firebase/
│   ├── firestore.rules               # deny-all
│   ├── prompt/                       # Shail: system, welcome, hangup, extraction
│   └── functions/
│       ├── src/
│       │   ├── index.ts              # 12 HTTPS + scheduled functions
│       │   ├── logic.ts              # pure rules: validation, still_needed, release plan, spoken dates
│       │   ├── queue.ts              # transactional 2-slot dialer + callQueue state machine
│       │   ├── registrants.ts        # lookup / update / release (Firestore transactions)
│       │   ├── webhook.ts            # Bolna payload mapper, out-of-order guard, answer fill-in
│       │   ├── voice.ts              # language, STT, TTS and turn-taking config for Bolna
│       │   ├── events.ts · luma.ts   # multi-event upsert, public Luma page parser
│       │   ├── importer.ts · csv.ts  # idempotent CSV guest import
│       │   └── bolna.ts · http.ts · config.ts · db.ts · brand.ts · seed.ts
│       ├── scripts/                  # admin CLI (event, import, launch, dialer), agent sync, seed
│       └── test/                     # unit tests, emulator test, live voice scenarios
├── web/                              # shail-web: Next.js site, /demo and organiser dashboard
├── docs/design.md                    # design reference from the pitch deck
└── Ria Control/                      # legacy Expo dashboard, being replaced by web/
```

## Lessons from live calls

- **Speech-to-text language decides the conversation.** The first live call transcribed English as Devanagari
  ("आई कैन हियर यू"), and the model kept replying in Hindi. Per-language transcribers and an explicit
  "switch only when asked" rule fixed it.
- **Always pass every call variable.** With any missing, the model invented dates and sent the wrong `registrant_id`.
- **Silence isn't free.** An empty `pre_call_message` doesn't mean silence on Bolna; it means a stock filler line.
- **A read-back beats echoing.** Repeating each answer felt stiff; one summary sentence at the end catches mistakes naturally.
- **Queue first, call second.** The first version called Bolna straight from `releaseSeat`, which could break the
  2-call limit when two people cancelled at once.
- **Keep agent config in git.** Bolna's MCP `update_agent` silently ignores tools, LLM and transcriber changes, so
  the agent is updated by a REST sync script with a dry-run diff and a backup of the live config.

## Roadmap

- Wire the dashboard to live Firestore data through a server-only read path.
- Parse free-text `callback_time` and schedule the callback through the queue's `notBeforeMs`.
- A knowledge base for richer event Q&A (schedule, prizes, rules).
- WhatsApp follow-up with the confirmed details after each call.
- Restrict the webhook to Bolna's published IP addresses.

## History

Shail grew out of **Riya**, a prototype built at *Build Out Loud: A Wispr Flow × Bolna Hackathon*
([ComputerTech99/riya-event-ops](https://github.com/ComputerTech99/riya-event-ops), now archived). Shail adds
Hindi, event Q&A, the Next.js dashboard, the live demo call and a locked-down backend. Some infrastructure names
(the Firebase project, function URLs) still say `riya`.

## Team

**Team Encrypted**

- [Ojash Kumar Gupta](https://ojashkgupta.online) · [GitHub](https://github.com/ComputerTech99)
- Aditya Kumar
- Satyam

## License

[MIT](./LICENSE) © 2026 Ojash Kumar Gupta
