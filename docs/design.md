# Shail design reference (from the pitch deck, 24 Nov 2026)

The dashboard (`web/`) must look like the deck, not a SaaS template. Values were sampled from the deck PDF.

## Tokens

| Token | Light | Use |
|---|---|---|
| `paper` | `#F4F4F1` | page background (deck canvas; slightly cooler than the brief's `#F3EFE6`; deck wins) |
| `panel` | `#FFFFFF` | dashboard panels (deck slide 8) |
| `ink` | `#111111` | text, filled seat dots, black pills |
| `blue` | `#6B8FB8` | the ONE accent: promoted-from-waitlist seats, waitlist tile, live highlights, extracted-answer tags |
| `line` | `#D4D4CF` | hairline grid, empty-seat dot outline |
| `muted` | `#60605F` | mono labels, timestamps |
| `faint` | `#9A9A96` | secondary headline words ("never show up."), declined/empty numbers |

Dark theme: invert paper/ink (`#111111` page, `#F4F4F1` text), panels `#1A1A1A`, lines `#2E2E2C`; blue stays `#6B8FB8`.
No shadows, no gradients, no purple or lavender, no emoji. Radius 0 on panels. Pills are fully rounded.

## Type

- **Red Hat Display** (Regular 400; Medium 500 at most): UI, headlines, big numbers. Headlines are large and tight (letter-spacing about −0.02em); a second phrase is often set in `faint` grey ("sure *every seat gets used.*").
- **JetBrains Mono**: numbers, timestamps, IDs, section labels ("02 / THE PROBLEM", uppercase, small), transcripts, table headers. Always `tabular-nums`.
- Devanagari fallback: Noto Sans Devanagari (the deck used Kohinoor Devanagari).

## Components seen in the deck

- **Hairline grid**: the whole page is cells divided by 1px `line` rules, inside a thin outer frame.
- **Seat grid of dots** (signature): filled `ink` = confirmed, outline `line` = empty or declined, `blue` = just promoted from the waitlist. Caption in mono: `12 / 40 seats filled`. Dots animate live.
- **Stat row** (slide 8): Confirmed (ink) · Declined (faint) · Unreachable (faint) · Waitlisted (blue-filled cell). Label in small sans, number huge.
- **Call log** (slide 4): mono rows `00:04  AARAV  Yeah, go ahead.`, speaker in caps, extracted answers as blue pills (`food: veg`, `t-shirt: M`). Header `CALL LOG #0147 · AARAV S.` and `00:21 · COMPLETED`. Footer `→ Written to sheet, row 47` / `Next call`.
- **Live call feed** (slide 8): name, mono timestamp right-aligned, one mono status line; promotions in blue ("Waitlist → seat 112").
- **Bars** (drop-out reasons): thin ink bar on a `line` track, mono labels and counts.
- **T-shirt boxes**: small outlined cells with mono size and count.
- **Pills**: black with white text ("Built on Bolna", "● Live · 14 calls in progress"), or outlined ("Export for vendors →", language chips `English` `हिन्दी` `Hinglish`).
- **ASCII-art wave texture** (`s S 0 $ : ;` characters) as decoration in empty cells; in blue panels it's printed in ink.
- **Flow diagram** boxes: solid = done, dashed = pending or optional, black fill = active, blue fill = waitlist.

## Screen mapping

- Mission Control = slide 8 layout: header `SHAIL  DevSummit Bangalore · Sat 29 Nov · 300 seats` + live pill; stat row; seat map + drop-out reasons | food + T-shirts + export | live call feed.
- Call detail = slide 4 call log.
- `/demo` = slide 9: "Don't take our word for it. Take her call." + phone input + language chips + guardrail list. The deck's QR code should point at `/demo`.
