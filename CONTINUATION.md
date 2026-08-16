# ProposalSpark — Continuation Brief

Handoff document for picking this up in a new session. Written against the
51-section Master Build Directive. Last updated after session 3
(Claude added as the default AI provider — see §2).

## 1. What actually exists right now

A working Vite + React 19 + TypeScript app, the `ai-service` package wired
in under `src/ai/`, a real Express backend under `server/` supporting two
providers, and a Vitest suite — **39 tests, all passing.**

## 2. AI provider: Claude by default, Gemini still available

Session 3 added `server/claudeProvider.ts` and made it the default backend
provider. Recommendation and reasoning (asked and confirmed with the
project owner before building):

- The product's core job — nuanced professional writing under a strict
  anti-hallucination constraint — plays to Claude's strengths.
- Unlike the Gemini path, this one was actually verified reachable from
  the build environment: an unauthenticated request to
  `api.anthropic.com/v1/messages` returned a clean `401` (not a network
  block), and the full Express→ClaudeProvider→Anthropic path was booted
  and curl-tested end-to-end with a fake key, correctly translating the
  auth failure into a clean `503` rather than crashing.
- Provider choice is one env var, not a rewrite — `AI_PROVIDER=claude`
  (default) or `AI_PROVIDER=gemini` in the environment running
  `server/index.ts`. Both were tested this session; both boot and select
  correctly.
- Still not tested: real output quality from either provider with a real
  API key. That remains the first task for whoever has one.

**To go live:**
```bash
ANTHROPIC_API_KEY=your-real-key npm run server
# or: AI_PROVIDER=gemini GEMINI_API_KEY=your-key npm run server
```
then in the frontend's `.env.local`:
```
VITE_AI_ENDPOINT=http://localhost:8787/api/ai/complete
VITE_AI_PROVIDER_LABEL=Claude   # only needed if you switch to Gemini — update this to match
```

