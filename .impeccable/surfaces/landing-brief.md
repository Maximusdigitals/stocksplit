# Surface brief — StockSplit landing (`src/app/page.tsx`)

Mode: Persuade. The visitor must understand the misprice and open the radar.
Audience: CoinGecko Long Tail judges and Maxwell (phone-first, 390px).

## Direction contract

THESIS: The page is a private ledger, not a pitch and not a lab bench. The first viewport shows the misprice itself — one asset, two issuer prices, the gap set large in mono — and the visitor's job is to open the radar and act on it. It refuses the dark-terminal-with-neon-accent template, the SaaS card grid, the hero-metric strip and the numbered how-it-works steps. Direction pinned by Maxwell (2026-12-02): luxury / exclusive — private banking, luxury editorial, a members-only trading room. No concept-seed roll per impeccable's pinned-direction exception; the pin is recorded here.

OWN-WORLD: Hallmark Vellum, colourway "oxblood, reversed" — deep oxblood near-black ground (paper oklch(19% 0.045 25)), ivory ink (94%), champagne gold (oklch(82% 0.11 85)) as the one signal. Bodoni Moda 400/500/600 + italics for display (Didone, deliberately serif at display size only), Inter 400/500/600 for reading, IBM Plex Mono 400/500/600 for every measured value (tabular, slashed zero, tightened tracking at display size so "1.98%" reads as one number). Radius 2px everywhere, double rules under the masthead and over table heads, gold top edge on the record panel, one spacing scale (sections 72px mobile / 112px desktop, cards 20/24px, 4/8px inside a reading). No shadows, no gradients on surfaces, no glass, no texture. Gold means the signal (the widest gap, the alert, the one primary action, the cheapest issuer); everything else is ivory or warm muted ink. The gap chart is an ivory trace with a gold endpoint that draws once on load; the record panel shows the struck price the spread replaced.

STORY: The visitor understands in seconds that the same stock costs different amounts from different issuers, believes it because the record shows real demo numbers with their source, time and unit, and opens the radar. Nothing is invented: every number comes from DEMO_DATA or the live API.

FIRST VIEWPORT: Masthead nav (Bodoni wordmark left, one gold action right, double rule beneath). Headline "Same stock. Different issuer. Different price." in Bodoni, the last line italic gold. Below it, the record panel: the widest gap (TSLA) as a Reading — spread in mono at display size with tight tracking, the struck dearest price above it, cheapest issuer and time beneath — with the next two widest gaps on the right at desktop widths, and the 14-day trace drawing once below. On 390px: headline, sentence, action, then the record panel starts above the fold.

FORM: Narrative Workflow (Hallmark), Settled hero, masthead nav, letter-close footer. Sections after the hero: what it runs on and what it needs (CoinGecko RWA endpoints, free Demo key); features as a Switcher of four live product moments (radar table excerpt, issuer diff, gap trace, alert panel); a before-and-after Reading (dearest price struck, cheapest price set large, saving per unit); close with "Open the radar" beside one last screen. Figures and Steps are left out by the draw. seed: seed:83b148d2bc451e47 (degraded roll; no challengers; superseded by the user-pinned luxury direction).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.

## Picks (Hallmark)

- **Shape** · Narrative Workflow · genre modern-minimal · job: try, the action in the hero and at the close
- **Theme** · Vellum, colourway "oxblood, reversed" (deep oxblood ground, ivory ink, champagne gold as the one signal; Bodoni Moda display, Inter reading, IBM Plex Mono measured) · supersedes Console (graphite + amber + Host Grotesk/Atkinson), which Maxwell rejected as "mid" on 2026-12-02
- **Chrome** · nav: masthead, Bodoni wordmark + one gold action, double rule beneath · footer: letter close, wordmark over the links
- **Hero** · Settled: headline left, the record panel (the material it handles) beside/below it
- **Signature** · the ledger: the gap trace draws once on load, gold dot at the end; the TSLA Reading set large in tight-tracked mono; the next two widest gaps listed beside it on desktop
- **Sections** · Hero (the record) · What it needs (endpoints, Demo key) · Switcher (four live moments) · Before and after (the Reading) · Close (action beside one last screen) · Footer
- **Material** · real: DEMO_DATA (6 assets, spreads, issuer quotes), CoinGecko RWA endpoints, Long Tail dates · pictures: the product itself, built live in the hero and the Switcher · absent: photographs, logos, quotes, metrics nobody gave
- **Sweep** · run after build (sloplint --render, impeccable detect, 390px + 1280px renders)
