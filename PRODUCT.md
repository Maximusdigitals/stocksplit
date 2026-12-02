# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary user: Maxwell, the builder.** Phone-only (Muse iOS app); he judges the site on a ~390px phone screen. Zero bug-bounty experience, new to hackathons. He wants the site to look beautiful and visually appealing, not templated.
- **Secondary audience: CoinGecko Long Tail hackathon judges** (Superteam / CoinGecko). They score Analytics and Trading track entries; results 22 Dec 2026. They see the live demo, the repo, and a ~2 min demo video.
- **End users (the product's imagined audience):** people holding tokenized stocks/ETFs/gold on Solana who want to buy the cheapest issuer's version of the same asset.

## Product Purpose

StockSplit is a tokenized-stocks arbitrage radar. The same stock, ETF or gold is tokenized by several issuers (Backed, Dinari, Ondo, xStocks, Matrixdock) at slightly different prices. StockSplit puts those prices side by side, shows the spread between the cheapest and most expensive issuer, lets the user watch an asset and set a spread-alert threshold, and charts the 14-day gap history. Success = a judge (or user) immediately understands "same stock, different issuer, different price" and can act on the widest gap in seconds.

## Positioning

The mechanism no neighbouring product truthfully copies: issuer-by-issuer price comparison of the *same* tokenized asset, computed from CoinGecko's RWA endpoints (`/rwas/markets`, `/rwas/{id}`, `/rwas/{id}/tickers`), with a spread alert that fires when the misprice gap crosses a threshold the user sets. It is a radar for mispricing, not a price ticker and not a trading terminal.

## Operating Context

- CoinGecko Long Tail hackathon, build window 1–15 Dec 2026, submission deadline 15 Dec 2026 23:59 UTC. Tracks: Analytics (primary), Trading (secondary). NOT submitted to Solana Perps.
- Live site is GitHub Pages (static export, basePath `/stocksplit`); no server, so the live site runs on clearly-labelled demo data until a build-time data step exists. Local dev runs the Next.js server with the `/api/rwas` route (CoinGecko key in `.env.local`, never committed).
- Demo data: 6 assets (AAPL, NVDA, TSLA, MSFT, SPY, XAU/gold), 2–3 issuer quotes each, deterministic 14-day gap history. Demo prices are invented and must always be labelled "Demo data — sample prices, not live".
- Maxwell checks the site on his phone; desktop is secondary.

## Capabilities and Constraints

- Routes: `/` (landing), `/stocksplit` (radar app). Dashboard route is starter chrome, out of scope.
- Radar features (must all keep working): asset table (desktop) / stacked asset cards (phone), search, type filters (All / Stock / ETF / Commodity / Pre-IPO, Pre-IPO hidden when no such asset exists), issuer comparison on row/card tap, 14-day gap chart with axes/gridlines/labels, watchlist (star) + alert threshold (default 2%, 1%/2%/5% quick chips), firing-alerts banner, refresh, demo badge, "Data by CoinGecko API" credit.
- Constraints: Next.js 16.4.6, Tailwind 4.3, shadcn/ui; static export for GitHub Pages (`output: "export"`, `basePath: "/stocksplit"`, `assetPrefix`, `trailingSlash`, unoptimized images; Cache Components / PPR off in export mode). The `/api/rwas` route handler cannot ship in the export; the client falls back to bundled demo data. Fonts: the Apple system stack is primary (tokens.css) — real SF Pro on Apple hardware; the Google Fonts `<link>` loads Inter + IBM Plex Mono ONLY as the non-Apple fallback (binary woff2 files cannot be pushed with the snapshot tool, so `next/font/google` self-hosting is out; SF Pro is never self-hosted — Apple's licence forbids it). No Vercel, no new accounts. Display type is NOT a serif: Bodoni Moda was rejected by Maxwell 2026-12-02 ("the font is still trash"). Numbers/prices stay mono, tabular, never serif. Mono display figures get tight tracking (`.tracking-mono-tight`, -0.10em — tuned for SF Mono's bearings; the old -0.16em was an IBM Plex Mono artifact and would crowd SF Mono) so a big "1.98%" reads as one number, not spaced-out digits. Display-size floor is 2.25rem on phones (`--text-display` clamp min) so the 3-sentence H1 lands on 3–4 lines at 390px. Radius is 12px on cards, 32px on pills (Mercury); sharp 4px corners for structural elements only. Touch targets ≥ 44px, no horizontal overflow at 390px (and at 320px). Body background is the paper token (the shadcn `bg-background` default painted the body white behind the wrapper — removed 2026-12-02). The app page carries `lg:pb-56` so the desktop detail chart — the last content on the page — has room to scroll to its draw trigger (top 35%); without it the trace stalled mid-draw (Mercury 2 verification catch).
- Brand commitments: product name StockSplit, wordmark STOCK/SPLIT; credit "Data by CoinGecko API"; demo data always labelled. The 20 @heydamir textured gradients exist as CSS variables in the repo; Kyoto dusk was the previous identity (chosen by Maxwell's delegate 2 Dec 2026). **Current identity (2026-12-02): Mercury — alpine banking** (see "Design system" below). Maxwell picked it from three real product systems (Linear / Mercury / Wise, saved from styles.refero.design) after rejecting five invented looks (Kyoto dusk, chart-recorder, Private Ledger oxblood "brown", Kelp Ledger, Riso Ledger — "Neither — try again"). The tree is in Mercury; the kelp/riso variants are saved in `~/workspace/hackathon-starter/colourways/` (`switch.sh kelp|riso|mercury`) as dev tools only — never offer them as user-facing options (rejected looks stay dead). Design rules from Maxwell's corrections: `DESIGN.md` (read before any rebuild).
- Inferred (not user-confirmed): the primary user for the *site* is the hackathon judge viewing on desktop, while Maxwell himself views on phone; both must read well. The visual tone the user wants is luxury / exclusive — his words (2026-12-02): "everything seems mid, from the fonts especially — the font doesn't look luxury enough, the spacings are also off and weird, the whole color theme that you chose is also mid, it doesn't show that oh this is something exclusive... the site needs to look good."

## Evidence on Hand

- Live demo: https://maximusdigitals.github.io/stocksplit/ (demo data: 6 assets, avg spread 1.16%, biggest gap TSLA 1.98%).
- Repo: https://github.com/Maximusdigitals/stocksplit
- Demo dataset in `src/lib/stocksplit.ts` (DEMO_DATA) — real numbers the UI must show.
- Design skills installed on the VM: impeccable, hallmark (50 themes), frontend-design, taste-skill, ui-ux-pro-max, jakubkrehel skills, motion-design-skill, GSAP — see `~/workspace/skills/INVENTORY.md`.
- Absent (must not be fabricated): real live prices (no CoinGecko key yet; claim form closes 12 Dec), user testimonials, customer counts, logos beyond CoinGecko attribution.

## Product Principles

1. The gap is the product: every screen must make the spread — cheapest vs most expensive — readable in one glance.
2. Numbers are the content: prices and spreads are mono, tabular, never serif, never decorative.
3. Phone first: if it does not read at 390px, it does not ship.
4. Honest data: demo data is always labelled; live data is always credited to CoinGecko.
5. One radar, two doors: the landing persuades, the app operates — same identity, same nav, no second site.

## Design system — Mercury 3: more effects + motion (2026-12-02, NOT pushed)

Mercury — alpine banking, from styles.refero.design (Refero style
3172cd4d-118a-4a16-a259-6b634d32322e). Ground onyx #171721; cards one
step lighter graphite #1e1e2a, 12px radius, 32px padding; separation by
value lift alone — no shadows, no borders. Text ivory #ededf3 on onyx,
monochromatic. One vivid cobalt accent #5266eb — the only chromatic
punctuation, reserved for the primary action, the widest-gap figure,
and the watched/firing state. Type (Mercury 2, 2026-12-02 — Maxwell:
"use the font that Apple normally uses"): San Francisco via the Apple
system stack (`-apple-system, BlinkMacSystemFont, "SF Pro Display",
"SF Pro Text"`, Inter only as the non-Apple fallback); SF Mono for
measured values ("SF Mono", SFMono-Regular, Menlo, "IBM Plex Mono" —
IBM Plex Mono BEFORE ui-monospace, or the generic shadows it and it
never loads). SF Pro is never downloaded or self-hosted (Apple's
licence forbids redistributing it); the system stack is the legitimate
route — real SF on Apple hardware including his iPhone, Inter / IBM
Plex Mono fallback on this VM's Chromium. Display 65px · 600 · 1.05,
tracking -0.02em (Apple formatting: Semibold display, tight tracking,
generous whitespace, minimal copy — DESIGN.md rules 10–11). Type scale
Major Second (1.125). Controls 32–40px pill radius; sharp 4px corners
for structural elements only. Rhythm 72px vertical between major
sections (112px desktop). Tokens in `src/app/tokens.css` (dynamic
`@theme` so a `.ss-light` subtree can re-theme — the light band);
saved copy in `~/workspace/hackathon-starter/colourways/mercury/`
(kept in sync). What Mercury does NOT do: decorative gradients, loud
accents everywhere, bold 700+ shouting, drop shadows on cards.
Adaptations (documented in tokens.css): body is 17px / tracking
−0.37px (Mercury 3 — Leo's Apple card, DESIGN.md rule 12; Mercury's
20px base is for marketing pages), card padding 24px phones / 32px
desktop.

Motion (Maxwell's reframe 2026-12-02: static builds feel like
"something a three year old can technically code" — motion is
mandatory, not a layer; and 2026-12-02 ~10:44 WAT: "I'm not seeing
the motion graphics" — Mercury's motion was too restrained, and its
interactive half never ran at all: the tilt, chart zoom, fast tape
and fast counter were written as React hooks in motion.tsx that
nothing ever called. The live motion is ONLY the `Motion` component's
DOM-scan wiring — never add a motion hook expecting it to run; wire
it in the scan functions and verify it by sampling transforms live).
Stack: Lenis smooth scrolling + GSAP ScrollTrigger (npm registry
installs only; never from the motion-skills clone dirs). Premium
archetype: 350–600ms, cubic-bezier(0.16,1,0.3,1), 0% overshoot.
Mercury 2 motion — visible on first scroll and interactive:
scroll-linked transforms on the big graphics (hero lines travel -85%
and vanish, the skyline shrinks to 0.90 and tilts 1.5° as the hero
scrolls away, the gap chart zooms 0.92 → 1 as it enters, the hero
panel folds 7°); pointer/touch-reactive (skyline tilt ±6°/9° + cobalt
spotlight following the pointer, drag-to-scrub chart cursor with
day + value, hover lift on cards/panels, press states); continuous
ambient motion (skyline cell wave 3s, strands drift 32s ±22px, tape
at 60px/s base with ×4 velocity boost, record figure counts in 1.4s).
Mercury 3 motion (2026-12-02, Maxwell: "add more effects and
motions" — pure density, same system, same copy, same features):
ambient turned up (cell wave 2.4s + breathe to brightness 1.55,
strands 18s ±34px + per-line shimmer, tape 85px/s base with ×6 boost
to ~200px/s); pointer everywhere (cobalt spotlight on readings tiles,
asset cards, moment panels and both detail Cards; magnetic press on
CTAs, tabs and stars — lean up to 6px, press 0.94–0.97; the chart
scrub now shows the full readout — day + value, vs Day 1, vs prev —
with a 2.8s hold after the pointer leaves); scroll-linked
transformation (parallax on strands −14 / grain +10, hero lines exit
−95%, panel folds 10°/−48px, skyline scrubs to 0.86/2.5°/−10%, chart
zooms 0.88/y28/−1°→0, sections travel ±26/32px instead of fading,
count-up 1.6s with a back.out(1.15) overshoot + pop); the gap chart
redraws as you scroll (Stillwater contours trail the trace with a
0.12/0.25 delayed start, area wash fades in) and now carries
Scrolltide's SELENE drawn path — a rider (cobalt ring) rides the draw
head with a counter reading the value there ("Day 4 · 2.72%"), mid-draw
only, hiding while the pointer scrubs. One rAF loop (GSAP's ticker
drives Lenis at lerp 0.09 and every ScrollTrigger — the trace draw's
catch-up lerp moved off its own raw rAF loop onto the ticker); no CSS
transition on any scroll-written property (the star's and the entering
card's transitions are scoped off while GSAP owns their transforms).
Frame-numbered timing for every effect (DESIGN.md rule 13 + timing
table); reading holds measured (hero legible to scrollY ~350px, text
reveal settled hold ~370px, scrub readout 2.8s); motion blur declined
everywhere (it would smear the reading holds). Per section: hero
(strands drift 18s, skyline cells light bottom-up then wave, H1 lines
travel + vanish, panel parallaxes + folds 10°, record figure counts
up with pop, gauge fills), tape (velocity-reactive — speeds up with a
fling, reverses on a fast scroll-up; pause button), light band flip
(dark→light as a scroll beat), moments tabs stagger in, chart draws
progressively (strokeDashoffset driven from ScrollTrigger.onUpdate +
ticker lerp — GSAP's scrubbed fromTo on that property snapped),
detail chart draws on scroll (desktop) / on mount (phone sheet),
cards stagger with locus x-convergence (±26px) and a spring overshoot
(+2.6px, back.out(1.7)) with the supporting line trailing 0.1s
(measured gap 0.61), toasts animate on fire. `prefers-reduced-motion`
respected (motion off, content fully readable; the cell wave and flag
pulse stop too; the draw rider + counter never appear — wireTrace
never runs there).
Motion wiring in `src/components/motion.tsx`; the diagnoses that
must not be re-broken are documented in the file: never an unguarded
`ScrollTrigger.refresh()` inside the MutationObserver (feedback loop
that crashed the renderer), the trace is driven by plain JS from
onUpdate, not a scrubbed fromTo, and the live motion is the scan
wiring — not hooks.

Fold-ins (all in the build; declines with reasons in STOCKSPLIT.md):
- ercankeskinx (10 design languages): Strandly (base — strands as
  price flow, "One stock. / Every issuer."), Summit Orbit (gap chart
  IS the mountain, summit flag on TSLA 1.98%, route markers Day 1/7),
  Stillwater (chart as stacked contour terrain), plus anvilry race
  bars, Tetherline thread, mazewright trace draw, Solstice tile
  stagger, Brineguard edge gauge, locus swarm convergence, Regolith
  numbered descent. Meta-lesson: one obsessive idea per section.
- maybeflorent (Numeris + 9 templates): bar-chart hero (the Skyline),
  dark→light flip as a scoped light band, "How the radar works" as a
  3-step roadmap, "Why you overpay" checklist (the mono footnote was
  CUT in Mercury 2 — minimal copy, rule 11), two-tone headline, alerts
  as an invite / waiting room, live-product UI instead of icon cards
  (JSON mockup), scroll-fold hero (7° — Mercury 2, was 4°),
  magazine story section folded into Why-you-overpay.
- kevindatas (Magic UI / Vaul / Sonner / Recharts): Magic UI as GSAP
  recipes (text-reveal, scroll-based-velocity tape, highlighter) —
  NOT imported components (one animation engine); Vaul bottom sheet
  for asset detail on phones; Sonner toasts for watch/alerts; Recharts
  DECLINED on merit (hand-rolled SVG owns the scrubbed draw).
- Emil Kowalski skills (audit loop): review-animations findings
  applied (race bars + gauge + thread fill on transform/clip-path,
  not layout properties; star press 0.96; no `transition: all`);
  find-animation-opportunities (tape pause button); remove-animations
  (nothing to delete — the brief's motion is documented); break-ui
  (worst-case/empty/one fixtures + guards, see below);
  web-design-guidelines (skip link, keyboard cards + symbol buttons,
  `?asset=` deep-link, aria-live toasts, touch targets, safe areas).
- Ilia "alloy" posters + texture library (DESIGN_LIBRARY.md,
  2026-12-02): pixel-field skyline (bars rebuilt as cell columns that
  light bottom-up, then wave continuously in Mercury 2), hero halftone
  grain (generated dots, not a photo). The chart parameter readout
  ("window 14d · points 14 · max … · min …") was CUT in Mercury 2 —
  Maxwell calls readouts on graphics "weird"; minimal copy, rule 11.
  Code-overlay and cube-lattice declined (already embodied / fights
  Mercury); riso/dither photos declined (scenic photography, off-system
  colour — Mercury has no photography).
- Leo @double_burger_2 (real big-tech DESIGN.md, Mercury 3): Apple's
  card only — body 17px/−0.37px (rule 12), one-accent discipline with
  Apple's justification, no gradients/shadows; Linear 1px hairline on
  the record panel; Stripe tabular figures (already on). DECLINED:
  fog-white light theme, 999px pills system-wide (one experiment on the
  hero CTA — no visible change, 32px already exceeds the 24px needed),
  JetBrains Mono (third mono, no gain).
- beamnxw (Motion Engineering with Opus 5.5, Mercury 3): frame-numbered
  timing for every effect (DESIGN.md rule 13 + timing table), reading
  holds measured and extended (text reveal 40% → 50% end, hold
  ~270px → ~370px; scrub readout 2.8s hold), spring-tuned stagger
  (back.out(1.7), +2.6px overshoot, label trails 0.1s), cursor-path
  guard (magnetic defers to [data-entering]), motion blur declined
  everywhere (it would smear the reading holds), three-still review
  (9 stills; caught the light-band ink + the readout clip).
- Scrolltide AI Studio (Mercury 3): SELENE drawn path on the gap chart
  (rider + counter, mid-draw only), single-scroll-loop engine
  discipline (one rAF loop, Lenis lerp 0.09, beats as progress windows,
  no CSS transition on scroll-written properties), scrollshot
  checkpoint QA (0/25/50/75/100% desktop + phone + reduced-motion).
  DECLINED: the house look (999px pills, 28px cards, tinted-ink
  ground) — Scrolltide's system, not Mercury's; the library builds
  (patterns only, no attribution owed).

Break-ui (dev-only): `?data=worst|empty|one` swaps the dataset at the
data boundary (fixtures in `src/lib/stocksplit.ts`); the toggle renders
only when the page loaded with a `?data=` param. Worst case: 142%
spread, 1-issuer asset, 0-issuer asset ("No issuers yet", no crash),
very long name/issuer, $1.23M price, 12-issuer asset. Guards: cheapest/
dearest only called with quotes present; `biggestSave` is "—" with no
quotes; flat chart histories dedupe their gridlines; `fmtCompactUsd`
has B/T tiers. Verified: 320px + 390px + 1280px, worst/empty/one
contexts, keyboard + deep-link + aria-live checks.

Design library (shared with the Content chat): before any new visual
direction, check `~/workspace/content/DESIGN_LIBRARY.md`. If a new post
contradicts Mercury, do NOT silently switch — flag it to Maxwell first.
Elysium brand assets are for content, not the site.

Verification: `npm run build` + Pages static export pass; real
390px/320px/1280px renders via Playwright (Chromium on the VM);
`~/workspace/hackathon-starter/verify/check.mjs` — **93/93 checks,
exit 0, clean errors** (2026-12-02). Mercury 2:
`~/workspace/hackathon-starter/verify/check2.mjs` — **109/109
checks, exit 0, clean errors** (2026-12-02; one mid-pass run read
108/109 on a timing flake, final run 109/109), including the live
measured motion (tilt rotationY ±0.055, skyline scale 1.00 → 0.90,
tape 58–61px/s rest / 140px/s scrolling, chart zoom 0.92, scrub
cursor "Day 11 · 1.94%") and the Apple font stack with Inter /
IBM Plex Mono as fallbacks. Scroll video is frames + ffmpeg
(`verify/frames2.mjs` — Playwright's recordVideo writes nothing on
this VM): `mercury2-motion-390-scroll.webm`, 48 frames, 9.6s,
390×844 VP9. Mercury 3: `~/workspace/hackathon-starter/verify/check3.mjs`
— **168/168 checks, exit 0, clean errors** (2026-12-02; run 11 read
167/168 on a tape-boost timing flake — 167.99 vs the 2× bar, re-ran
168/168 with boost 198.7), including the live measured Mercury 3
motion (tape 85 rest / 168–199 boost, stagger overshoot +2.6px, label
trail gap 0.61, rider "Day 5 · 2.84%" mid-draw, trace monotonic
[1, 0.63, 0.4, 0.04], scrub readout fits the svg at the summit,
scrollshot checkpoints alive at every depth on 390 + 1280, light-band
contrast guard). Scroll video is frames + ffmpeg (`verify/frames3.mjs`):
**`mercury3-motion-390-scroll.mp4`, 62 frames, 12.4s, 390×844,
H.264 yuv420p faststart** (MP4 — WebM does not play on Maxwell's
iPhone) + the 9 three-stills (`mercury3-still-{hero,app,chart}-{open,result,close}.png`)
+ scrollshot checkpoints (`scrollshot-landing/`, `scrollshot-app/`,
report.json — the only flags are the VM's Google Fonts tunnel failure
and the expected /api/rwas 404 in the static export). Screenshots +
video in `~/workspace/hackathon-starter/redesign-2026-12-02/`
(mercury3-*). **NOT pushed — parent shows Maxwell the screenshots +
video first.**

## Accessibility & Inclusion

- WCAG AA contrast for body text; 44px minimum touch targets; keyboard focus visible; `prefers-reduced-motion` respected; content visible with scripting off where the static export allows.
