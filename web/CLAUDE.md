# shail-web

Shail's public site and organiser dashboard. Next.js 16 (App Router, TypeScript), Tailwind v4, Motion, Recharts.
Read `AGENTS.md`: this Next version differs from training data (async `params`, `proxy.ts` instead of middleware,
instant-navigation checks). Check `node_modules/next/dist/docs/` before using an API.

## Routes
- `/` landing page (deck slides 1–5, 9, 11, 12). `/demo` "Get a call from Shail".
- `/app` dashboard: Overview (deck slide 8), `/app/waitlist`, `/app/calls`, `/app/calls/[id]` (call log, EN/HI per turn),
  `/app/inbox`, `/app/insights`, `/app/setup` (4-step wizard). Only the sidebar (usePathname) and call detail (useParams) sit in Suspense, so pages always prerender; never wrap the whole shell or hide children behind a loading state.
- `/api/luma?url=` server-side Luma lookup (Luma blocks browsers).

## Data rules
- Every dashboard screen reads `useData()` from `src/data/store.tsx`. Derived numbers live in `selectors.ts` and `board.ts`.
- `NEXT_PUBLIC_USE_MOCK` (default on): `mock.ts` runs a self-animating demo event in the browser.
- Live mode (not built yet): server-only `firebase-admin` in route handlers, polled by the client. **The browser never reads
  Firestore** (rules are deny-all). "Call now", "Retry", "Promote" and `/demo` go through a server route that calls the backend
  `placeCall` with `ADMIN_TOKEN` (enqueue only). Never call Bolna from web. Backend schema is the source of truth.
- `/demo` is simulated in mock mode and says so on screen.

## Design rules (source: `../docs/design.md`)
- Tokens in `src/app/globals.css`: paper `#F4F4F1`, panel white, ink `#111111`, one accent blue `#6B8FB8`, hairlines `#D4D4CF`,
  greys for empty/declined. Colour only carries meaning. Light and dark themes (`data-theme`, saved in localStorage).
- Red Hat Display for UI and headlines; JetBrains Mono for numbers, times, IDs, labels, transcripts (`mono` utility, tabular).
  Noto Sans Devanagari for Hindi.
- Hairline grids (`frame`, `rule-t/b/l/r` utilities, or `gap-px bg-line` grids). No shadows, gradients, purple or emoji.
  Panels are square; pills are round.
- Signature: the seat grid (`SeatGrid`, `useSeats`): filled = confirmed, outline = empty, blue = promoted from the waitlist.
- All product and agent names come from `src/config/brand.ts`.

## Commands
```
npm run dev          # http://localhost:3000
npx tsc --noEmit     # typecheck
npm run lint
npm run build
```