`AI_PROVIDER_NAME` (shown as a small badge on the Create page) is driven by
`VITE_AI_PROVIDER_LABEL`, not auto-detected from the backend (the browser
can't know what the server chose) — **if you switch the backend provider,
update this env var too, or the badge will show the wrong name.**

**Known follow-up, not done:** `ClaudeProvider` uses plain text-in/text-out
via the Messages API to match the existing `ModelProvider` contract, not
Claude's tool-use forced-JSON mode. Forcing schema-conformant output via
tool-use would be a real reliability upgrade over the current
regex-based JSON extraction/repair in `client.ts`, but it would mean
generating a JSON schema per prompt type and changing the contract for
every provider at once. Worth doing later; intentionally not done now to
keep this a contained, low-risk change.

## 3. File map

```
proposalspark/
├── netlify.toml                   # SPA redirect for static hosting
├── vitest.config.ts               # jsdom environment; includes server/**/*.test.ts too
├── server/                        # NOT bundled into the frontend
│   ├── index.ts                   # Express proxy — picks provider via AI_PROVIDER env var
│   ├── claudeProvider.ts          # ← default provider, network-verified this session
│   ├── geminiProvider.ts          # alternative provider, selectable via AI_PROVIDER=gemini
│   ├── route.example.ts           # alternative architecture (server-side AIService), reference only
│   └── __tests__/claudeProvider.test.ts
├── src/
│   ├── ai/
│   │   ├── client.ts              # ModelProvider interface + retry/validate loop — tested
│   │   ├── schemas.ts / prompts.ts / guard.ts / errors.ts / AIService.ts
│   │   ├── mockProvider.ts        # ⚠ demo-only offline provider
│   │   ├── apiProvider.ts         # browser-safe provider, POSTs to the backend
│   │   ├── activeService.ts       # ← provider + label switch lives here (env-based)
│   │   └── __tests__/             # client, guard, AIService — 23 tests
│   ├── export/exportDocx.ts       # real DOCX generation (docx library), code-split
│   ├── types/models.ts
│   ├── storage/                   # ProposalRepository, SettingsRepository — tested
│   ├── design-system/             # Primitives, Feedback, ProposalComponents, Shell (mobile-responsive)
│   ├── pages/                     # Landing, Create (shows AI engine badge), Workspace, Library, Settings, Pricing
│   ├── App.tsx
│   └── index.css
└── tests/mockProvider.smoke.ts    # manual end-to-end script
```

## 4. What's honestly NOT done

Per the directive's own rule (§38, §39): never claim an integration exists
that doesn't.

| Feature | Status |
|---|---|
| Live AI output quality | Backend wiring for both Claude and Gemini is real, curl-tested, and (for Claude) network-verified reachable; actual model *output* has never been read by a human — see §2 |
| Stripe / billing | Pricing page explicitly says so in the UI — not wired |
| IndexedDB / remote persistence | `ProposalRepository` interface is ready for a swap; only the localStorage impl exists |
| PDF export | Browser print-to-PDF (`window.print()`), not a generated PDF file — acceptable for MVP, not a full server-rendered PDF |
| Accessibility audit | Semantic elements + focus-visible states exist; no real screen-reader/keyboard walkthrough has been done |
| Scope-risk UI beyond the analysis panel | Directive §30 implies dedicated risk badges on the proposal itself; currently risks only show in the pre-generation analysis panel |
| E2E/browser tests | Vitest suite covers logic (ai/, storage/, export/) — no Playwright/Cypress pass over the actual UI flows |
| Real mobile device testing | This session fixed *measured* overflow issues (nav width, rigid grids) via responsive classes, but nothing has been checked on an actual phone or even a real browser viewport — verify before shipping |

## 5. Recommended order for the next session

1. **Test against a live model with a real key** (§2) — this is the
   biggest remaining unknown. Everything downstream of the model call is
   now tested; the model call itself has only been network-verified
   (reachable, auth errors handled cleanly), never read for output
   quality. Run `ANTHROPIC_API_KEY=... npm run server`, point the frontend
   at it, and paste real briefs across a few professions.
2. **E2E pass** — Playwright over the critical path (paste brief → generate
   → refine → save → reopen → export) would catch integration issues unit
   tests can't.
3. **PDF via server-side rendering** if print-to-PDF isn't good enough for
   real client-facing use — likely a small Puppeteer/Playwright route on
   the same Express server.
4. **Real device/browser QA** for the responsive fixes made this session —
   they're based on measured widths and Tailwind breakpoints, not visual
   confirmation in an actual mobile browser.
5. **Accessibility audit** — keyboard-only walkthrough of the full flow,
   screen reader spot-check on the workspace page (it's the most complex
   view).

## 6. How to run it

```bash
npm install
npm run dev              # dev server (mock AI, works offline)
npm run build             # production build — verified clean this session
npm test                   # Vitest — 39 tests, verified passing this session
npm run server             # real Express backend, Claude by default (needs ANTHROPIC_API_KEY)
AI_PROVIDER=gemini npm run server   # or Gemini instead (needs GEMINI_API_KEY)
npx tsx tests/mockProvider.smoke.ts   # manual pipeline smoke test
```

No environment variables are required to run the demo — `MockProvider` is
the default. Deploying to Netlify: `netlify.toml` is now in place for the
SPA redirect (client-side routes 404 on a static host without it — this
was verified working under `vite preview`, which has its own built-in
fallback, but a real static host needs the explicit redirect rule).

## 7. Session changelog

**Session 3** (this session):
1. Recommended and confirmed Claude as the default AI provider (over
   Gemini/OpenAI/multi-provider) — reasoning in §2.
2. Built `server/claudeProvider.ts`, matching the existing `ModelProvider`
   contract exactly — zero changes needed to `client.ts`, `prompts.ts`,
   or `AIService.ts`.
3. Made `server/index.ts` provider-selectable via `AI_PROVIDER=claude|gemini`
   instead of hardcoded to one provider; booted and curl-tested both paths.
4. Verified network reachability of `api.anthropic.com` from this
   environment for the first time (previously only Gemini's endpoint had
   been attempted, and that one is unreachable from here) — got a clean
   401, proving the path is real, not just the code.
5. Fixed a wrong-provider-name bug in the UI badge: it was hardcoded to
   say "Gemini" regardless of which provider the backend actually runs.
   Now driven by `VITE_AI_PROVIDER_LABEL`, with a comment warning that it
   must be kept in sync with the backend's `AI_PROVIDER` choice.
6. Added 7 tests for `ClaudeProvider` (auth header placement, key never
   leaked into request body, error handling for non-2xx/network
   failure/missing text block) — suite now at 39 tests, all passing.

**Session 2:**
1. Made AI provider selection automatic via `VITE_AI_ENDPOINT` instead of
   a manual code swap; surfaced it in the UI as a live/demo badge.
2. Built and curl-tested a real Express backend (`server/index.ts`),
   fixing an architecture inconsistency introduced mid-session (had
   briefly duplicated AIService server-side before simplifying back to a
   thin proxy — documented in `route.example.ts` so it doesn't happen
   again).
3. Added real DOCX export (`docx` library), caught and fixed a bundle-size
   regression it caused (691KB → 337KB main / 353KB lazy chunk) via
   dynamic import.
4. Wrote 32 Vitest tests across the retry/repair loop, the fabrication
   guard, the AIService facade, storage, and DOCX export — all passing.
5. Audited every page for responsive breakpoints, found and fixed real
   overflow bugs: Shell nav (measured ~450px content in ~375px viewport,
   no wrap fallback), plus three rigid `grid-cols-2`/`grid-cols-3` grids
   with no mobile stacking (pricing cards, settings form, landing
   features, workspace export toolbar).
6. Added `netlify.toml` for SPA routing on static hosting, matching the
   usual Netlify deployment pattern.

