# StockSplit — design rules (Maxwell's corrections, written down)

<!-- learn-taste (Emil Kowalski): his corrections, turned into written
     rules so they stop repeating. Every rule below is a thing Maxwell
     said about a build, quoted in his words, with the date. A future
     rebuild that breaks one of these is a regression, not a choice.
     The checkable ones are enforced by code where noted; the rest are
     enforced by the screenshot review before any push. -->

## The anchor

- **Mercury is the system.** Maxwell picked it 2026-12-02 from three real
  product systems (Linear / Mercury / Wise, saved from styles.refero.design).
  Build toward that system — its measured values, its restraint — not another
  invented vibe. The Mercury values live in `src/app/tokens.css` and the saved
  copy in `~/workspace/hackathon-starter/colourways/mercury/tokens.css`
  (kept in sync; `switch.sh mercury` restores them).

## His corrections, as rules

### 1. No brown / oxblood — ever
- His words, 2026-12-02 08:00 WAT, rejecting the Private Ledger:
  **"you went for brown? really"**
- Rule: no brown, oxblood, rust, or warm-dark-red ground, ink, or accent
  anywhere. The oxblood ground read brown on his phone; a near-black warm
  red is brown on a phone screen. If a direction needs a dark red, it is
  the wrong direction.
- Checkable: the colourway tokens must not contain a ground/ink/accent in
  the brown family. (No automated check yet — the screenshot review is the
  gate.)

### 2. No generic luxury clichés
- His words, 2026-12-02 08:00 WAT, on the three replacement colourways
  (black + champagne gold, ivory paper + ink + gold, midnight navy + gold):
  **"these are all generic"**
