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
