# ProposalSpark — Build Comparison (Session 3)

Two implementations of the same directive exist as of this session, built
independently in different environments. This is an honest comparison, not
a sales pitch for either — written so you can make an informed call, not
have one made for you silently.

**`main` (canonical, on GitHub, presumably built via Claude Code with a real
Anthropic key)** vs. **`experiments/session3-express-vercel-standalone`**
(this sandbox's independent build, no real key available, network-limited).

## Where `main` is genuinely better — adopt these, don't rebuild them

| Area | `main` | My build |
|---|---|---|
| PDF export | Real `jsPDF` generation with pagination logic | Browser `window.print()` — honest, but a lesser feature |
| Deploy shape | Single Vercel build outputs landing + app together (`dist/index.html` + `dist/app/index.html`) from one `vite.config.ts` | Separate concerns — SPA only, landing is a React route, no static marketing page integration |
| Server error handling | Rate limiting per IP, payload size guard (60KB), correctly joins *all* text content blocks from the model response, maps 5xx→502 | No rate limiting, no payload guard, only reads the *first* text block (a real gap — multi-block responses would silently truncate) |
| Pilot readiness | Feedback widget + `api/feedback.ts` capturing structured pilot feedback to Vercel logs | Nothing — I didn't build this at all |
| Bundle/deploy target | Vercel serverless — matches a common deploy path for solo builders | Express — needs its own always-on host, more ops overhead for a solo dev |
| Test count | 27 tests, including `liveProvider.test.ts` | 39 tests, but see below — more isn't automatically better here |

## Where my build has something `main` doesn't — worth porting over, not worth switching for

| Area | My build | `main` |
|---|---|---|
| AI provider choice | Dual provider (`AI_PROVIDER=claude\|gemini` env switch), both boot-tested | Claude only, hardcoded — reasonable, since Claude is the right default, but no fallback if you ever want to compare |
| Mobile responsive audit | Found and fixed 5 real overflow bugs (measured nav width vs viewport, rigid grids with no breakpoints) | Unknown — I haven't visually audited `main`'s CSS for the same issues, and given the bundle includes real styling effort, it may already be fine. This needs a real check, not an assumption either way. |
| `ClaudeProvider` test coverage | 7 dedicated tests: key-in-header-not-body, 401 handling, network failure, missing-text-block | `liveProvider.test.ts` has 5 tests — likely covers similar ground from the client side, but the server-side proxy (`api/ai-complete.ts`) itself has no dedicated test file I could find |
| Design system | Standalone Tailwind primitives library (Button/Card/Input/Modal/Toast/etc.) as reusable components | Presumably has its own styling in `src/styles.css` + components — I have not done a visual/UX quality comparison, only a feature-presence one |

## What I'm NOT claiming

I have not visually compared the two UIs. I have not read every line of
`main`'s component code. "27 tests" and "39 tests" are not directly
comparable — different scope, different depth per test. This document
covers *feature and infrastructure* differences I could verify by reading
code and running builds/tests, not design quality or UX polish.

## Recommendation

**Keep `main` as canonical.** It's more deployment-ready and has pilot
infrastructure (feedback capture) that matters more right now than a
second AI provider option. Specific, bounded suggestions if you want
incremental improvements, roughly in priority order:

1. **Fix the single-text-block bug — in my build, not `main`.** I initially
   wrote this the other way around; checked my own code before publishing
   this doc and the bug is in *my* `claudeProvider.ts`
   (`content?.find(block => block.type === "text")?.text` — grabs only the
   first block). `main`'s `api/ai-complete.ts` already does this correctly
   via `.filter().map().join('')`. No action needed on `main` for this one
   — if you ever do pull my `ClaudeProvider` in for the dual-provider
   option, fix this first.
2. **Rate limiting is already there** — good, don't touch it.
3. **Consider a mobile responsive pass on `main`** using the same method I
   used here (measure actual pixel widths of nav/grids against a 375px
   viewport) rather than assuming either build is fine.
4. Dual-provider support is a nice-to-have, not urgent — `main`'s
   single-provider simplicity is defensible for a pilot.

I'm not making any of these changes to `main` without you saying so — this
is a report, not an executed plan.
