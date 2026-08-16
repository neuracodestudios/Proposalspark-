# ProposalSpark

ProposalSpark turns a client's brief into a proposal worth sending. Paste a
brief → it's analyzed → a proposal is generated → you refine and edit it →
save, copy, or export.

## Core workflow
```
Paste brief → Analyze → Generate → Refine/Edit → Save/Export
```

## Features
- Full analyze → generate → refine pipeline via a schema-validated, retrying
  AI client (`src/ai/core`), not a single-shot text blob
- Anti-hallucination guard enforced as a system rule on every AI call, plus a
  post-generation fabrication scanner that surfaces warnings in the editor
- Pricing estimates (competitive / recommended / premium) with reasoning,
  always labeled as estimates
- Scope-risk and missing-information detection surfaced before generation
- `MockProvider` — a full offline implementation of every AI operation,
  so the whole app works with zero API credentials
- Editable proposal, section by section
- Refinement toolbar (8 preset commands + free-text custom instructions)
- Proposal library: save, rename, duplicate, delete, status (Draft/Sent/Won/Lost), search
- Real export: copy to clipboard, PDF (jsPDF), DOCX (docx package) — no fake buttons
- Responsive dark UI matching the ProposalSpark brand

## Site structure
- `/` — the marketing landing page (static HTML, unchanged design)
- `/app/` — the React application

Landing page CTAs ("Start free", "Create your first proposal", "Go Pro")
link to `/app/`. In-page nav links (`#workflow`, `#features`, `#pricing`)
still scroll within the landing page. Clicking the "ProposalSpark" logo
inside the app links back to `/`.

`vite.config.ts` builds both pages via `rollupOptions.input` (`index.html`
for the landing page, `app/index.html` for the app) into a single `dist/`
you can deploy as one static site.



## Run

```bash
npm install
npm run dev
```

Dev server serves the landing page at `/` and the app at `/app/`.

Production build:

```bash
npm run build
npm run preview
```

Tests:

```bash
npm test
```

## AI integration
The UI only ever imports `src/ai/service.ts`, which wraps `AIService` around
a `ModelProvider`. `src/ai/service.ts` picks the provider at build time via
`VITE_AI_MODE`:
- unset / anything but `"live"` → `MockProvider` (offline, deterministic,
  zero cost — the default, so a deployment or local checkout with no key
  configured never breaks)
- `"live"` → `LiveProvider` (`src/ai/liveProvider.ts`), which calls the
  real model through the server-side proxy at `api/ai-complete.ts`

**The API key never touches the browser.** `api/ai-complete.ts` is a Vercel
serverless function — the only place `ANTHROPIC_API_KEY` is read — that
accepts `{ system, user }` and returns `{ text }`, matching the
`ModelProvider.complete()` contract in `src/ai/core/client.ts` exactly. All
JSON parsing, repair, schema validation, and retry logic stays client-side
in `client.ts`, so the proxy has zero knowledge of ProposalSpark's domain
schemas.

To add a different provider (OpenAI/Gemini) later: implement `ModelProvider`
against the same `/api/*` proxy pattern — nothing in the UI or `AIService`
changes.

### Deploying (Vercel)
```bash
npm i -g vercel   # if not already installed
vercel             # first deploy, links the project
```
Then in the Vercel project dashboard → **Settings → Environment Variables**:
- `ANTHROPIC_API_KEY` — your Anthropic API key (server-only, do **not**
  prefix with `VITE_`)
- `VITE_AI_MODE` = `live` — flips the app from MockProvider to LiveProvider

Redeploy after setting env vars (`vercel --prod`). `vercel.json` already
points the build at `npm run build` / `dist`, and registers
`api/ai-complete.ts` as a serverless function.

### Security notes for the pilot
- `api/ai-complete.ts` includes a basic per-IP rate limit (20 req/min) to
  cap blast radius from a leaked URL or bot traffic — this is in-memory per
  serverless instance, **not** durable or accurate under Vercel's scale-out,
  and is not a substitute for real auth
- There is currently no user authentication — anyone with the deployed URL
  can trigger AI calls (and therefore cost) once `VITE_AI_MODE=live` is set.
  Fine for a small pilot sent to named prospects; add auth before any wider
  distribution
- Consider setting a spend cap / usage alert on the Anthropic account while
  piloting

## Pilot feedback
A small feedback widget (bottom-right pill, `src/components/FeedbackWidget.tsx`)
is mounted globally in `App.tsx`. Testers can leave a 👍/👎 plus an optional
note from anywhere in the app. Submissions POST to `api/feedback.ts`, which
validates the payload and writes a structured JSON line to stdout — captured
as Vercel Runtime Logs, no database required for a small pilot.

**To read feedback:** Vercel dashboard → project → **Logs** tab, or
`vercel logs <deployment-url>` from the CLI. Filter/search for
`"proposalspark.feedback"`. Each entry has `rating`, `message`, `page`, and
a timestamp.

This is intentionally throwaway infrastructure — swap `api/feedback.ts` for
a real store (Postgres, Airtable, a Slack webhook) once volume or the need
for a searchable history justifies it. Nothing else in the app would need
to change; `submitFeedback()` in `src/lib/feedback.ts` is the only caller.

## Project structure
- `src/ai/core` — schemas (zod), prompt contracts, anti-hallucination guard,
  structured-output client with retry/repair, and the `AIService` facade
- `src/ai/mockProvider.ts` — offline `ModelProvider` implementation, derives
  output from the actual brief/proposal content, never fabricates credentials
- `src/ai/service.ts` — the single AIService instance the UI imports
- `src/components` — `ProposalEditor`, `RefinementToolbar`, `ExportBar`, `Sidebar`
- `src/pages` — `Dashboard`, `Proposals` (library), `Workspace` (create flow), `ProposalDetail`
- `src/lib/repository.ts` — persistence abstraction (localStorage today;
  swappable for a real backend without touching the UI)
- `src/lib/export.ts` — clipboard/PDF/DOCX export
- `src/types` — shared domain types

## Known limitations (see engineering report for full detail)
- Persistence is localStorage-only; no multi-device sync or real backend yet
- No authentication/multi-user support — see Security notes above before
  wide distribution
- `MockProvider` remains the default until `VITE_AI_MODE=live` is set;
  `LiveProvider` (real Anthropic calls via the server proxy) is implemented
  and tested but only active once that flag + `ANTHROPIC_API_KEY` are
  configured on the deployment
- PDF export is plain-text layout (no letterhead/branding treatment yet)