- Rule: black+gold, ivory+gold, navy+gold — and any other "luxury starter
  pack" pairing — are banned. A direction must have a point of view rooted
  in the product (Mercury: alpine banking; Kelp: the market's green;
  Riso: the printer's mark), not a pairing anyone could guess.
- His earlier verdict on the Kyoto dusk build, 2026-12-02 05:43 WAT:
  **"terrible ui"**; and 05:34 WAT: **"bro what is that bland ass ai site"**.
  Bland and generic are the same failure.

### 3. No Bodoni Moda — and no Didone display face as the default
- His words, 2026-12-02 08:02 WAT: **"the font is still trash"**
  (about Bodoni Moda, the Private Ledger's display face).
- Rule: Bodoni Moda is out. More broadly, a high-contrast Didone serif
  is not the display face unless he asks for it. The current display face
  is San Francisco via the Apple system stack (Mercury 2, rule 10) —
  Inter is only the non-Apple fallback.

### 4. Fonts must feel luxurious; spacing must not be weird; the whole colour theme must read exclusive
- His words, 2026-12-02 07:42 WAT, on the chart-recorder build:
  **"everything seems mid from the fonts especially the fonts the font
  doesn't look like luxury enough the spacings are also off and weird the
  whole color theme that you chose is also mid it doesn't show that oh this
  is something exclusive … the site needs to look good"**
- Rule: "mid" is the failure mode — safe defaults, a theme with no point
  of view, spacing from no scale. The counters are written into the system:
  one spacing scale (4px base; section rhythm 72px phones / 112px desktop,
  used by every section without exception), one type scale (Major Second,
  1.125), display 600 with tight tracking (-0.02em), generous whitespace.
  A rebuild that invents one-off paddings or a second scale is
  drifting back to mid.

### 5. Motion is mandatory — static builds read as a child's work
- His words, 2026-12-02 ~08:34 WAT: the site must be "interactive smooth...
  maybe with moving text so like as you scroll the text move and vanish...
  more dynamic... a lot of motion graphics". And: the static builds feel
  like **"something a three year old can technically code"**.
- Rule: every rebuild includes real scroll-driven motion (Lenis + GSAP
  ScrollTrigger: hero lines that travel and vanish, the gap trace that
  draws on scroll, the ticker that actually moves, staggered cards,
  count-up figures). A static polish pass alone does not satisfy the brief.
  Motion is verified with scroll-position screenshots and a scroll video,
  not asserted.
- His correction, 2026-12-02 ~10:44 WAT, on the Mercury build:
  **"I'm not seeing the motion graphics"**. The Mercury motion was too
  restrained — and, worse, the interactive half of it (pointer tilt,
  chart zoom, fast tape/counter) was written as React hooks in
  motion.tsx that nothing ever called, so it never ran on the live site.
  The live motion is ONLY the `Motion` component's DOM-scan wiring
  (wireHero, wireSkyline, wireTrace, wireTape, wireCount, wireReveal,
  wireStaggerGroup, wireTextReveal, wireHighlighter, wireThread). Never
  add a motion hook expecting it to run; wire it in the scan functions
  and verify it with a measured check (transform/opacity sampled live),
  not by reading the code.
- Rule (Mercury 2): motion must be VISIBLE on first scroll and
  interactive — scroll-linked transforms on the big graphics (the
  skyline shrinks/tilts as the hero scrolls away, the gap chart zooms
  as it enters), pointer/touch-reactive surfaces (skyline tilt +
  spotlight, drag-to-scrub chart cursor, hover lift on cards), and
  continuous ambient motion (cell wave, faster strands, velocity-reactive
  tape at 60px/s base). If a motion reads subtle in the scroll video,
  turn it up before showing him. prefers-reduced-motion still respected.
- Counter-rule (remove-animations): motion serves the product — the radar,
  the gap, the alert. Decorative motion that does not carry information
  (floating blobs, gradient washes, confetti) is cut. The brief's three
  motion moments are the budget; a fourth needs a reason.

### 6. Don't re-offer rejected looks
- His words, 2026-12-02 08:33 WAT, on Kelp vs Riso: **"Neither — try again"**
- Rule: a look he rejected is dead. Do not ship it as a theme switcher
  option, do not re-present it, do not offer it "as an alternative".
  The colourways switcher (`colourways/switch.sh`) stays a dev tool; the
  kelp/riso variants are not user-facing options.

### 7. Screenshots before any push
- Standing rule since 2026-12-02 06:12 WAT, and his words 07:43 WAT:
  **"You can make it live so I can test the site. I need to test the site."**
- Rule: no push to GitHub (main or gh-pages) until he has seen screenshots
  (and a scroll capture for motion) and approved that version. The one
  exception already used: he explicitly said "make it live so I can test"
  for the chart-recorder version.

### 8. The CoinGecko claim stays parked until the site is finished and approved
- His words, 2026-12-02 07:23 WAT: **"finish the site before all this"**
- Rule: no nudges about the Analyst key claim until the site is done and
  he has approved it. (Form closes 12 Dec 2026; email on file is
  voidhyperliquid@gmail.com.)

### 9. No Vercel, no new accounts — GitHub Pages only
- His words, 2026-12-02 00:57 WAT: "Don't use a vessel deploy I don't
  create any other account just you know launch it on GitHub itself".
- Rule: hosting is GitHub Pages (manual gh-pages branch pushes; Actions is
  blocked by the billing lock). Do not propose Vercel or another host.
  Do not re-propose fixing the GitHub billing lock unless he asks.

### 10. The Apple font — San Francisco, the honest way (Mercury 2)
- His words, 2026-12-02 ~10:44 WAT: **"Use the font that Apple normally
  uses"** — and Apple's formatting: the size and shape ratio of the
  fonts, the way Apple formats everything. He calls Apple's site clean.
- Rule: the display/body stack is the Apple system stack —
  `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text",
  "Helvetica Neue", Arial, sans-serif` (Inter only as the non-Apple
  fallback), and values are `ui-monospace, "SF Mono", SFMono-Regular,
  Menlo, "IBM Plex Mono", monospace` — with "IBM Plex Mono" BEFORE
  ui-monospace, or the generic shadows the webfont fallback and it never
  loads on Linux/Windows. On Apple hardware (including his iPhone, the
  device he judges the site on) this renders REAL San Francisco; on this
  VM's Chromium it falls through to Inter / IBM Plex Mono, which is the
  fallback working as designed — never claim the VM renders SF.
- Rule: NEVER download or self-host SF Pro woff2 files — Apple's licence
  does not allow redistributing the font. The system stack IS the route;
  the Google Fonts link loads Inter + IBM Plex Mono only as the fallback.
- Apple formatting: display 600 (Semibold — Apple's headline weight),
  tight tracking (-0.02em at display size, tighter on the biggest sizes),
  tight leading, generous whitespace, small restrained section labels
  (the "StockSplit ·" prefix on every running head was cut), minimal copy
  (rule 11). Big display type, tight tracking, lots of air — that is what
  "clean" means here.
- Mercury 3 (Leo @double_burger_2's "real big-tech DESIGN.md" card,
  rule 12): body is **17px / tracking −0.37px** — `--text-md: 1rem` →
  `1.0625rem` in tokens.css, `letter-spacing: -0.37px` on the body rule
  in base.css. Was 16px / tracking normal. Display/headings keep
  −0.02em; mono keeps its own tracking; `.micro` keeps 0.16em.

### 11. Minimal copy — effects and background first, no text unless asked
- His standing rule from the content chat (2026-12-02), now applied to
  the site: effects and a good background first, minimal or NO text on
  graphics — he called the readouts/code/params on the Elysium alloy
  posters "weird". He will say when he wants text added.
- Rule (Mercury 2): cut the copy to the minimum the product needs —
  labels, figures, CTAs, and the data itself (asset names, spreads,
  issuers, watchlist). Cut: story paragraphs, checklists' middle
  explanations, formula notes ("spread = …"), mono microcopy footnotes,
  chart parameter readouts, "how to read it" explainers, marketing
  closers ("Make it yours.", "Watch an asset and you are in"). Keep:
  product labels, demo/live badges, the CoinGecko attribution, and the
  hackathon credit in the footers. Let the visuals carry the page.

### 12. Apple's DESIGN.md card — take the discipline, not the light theme (Mercury 3)
- Source: Leo @double_burger_2, "真实大厂的 DESIGN.md" (10 real big-tech
  spec cards, awesome-design-md). The Apple card: SF Pro Display, body
  17px tracking −0.37px, fog-white base #F5F5F7, ONE accent #0066CC,
  999px fully-rounded radius, no colour gradients, no drop shadows,
  pass-through blur nav.
- Rule: take the **type/palette discipline** — body 17px/−0.37px (rule 10),
  the one-accent discipline (already Mercury's rule, now with Apple's
  exact justification: one accent, one job), no gradients, no shadows.
  The other nine cards are reference for the same discipline: Linear's
  1px hairline + micro-glow (the record panel's hairline, one card only),
  Spotify's "accent is a verb" (cobalt = widest gap, never decoration),
  Stripe's tabular figures (already on — tabular-nums/slashed-zero).
- DECLINED, with reasons: fog-white light theme (fights Mercury's dark
  onyx — the light band is a two-section flip, not the page); 999px pills
  system-wide (would kill Mercury's 12px cards); Cursor's JetBrains Mono
  (a third mono for no gain — SF Mono is primary per Apple's card, IBM
  Plex Mono the fallback already loaded).
- 999px pill EXPERIMENT: hero primary CTA only (`rounded-full`). Result:
  no visible change — the 32px pill already exceeds the 24px needed for
  full roundness at 48px height. Kept (harmless, one place), not rolled out.

### 13. Motion engineering — frame-numbered timing, holds, springs (Mercury 3)
- Source: beamnxw, "Motion Engineering with Opus 5.5" (X article, read
  in full). A scroll-driven product, not a Remotion video — frame numbers
  translate to scroll progress / ms (30fps: 1f = 33.3ms). Every effect
  gets explicit start/end numbers (the timing table below), each editable
  separately. No effect "fades in" — it starts at scroll progress X or
  frame N and ends at Y.
- READING HOLDS: a hold counts from the point where the words are
  legible; an 8-frame hold at 30fps is only ~0.27s — read aloud and
  extend any hold that ends before you finish. Measured: hero headline
  stays legible (opacity ≥ 0.7) through scrollY ~350px and fully legible
  from ~1.0s after load until the user scrolls; the text reveal's settled
  hold is ~370px of scroll (was ~270px — the scrub end moved from top
  40% to top 50% to buy it); the scrub readout holds 2.5s fully visible
  + 0.3s fade (84f total) after the pointer leaves; count-ups hold
  indefinitely once settled.
- SPRING TUNING: card entrances are tuned one parameter at a time,
  destination fixed. Stagger: back.out(1.7), ±26/32px locus, 0.6s (18f),
  0.06s (2f) stagger — overshoot ~+2.6px past destination, measured
  live. Supporting info trails the headline by 0.1s (3f): the label
  rises a further 8px over 0.5s (15f), ending the moment the card
  settles — measured gap 0.61 opacity at the card's half-lit crossing.
- CURSOR PATHS: the cursor identifies the next action — keep attention
  on the button until its response appears, then let the result own the
  reading window. If a cursor crosses a headline during a card entrance,
  delay one event or change the path. Applied: magnetic defers to
  `[data-entering]` (a parked pointer over a tab during entrance leans
  at most +2.6px — the entrance overshoot only, no magnetic addition);
  the scrub readout holds 2.8s so the result owns the reading window;
  the draw rider hides while the pointer scrubs (the pointer owns the
  chart then).
- MOTION BLUR: DECLINED everywhere, per candidate — hero line exit is
  scroll-scrubbed (blur would flicker with scroll direction and smear
  the headline during its hold); card stagger is ±26/32px over 0.6s
  (too short; blur would smear card text during the label arrival and
  the reading hold); the tape must stay legible (it is a ticker); the
  count pop is 16px/0.9s (too small to need it). The bounded request is
  "no blur" — the reading hold stays clear everywhere.
- SOUND (§11 of the playbook): does not transfer — the site has no audio
  track; press feedback is visual (magnetic scale + toast).
- THREE-STILL REVIEW: render opening / product-result / closing frames
  and inspect readability, cropping, overlap, closing-action space
  before adding movement detail — for the hero, the app fold, and the
  chart section (9 stills: `mercury3-still-{hero,app,chart}-{open,result,close}.png`).
  What it caught: the light-band ivory ink (rule 14's sibling fix — the
  h2 + six titles were invisible on #F0F1F4) and the scrub readout's
  second line clipping 47px past the svg edge at the summit.

### 14. Scrolltide single-loop engine + SELENE drawn path (Mercury 3)
- Source: Scrolltide AI Studio skill (free, MIT; installed 2026-12-02,
  Maxwell approved 12:34 WAT) — house style measured from 317 builds,
  8 vanilla-JS scroll patterns, scrollshot checkpoint QA.
- ONE rAF LOOP runs the page: GSAP's ticker drives Lenis (lerp 0.09 —
  the measured value, was 0.1) and every ScrollTrigger. The trace
  draw's catch-up lerp used to run on its own raw requestAnimationFrame
  loop — a second loop beside the ticker — and now rides the ticker
  (subscribed once, early-returns at rest). The thread under reduced
  motion is the one exception (a plain scroll listener, no loop — the
  loop does not exist there).
- BEATS AS PROGRESS WINDOWS: every scroll effect is arithmetic on
  ScrollTrigger progress (start/end as viewport percentages), never a
  CSS transition on a scroll-written property. The two that fought the
  loop are fixed: the star's transform transition is gone (GSAP's
  magnetic quickTo owns it; `:active` stays as the no-JS fallback) and
  the card hover-lift transition is suspended while `[data-entering]` is
  set (GSAP owns the transform during the entrance; the 220ms hover
  transition returns the moment the card lands). The route markers'
  300ms opacity transition STAYS — it animates a discrete step (the
  marker appears when the draw crosses its xfrac), not a continuous
  value; that is the engine's "discrete changes" case, not a fight.
- SELENE DRAWN PATH: the gap chart is the mountain and the TSLA 1.98%
  flag is the summit. The trace draws with a RIDER (cobalt ring, paper
  core) riding the draw head via `getPointAtLength` and a COUNTER
  ("Day N · X.XX%") reading the interpolated value there — mid-draw
  only (fades in over the first 5%, out over the last 5%; at full draw
  the summit belongs to the flag). The ghost route is already there
  (the two Stillwater echo contours + area wash). Step captions are
  DECLINED (they would be new copy — the markers/flag are the discrete
  steps, and the counter is a data readout, not copy). The rider hides
  while the pointer scrubs, via a CSS `[data-scrubbing]` override — it
  MUST be CSS, not JS: paint() only runs while the draw is catching up,
  so it cannot react to a scrub that starts mid-draw at rest.
- SCROLLSHOT CHECKPOINT QA: screenshots at 0/25/50/75/100% of the
  scroll, desktop + phone (+ reduced-motion variants), and the key
  check — did something change since the last checkpoint? Identical
  neighbours mean a stage is stuck. There is no pinned stage on this
  site, so the check is that the hero opacity, the trace offset and
  the thread fill each take ≥ 2 distinct values across the stops and
  every neighbour pair differs in ≥ 1 value. Run standalone with
  `verify/scrollshot.mjs` (adapted copy of the skill's script — this VM
  needs --no-sandbox + an explicit Chromium path; the upstream script
  is unchanged otherwise) and asserted in check3.mjs. What it caught:
  the light-band ink defect (below) and the readout clip.
- LIGHT BAND INK (found by the scrollshot review, fixed Mercury 3):
  `.ss-light` redefines `--color-ink` to dark, but inherited colors are
  computed ABOVE the band — bare headings inside it rendered in the
  dark-ground ivory (#ededf3) on #F0F1F4, invisible at 1.1:1 (the "The
  same stock," headline + six row/step titles). Rule: every heading
  inside `.ss-light` carries an explicit `text-ink` (which re-resolves
  in the light scope to #14171a). Guarded by check3 ("light band: no
  ivory text on the #F0F1F4 ground").
- DECLINED from Scrolltide's house style (its system, not Mercury's):
  999px pills and 28px cards system-wide, tinted-ink ground, the
  library builds (none used — the work is from the patterns alone, so
  no attribution line is owed in the delivery).

#### Mercury 3 timing table (frame numbers, 30fps = 33.3ms/frame)
| Effect | Start | End / duration | Notes |
|---|---|---|---|
| Hero lines entrance | delay 0.1s (3f) | 0.7s (21f), stagger 0.09s (3f); last line lands ~0.98s (29f) | — |
| Hero fades | delay 0.45s (14f) | 0.6s (18f), stagger 0.08s (2f) | — |
| Hero lines exit (scroll) | scrollY 0 | completes ~scrollY 1000px; scrub 0.4s (12f) catch-up | legible (op ≥ 0.7) to scrollY ~350px |
| Skyline scrub | scroll | 0.86 scale / 2.5° / −10% at full scrub | — |
| Count-up | on enter | 1.6s (48f), back.out(1.15) | pop: 0.9s (27f), scale 1.12 / y 16px, back.out(1.7) |
| Stagger cards | on enter | 0.6s (18f), stagger 0.06s (2f); last of 3 lands 0.72s (22f) | back.out(1.7), overshoot +2.6px |
| Stagger support (label) | +0.1s (3f) | 0.5s (15f), +8px; ends as the card settles (0.6s) | measured gap 0.61 at half-lit crossing |
| Text reveal (scrub) | top 85% | top 50%; settled hold ~370px of scroll | was 40% / ~270px |
| Trace draw (scrub) | top 85% | top 35%; ticker lerp 0.2/frame, snap < 0.0015 | rider visible mid-draw only |
| Scrub readout hold | pointer leaves | 2.5s visible (75f) + 0.3s fade (9f) = 2.8s (84f) | — |
| Tape | always | base 85px/s (CSS marquee, duration = copy width / 85); boost ×6 via playbackRate on scroll events | measured rest 85, boost 168–199 (fling-dependent, GSAP driver — re-measure after the 2026-12-02 CSS move) |
| Strands | always | drift 18s (540f), ±48px; shimmer 9s, ±8px, 1.3s stagger | — |
| Skyline cells | always | wave 2.4s (72f), scaleY breathe 1→0.94 (brightness 1→1.55 CUT 2026-12-02: filter repaint was the top idle longtask source, 7 longtasks/437ms → 3/171ms over 3s at 4x CPU) | delay 0.35s (11f) + 0.06s/col (2f) |
| Flag pulse | always | 1.8s (54f), scale 1.18 | — |
| Bell ring | on fire | 2s (60f), ±8° | — |
| Magnetic | pointer | quickTo 0.4s (12f); press 0.12s down (4f) / 0.3s up (9f) | defers to [data-entering] |
| Chart zoom (scrub) | top 92% | top 45%; scrub 0.5s (15f) catch-up | 0.88 scale / y 28 / −1° → 0 |

## Taste, stated as system rules (Mercury + the fold-ins)

- **One ground, one accent, used ≤ 3 times per view.** Cobalt #5266eb is
  the only chromatic punctuation, and it is functional (primary action,
  widest-gap figure, watched/firing state) — never decorative.
- **No decorative gradients.** Not on buttons, cards, or text. (scrolltide
  never-list: gradient text, glass cards, floating 3D blobs, purple-to-blue.)
- **Separation by value lift, not shadows or borders.** Cards are one step
  lighter than the ground; no drop shadows on cards.
- **Numbers are the content.** Prices and spreads are mono (SF Mono on
  Apple hardware, IBM Plex Mono as the fallback — Mercury 2), tabular,
  tight tracking (-0.10em at display size; the old -0.16em was tuned for
  IBM Plex Mono's wide side bearings and crowds SF Mono). Never serif,
  never decorative.
- **One obsessive idea per section** (ercankeskinx: "ten heroes, one
  system"). The hero's idea is the strands + skyline; the chart's idea is
  the mountain with the summit flag; the light band's idea is the flip.
  Ten ideas everywhere is noise.
- **Quiet converts better than loud** (Serenya, maybeflorent). Restraint is
  the luxury signal; if a section needs a second accent to be interesting,
  the section is wrong.

## How this file is used

- Before a rebuild: re-read this file and the Mercury section of
  `PRODUCT.md` / `STOCKSPLIT.md`. A direction that breaks a rule above is
  not a direction.
- After a rebuild: the screenshot review checks the rules (no brown, no
  gold cliché, no Bodoni, motion present, Mercury values intact) before
  anything is shown to Maxwell.
- `PRODUCT.md` and `STOCKSPLIT.md` point here; this file is the rules,
  those files are the build record.
