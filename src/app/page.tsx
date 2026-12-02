// Landing page — StockSplit's front door.
// Mercury (2026-12-02): onyx ground #171721, ivory ink, one cobalt
// signal #5266eb — applied as a system, not a re-dye. Cards are lifted
// paper-2 (#1e1e2a), 12px radius, 32px padding on desktop, separated
// by value lift and 72px of air, not by borders or double rules.
// Display is Inter variable at 480, body at 400, never bold, never
// thin. Cobalt budget per view: (1) the primary action, (2) the
// widest-gap figure, (3) the firing-alert field. Everything else is
// ivory, lift, or words — the cheapest issuer is stated, not coloured.
// Motion (motion.tsx): the H1 lines split, enter, then travel and
// vanish on scroll; the record panel parallaxes and folds 4°; the tape
// loops at honest speed; figures count up as they enter; the trace
// draws as you scroll to it, revealing Summit route markers and the
// flag at the widest gap. Every number on this page is computed from
// DEMO_DATA — nothing invented.
// ercankeskinx (2026-12-02): Strandly strands drift behind the hero
// (the price flow as texture); Summit Orbit's flag flies on the chart;
// Stillwater's contours stack under the trace; the thread runs down
// the page edge (layout.tsx). maybeflorent (2026-12-02): Numeris's
// bar-chart hero (the Skyline — the hero IS the chart), the dark→light
// flip (the light band: why you overpay + how the radar works, in
// Strandly light #F0F1F4), the 3-step roadmap, the mono footnote, the
// invite framing for alerts. One system (Mercury), one world (the
// radar) — one obsessive idea per section, not ten ideas everywhere.
"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Bell, ChartLine, Table2 } from "lucide-react";
import { GapChart } from "@/components/gap-chart";
import { Skyline } from "@/components/skyline";
import { Strands } from "@/components/strands";
import {
  DEMO_DATA,
  cheapest,
  dearest,
  fmtUsd,
  spreadPct,
} from "@/lib/stocksplit";

const ENDPOINTS = [
  { path: "/rwas/markets", what: "the aggregated tokenized market" },
  { path: "/rwas/{id}", what: "one asset, every issuer" },
  { path: "/rwas/{id}/tickers", what: "per-venue prices" },
  { path: "/rwas/{id}/market_chart", what: "the 14-day trace" },
  { path: "/rwas/issuers/list", what: "who issues what" },
];

const MOMENTS = ["Radar", "Issuers", "Trace", "Alerts"] as const;
type Moment = (typeof MOMENTS)[number];

export default function Home() {
  const [moment, setMoment] = useState<Moment>("Radar");
  const [alertThreshold, setAlertThreshold] = useState(2);

  const rows = DEMO_DATA.assets.map((a) => ({
    asset: a,
    spread: spreadPct(a.quotes),
    lo: cheapest(a.quotes),
    hi: dearest(a.quotes),
  }));
  const ranked = [...rows].sort((a, b) => b.spread - a.spread);
  const biggest = ranked[0];
  const aapl = rows.find((r) => r.asset.symbol === "AAPL") ?? rows[0];
  const tsla = rows.find((r) => r.asset.symbol === "TSLA") ?? biggest;
  const savePerUnit = aapl.hi.price - aapl.lo.price;
  const alertFiring = tsla.spread >= alertThreshold;

  return (
    <div className="dark ss-dark min-h-screen bg-paper font-sans text-ink">
      {/* Masthead — wordmark, one signal action. Mercury separates by
          value lift and rhythm, not by rules: no double rule beneath. */}
      <header className="sticky top-0 z-20 bg-paper">
        <div className="container flex items-center justify-between gap-3 py-4">
          <Link
            href="/"
            translate="no"
            className="flex min-h-11 items-center font-display text-lg font-medium tracking-[0.01em] text-ink"
          >
            STOCK<span className="text-accent">/</span>SPLIT
          </Link>
          <nav className="flex items-center gap-2 sm:gap-5">
            <Link
              href="#runs-on"
              className="hidden min-h-11 items-center text-sm font-medium text-muted hover:text-ink sm:flex"
            >
              What it runs on
            </Link>
            <Link
              href="/stocksplit"
              data-magnetic
              className="inline-flex min-h-11 items-center gap-1.5 rounded-pill bg-accent px-4 text-sm font-medium text-accent-ink hover:brightness-110"
            >
              Open the radar <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      <main id="main" className="flex w-full flex-1 flex-col">
        {/* Hero — Settled, scroll-driven. The headline is two lines in
            the Strandly rhythm ("One stock. / Every issuer."), each in
            a mask: they rise on load, then travel up and vanish as the
            hero scrolls away (motion.tsx). Behind them the strands drift
            (the price flow as texture); below the CTAs the Skyline bars
            grow — the hero IS the chart. The record panel below it is
            the proof — a lifted card, no signal edge — and it
            parallaxes and folds gently against the headline. */}
        <section data-hero className="relative">
          {/* Mercury 3 parallax layers: the strands ride their own
              layer (speed -14, wrapper oversized 8% so the drift
              never exposes an edge) and the grain rides the other
              way (speed +10) — hero, strands and grain move at
              different rates as you scroll. */}
          <div data-parallax data-parallax-speed="-14" className="absolute -inset-y-[8%] inset-x-0 overflow-hidden" aria-hidden="true">
            <Strands />
          </div>
          <div className="ss-grain" data-parallax data-parallax-speed="10" aria-hidden="true" />
          <div className="container ss-enter relative flex flex-col gap-10 pb-16 pt-14 sm:pt-20">
            <div className="flex flex-col gap-6">
              <h1 className="max-w-[20ch]">
                <span className="hero-line-mask">
                  <span className="hero-line" data-hero-line>One stock.</span>
                </span>
                <span className="hero-line-mask">
                  <span className="hero-line text-accent" data-hero-line>Every issuer.</span>
                </span>
              </h1>
              <p className="lead max-w-[52ch] text-ink-2" data-hero-fade>
                Tokenized stocks, ETFs and gold on Solana, compared issuer
                by issuer.
              </p>
              <div className="flex flex-wrap items-center gap-6" data-hero-fade>
                <Link
                  href="/stocksplit"
                  data-magnetic
                  className="inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-6 text-base font-medium text-accent-ink hover:brightness-110"
                >
                  Open the radar <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link href="#see-it-work" data-magnetic data-magnetic-strength="4" className="inline-flex min-h-12 items-center text-base font-medium text-ink underline decoration-rule-2 underline-offset-4 hover:text-accent">
                  See it work
                </Link>
              </div>
            </div>

            {/* The Skyline (Numeris, maybeflorent): the hero IS the
                chart — one rounded bar per asset, height ∝ spread,
                tallest bar the widest gap. The data is the decoration. */}
            <div data-hero-fade>
              <Skyline bars={ranked.map((r) => ({ symbol: r.asset.symbol, spread: r.spread }))} />
            </div>

            {/* The record — the widest gap, set large. A lifted card:
                paper-2 on paper, 12px radius, 32px padding on desktop.
                The gap figure counts up as it enters, and it is the
                cobalt in this view (accent use 2 of 3). */}
            {/* Mercury 3 + Linear (doubleburger, 2026-12-02): the
                record panel carries a 1px hairline (border-rule) —
                Linear's hairline on Mercury's graphite card. One
                card only; the system's cards stay borderless lift. */}
            <div className="ss-spot overflow-hidden rounded-card border border-rule bg-paper-2" data-hero-panel data-spot>
              <div className="p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="micro micro--signal">Widest gap right now</p>
                  <span className="rounded-[4px] bg-paper-3 px-2 py-1 text-xs font-medium text-muted">
                    Demo data, sample prices, not live
                  </span>
                </div>
                <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_15rem] lg:items-end">
                  <div>
                    <p className="font-outlier text-sm text-muted">
                      <span className="line-through decoration-bad">{fmtUsd(biggest.hi.price)}</span>
                      {" at "}
                      {biggest.hi.issuer}
                    </p>
                    <p className="mt-1 font-outlier text-5xl font-medium leading-none tracking-mono-tight text-ink sm:text-6xl">
                      <span data-count={biggest.spread.toFixed(2)} data-count-decimals="2">{biggest.spread.toFixed(2)}</span>
                      <span className="ml-[0.06em] text-accent">%</span>
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-ink-2">
                      {`${biggest.asset.symbol} · ${biggest.asset.name}, cheapest ${biggest.lo.issuer} at `}
                      <span className="font-outlier font-medium text-ink">{fmtUsd(biggest.lo.price)}</span>
                      {` · ${biggest.asset.quotes.length} issuers`}
                    </p>
                    {/* Brineguard gauge (ercankeskinx): where the widest
                        gap sits on a 0–3% scale. The fill grows on load;
                        the number above it is the signal, the gauge is
                        the measurement. */}
                    <div className="mt-5">
                      <p className="micro micro--muted">Gap on a 0–3% scale</p>
                      <div className="mt-2 h-1 overflow-hidden rounded-full bg-rule-2" role="img" aria-label={`Widest gap ${biggest.spread.toFixed(2)} percent on a 0 to 3 percent scale`}>
                        <div
                          className="ss-gauge h-1 rounded-full bg-ink"
                          style={{ "--w": `${Math.min(100, (biggest.spread / 3) * 100).toFixed(0)}%` } as React.CSSProperties}
                        />
                      </div>
                      <div className="mt-1 flex justify-between font-outlier text-[10px] text-muted">
                        <span>0%</span>
                        <span>3%</span>
                      </div>
                    </div>
                  </div>
                  <div className="border-t border-rule pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                    <p className="micro micro--muted">Next widest</p>
                    <ul className="mt-3 flex flex-col gap-2">
                      {ranked.slice(1, 3).map((r) => (
                        <li key={r.asset.symbol} className="flex items-baseline justify-between gap-3 font-outlier text-sm">
                          <span className="font-medium text-ink">{r.asset.symbol}</span>
                          <span className="font-medium text-ink">{r.spread.toFixed(2)}%</span>
                          <span className="text-muted">via {r.lo.issuer}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
              <div className="bg-paper-3 p-6 sm:p-8">
                <p className="micro micro--muted">
                  {`${biggest.asset.symbol} spread, 14 days`}
                </p>
                <div className="mt-4">
                  <GapChart points={biggest.asset.gapHistory} label="Spread" drawOnScroll />
                </div>
              </div>
              {/* Mercury 3: the record panel is a spotlight surface —
                  the cobalt halo follows the pointer across the widest
                  gap. Last child, so it paints above the bands. */}
              <span data-spot-glow aria-hidden="true" />
            </div>
          </div>
        </section>

        {/* The tape — every asset as a reading. A marquee, not a scroll
            strip: the list is duplicated once for a seamless loop, one
            full loop in 40s, linear (scrolltide prompt 04). Pauses on
            hover and when the tab is hidden. Spreads are ivory here —
            the tape is information, not the signal. */}
        <section className="ss-tape overflow-hidden bg-paper-2" aria-label="Spreads by asset">
          <div className="container flex items-center gap-8 py-4">
            <div className="min-w-0 flex-1 overflow-hidden">
              <div className="ss-tape-track font-outlier text-sm">
                {[0, 1].map((copy) => (
                  <span key={copy} className="flex shrink-0 items-baseline" aria-hidden={copy === 1}>
                    {ranked.map((r) => (
                      <span key={`${copy}-${r.asset.symbol}`} className="flex shrink-0 items-baseline gap-2 pr-8">
                        <span className="font-medium text-ink">{r.asset.symbol}</span>
                        <span className="font-medium text-ink">
                          {r.spread.toFixed(2)}%
                        </span>
                        <span className="text-muted">via {r.lo.issuer}</span>
                      </span>
                    ))}
                  </span>
                ))}
              </div>
            </div>
            <span className="flex shrink-0 items-center gap-3">
              {/* Explicit pause control for the >5s autoplay loop
                  (web-design-guidelines): hover-pause alone is not a
                  control. Delegated in motion.tsx ([data-tape-pause]);
                  the JS driver honours .ss-tape-paused the same way
                  the CSS marquee does. */}
              <button
                type="button"
                data-tape-pause
                aria-pressed="false"
                className="min-h-11 rounded-pill border border-rule-2 px-3 font-outlier text-xs text-muted hover:text-ink"
              >
                Pause ticker
              </button>
            </span>
          </div>
        </section>

        {/* The light band (Numeris dark→light flip, maybeflorent): the
            argument flips to Strandly light #F0F1F4 while the hero and
            the radar stay Mercury onyx. One band, two sections — the
            problem, then the plan. Same tokens, same cobalt, same
            weights; only the ground/ink/rule values change (.ss-light).
            The flip is the scroll beat: you feel the page change gear. */}
        <div className="ss-light bg-paper">
          {/* Why you overpay — the problem, magazine-style (Ateliers).
              One big two-tone line at display size (Campione: if a
              section feels timid, the fix is bigger type, not more
              decoration), a narrow editorial column, then the checklist:
              three ways the same share costs you more — each row ending
              in the saving, not the problem (Numeris). */}
          <section id="why-you-overpay">
            <div className="container ss-section flex flex-col gap-8" data-travel="left">
              <div className="flex flex-col gap-4" data-reveal>
                <p className="running-head micro micro--muted">
                  <span>Why you overpay</span>
                </p>
                <h2 className="max-w-[16ch] text-display text-ink" data-text-reveal>
                  The same stock, <span className="text-muted">two prices.</span>
                </h2>
                <p className="lead relative max-w-[52ch] text-ink-2">
                  The same share, at a different price from every issuer.
                  The gap is{" "}
                  <span data-highlight>money you pay for nothing</span>.
                </p>
              </div>
              <ul className="divide-y divide-rule" data-reveal>
                <li className="flex flex-col gap-1 py-5 first:pt-0">
                  <p className="font-display text-lg font-medium text-ink">Same stock, different issuer price</p>
                  <p className="mt-1 font-outlier text-sm font-medium text-accent">
                    {`You overpay ${fmtUsd(tsla.hi.price - tsla.lo.price)} per unit.`}
                  </p>
                </li>
                <li className="flex flex-col gap-1 py-5">
                  <p className="font-display text-lg font-medium text-ink">Hidden fees</p>
                  <p className="mt-1 font-outlier text-sm font-medium text-accent">
                    Compare the price you would actually pay, issuer by issuer.
                  </p>
                </li>
                <li className="flex flex-col gap-1 py-5 last:pb-0">
                  <p className="font-display text-lg font-medium text-ink">Stale quotes</p>
                  <p className="mt-1 font-outlier text-sm font-medium text-accent">
                    Checked just now, every time you open the radar.
                  </p>
                </li>
              </ul>
            </div>
          </section>

          {/* How the radar works — the plan, as a 3-step roadmap
              (Numeris Foundation / Growth / Scale): Scan → Compare →
              Alert. Regolith's numbered descent path: the steps are
              nodes on a dotted line, lighting up tile by tile as you
              scroll (Solstice). */}
          <section id="how-it-works">
            <div className="container ss-section flex flex-col gap-8" data-travel="right">
              <div className="flex flex-col gap-4" data-reveal>
                <p className="running-head micro micro--muted">
                  <span>How the radar works</span>
                </p>
                <h2 className="text-ink">How the radar works</h2>
              </div>
              <ol className="relative flex flex-col gap-8 pl-12" data-stagger-group>
                <span aria-hidden="true" className="absolute bottom-2 left-[15px] top-2 border-l-2 border-dotted border-rule-2" />
                {[
                  { n: "01", title: "Scan", line: "The radar reads every issuer's price for the same asset, at the same moment." },
                  { n: "02", title: "Compare", line: "Cheapest against most expensive. The difference is the gap, in percent." },
                  { n: "03", title: "Alert", line: "Watch an asset. When its gap crosses your threshold, the radar tells you." },
                ].map((s) => (
                  <li key={s.n} data-stagger-item className="relative">
                    <span className="absolute -left-12 top-0 flex size-8 items-center justify-center rounded-[4px] border border-rule bg-paper-2 font-outlier text-xs font-medium text-ink">
                      {s.n}
                    </span>
                    <p className="font-display text-lg font-medium text-ink">{s.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-ink-2" data-stagger-support>{s.line}</p>
                  </li>
                ))}
              </ol>
              <p data-reveal>
                <Link href="/stocksplit" className="inline-flex min-h-11 items-center gap-1.5 text-base font-medium text-ink underline decoration-rule-2 underline-offset-4 hover:text-accent">
                  Open the radar <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </p>
            </div>
          </section>
        </div>

        {/* What it runs on — the ledger's sources. */}
        <section id="runs-on">
          <div className="container ss-section flex flex-col gap-8">
            <div className="flex flex-col gap-4" data-reveal>
              <p className="running-head micro micro--muted">
                <span>What it runs on</span>
              </p>
              <h2>What it runs on</h2>
              <p className="lead max-w-[52ch] text-ink-2">
                One API, five RWA endpoints.
              </p>
            </div>
            <div className="grid gap-px overflow-hidden rounded-card bg-rule sm:grid-cols-2" data-travel="left">
              <div className="bg-paper-2 p-6 sm:p-8">
                <p className="micro micro--muted">Runs on</p>
                <ul className="mt-4 flex flex-col gap-3">
                  {ENDPOINTS.map((e) => (
                    <li key={e.path} className="flex flex-col gap-1 border-b border-rule pb-3 last:border-b-0 last:pb-0">
                      <span className="font-outlier text-sm font-medium text-ink">{e.path}</span>
                      <span className="text-sm text-muted">{e.what}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-paper-2 p-6 sm:p-8">
                <p className="micro micro--muted">What it needs</p>
                <ul className="mt-4 flex flex-col gap-3 text-sm leading-relaxed text-ink-2">
                  <li className="border-b border-rule pb-3">
                    A CoinGecko API key, kept on the server and never
                    committed. The free Demo key covers the core endpoints.
                  </li>
                  <li className="border-b border-rule pb-3">
                    The Analyst plan (free for registered Long Tail builders,
                    claim by 12 Dec) unlocks tickers and the 14-day chart.
                  </li>
                  <li>
                    Until a key is added, the site runs on clearly labelled
                    demo data: six assets, invented sample prices.
                  </li>
                </ul>
              </div>
            </div>
            {/* Pretty (maybeflorent): feature sections as live product
                UI, not icon cards — the endpoint's actual response shape,
                with the real demo values for TSLA. Show, then tell. */}
            <div className="overflow-hidden rounded-card bg-paper-2" data-travel="right">
              <p className="micro micro--muted border-b border-rule px-4 py-3 sm:px-6">GET /rwas/markets?asset=TSLA — what comes back</p>
              <pre className="overflow-x-auto px-4 py-4 font-outlier text-[13px] leading-relaxed text-ink-2 sm:px-6">
{`{
  "symbol": "TSLA",
  "cheapest": { "issuer": "${tsla.lo.issuer}", "price": ${tsla.lo.price} },
  "dearest": { "issuer": "${tsla.hi.issuer}", "price": ${tsla.hi.price} },
  "spread": "${tsla.spread.toFixed(2)}%"
}`}
                {/* Mercury 3: a blinking block caret — the response is
                    live, the terminal is waiting. No text. */}
                <span className="ss-caret" aria-hidden="true" />
              </pre>
            </div>
          </div>
        </section>

        {/* See it work — four live moments, switched, not stacked. */}
        <section id="see-it-work">
          <div className="container ss-section flex flex-col gap-8">
            <div className="flex flex-col gap-4" data-reveal>
              <p className="running-head micro micro--muted">
                <span>See it work</span>
              </p>
              <h2>See it work</h2>
              <p className="lead max-w-[52ch] text-ink-2">
                Switch between the table, the issuer diff, the trace and
                the alert.
              </p>
            </div>
            <div className="flex overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="Product moments" data-stagger-group>
              {MOMENTS.map((m, i) => (
                <button
                  key={m}
                  role="tab"
                  aria-selected={moment === m}
                  onClick={() => setMoment(m)}
                  data-stagger-item
                  data-magnetic
                  data-magnetic-strength="3"
                  className={`inline-flex h-11 shrink-0 items-center border-y border-l px-5 text-sm font-medium last:border-r ${
                    moment === m
                      ? "border-rule-2 bg-paper-2 text-ink shadow-[inset_0_-2px_0_var(--color-accent)]"
                      : "border-rule-2 bg-transparent text-muted hover:text-ink"
                  }`}
                >
                  {/* Regolith numbers (ercankeskinx): the moments are a
                      numbered descent path — 01 find it, 02 compare it,
                      03 trace it, 04 watch it. Tiles build one by one
                      (Solstice). */}
                  <span className="mr-2 font-outlier text-xs font-medium text-muted">{`0${i + 1}`}</span>
                  {m}
                </button>
              ))}
            </div>

            {moment === "Radar" && (
              <div className="ss-lift ss-spot overflow-hidden rounded-card bg-paper-2" data-reveal data-spot>
                <div className="flex items-center justify-between gap-3 border-b border-rule bg-paper-2 px-4 py-3 sm:px-6">
                  <p className="flex items-center gap-2 text-sm font-medium text-ink">
                    <Table2 className="size-4 text-muted" aria-hidden="true" /> Tokenized assets by issuer
                  </p>
                  <p className="hidden font-outlier text-xs text-muted sm:block">6 assets</p>
                </div>
                <ul className="divide-y divide-rule bg-paper-2">
                  {ranked.map((r, i) => (
                    <li key={r.asset.symbol}>
                      <Link href="/stocksplit" className="flex min-h-11 items-center justify-between gap-3 px-4 py-3 hover:bg-paper-3 sm:px-6">
                        <span className="flex min-w-0 items-baseline gap-2">
                          <span className="font-outlier text-sm font-medium text-ink">{r.asset.symbol}</span>
                          <span className="truncate text-sm text-muted">{r.asset.name}</span>
                        </span>
                        <span className="flex shrink-0 items-baseline gap-3">
                          <span className="hidden font-outlier text-sm text-muted sm:inline">{fmtUsd(r.lo.price)} via {r.lo.issuer}</span>
                          <span className={`font-outlier text-sm font-medium ${i === 0 ? "text-accent" : "text-ink"}`}>
                            {r.spread.toFixed(2)}%
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <span data-spot-glow aria-hidden="true" />
              </div>
            )}

            {moment === "Issuers" && (
              <div className="ss-lift ss-spot overflow-hidden rounded-card bg-paper-2" data-reveal data-spot>
                <div className="flex items-center justify-between gap-3 border-b border-rule bg-paper-2 px-4 py-3 sm:px-6">
                  <p className="text-sm font-medium text-ink">{`AAPL: every issuer's version, side by side`}</p>
                  <p className="hidden font-outlier text-xs text-muted sm:block">3 issuers</p>
                </div>
                <ul className="flex flex-col gap-px bg-rule">
                  {[...aapl.asset.quotes]
                    .sort((x, y) => x.price - y.price)
                    .map((q) => {
                      const over = ((q.price - aapl.lo.price) / aapl.lo.price) * 100;
                      const isLo = q.price === aapl.lo.price;
                      const isHi = q.price === aapl.hi.price;
                      return (
                        <li
                          key={q.issuer}
                          className={`flex items-center justify-between gap-3 px-4 py-3 sm:px-6 ${
                            isLo ? "bg-paper-3" : isHi ? "bg-paper-2" : "bg-paper-2"
                          }`}
                        >
                          <span className="flex min-w-0 flex-col">
                            <span className="text-sm font-medium text-ink">{q.issuer}</span>
                            <span className="text-xs text-muted">{`${q.token} · ${q.network}`}</span>
                          </span>
                          <span className="shrink-0 text-right">
                            <span className="block font-outlier text-sm font-medium text-ink">{fmtUsd(q.price)}</span>
                            <span className={`block text-xs ${isLo ? "text-ink" : "text-muted"}`}>
                              {isLo ? "cheapest" : `+${over.toFixed(2)}% vs cheapest`}
                            </span>
                          </span>
                        </li>
                      );
                    })}
                </ul>
                <p className="border-t border-rule bg-paper-2 px-4 py-3 text-sm leading-relaxed text-ink-2 sm:px-6">
                  {`Best buy: ${aapl.lo.issuer} at ${fmtUsd(aapl.lo.price)}. You would save `}
                  <span className="font-outlier font-medium text-ink">{fmtUsd(savePerUnit)}</span>
                  {` per unit vs ${aapl.hi.issuer}.`}
                </p>
                <span data-spot-glow aria-hidden="true" />
              </div>
            )}

            {moment === "Trace" && (
              <div className="ss-lift ss-spot rounded-card bg-paper-2 p-6 sm:p-8" data-reveal data-spot>
                <p className="flex items-center gap-2 text-sm font-medium text-ink">
                  <ChartLine className="size-4 text-muted" aria-hidden="true" /> {`${tsla.asset.symbol} spread, 14 days`}
                </p>
                <div className="mt-4">
                  <GapChart points={tsla.asset.gapHistory} label="Spread" thresholdPct={2} />
                </div>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  The dashed line is the 2% alert threshold.
                </p>
                <span data-spot-glow aria-hidden="true" />
              </div>
            )}

            {moment === "Alerts" && (
              <div className="ss-lift ss-spot rounded-card bg-paper-2 p-6 sm:p-8" data-reveal data-spot>
                <p className="flex items-center gap-2 text-sm font-medium text-ink">
                  <Bell className="ss-bell-ring size-4 text-muted" aria-hidden="true" /> Watch {tsla.asset.symbol}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-ink-2">
                  {`Alert me when the spread hits `}
                  <span className="font-outlier font-medium text-ink">{alertThreshold}%</span>
                  {`. Right now it is `}
                  <span className="font-outlier font-medium text-accent">{tsla.spread.toFixed(2)}%</span>
                  {alertFiring
                    ? ". Past the line, so this alert would be firing."
                    : ". Just under the line."}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Try an alert threshold">
                  {[1, 1.5, 2, 5].map((t) => (
                    <button
                      key={t}
                      onClick={() => setAlertThreshold(t)}
                      aria-pressed={alertThreshold === t}
                      className={`inline-flex h-11 min-w-11 items-center justify-center border px-4 font-outlier text-sm font-medium ${
                        alertThreshold === t
                          ? "border-rule-2 bg-paper-3 text-ink"
                          : "border-rule-2 bg-transparent text-muted hover:text-ink"
                      }`}
                    >
                      {`${t}%`}
                    </button>
                  ))}
                </div>
                {alertFiring && (
                  <p className="mt-4 rounded-card bg-accent px-4 py-3 text-sm font-medium text-accent-ink">
                    {`${tsla.asset.symbol} misprice alert firing: spread ${tsla.spread.toFixed(2)}% is at or above your ${alertThreshold}% threshold.`}
                  </p>
                )}
                <span data-spot-glow aria-hidden="true" />
              </div>
            )}
          </div>
        </section>

        {/* Before and after — the record. */}
        <section>
          <div className="container ss-section flex flex-col gap-8">
            <div className="flex flex-col gap-4" data-reveal>
              <p className="running-head micro micro--muted">
                <span>Before and after</span>
              </p>
              <h2>Before and after</h2>
              <p className="lead max-w-[52ch] text-ink-2">
                The same share, bought two ways.
              </p>
            </div>
            <div className="rounded-card bg-paper-2 p-6 sm:p-8" data-travel="left">
              <p className="micro micro--muted">AAPL, one unit</p>
              <p className="mt-5 font-outlier text-sm text-muted">
                <span className="line-through decoration-bad">{fmtUsd(aapl.hi.price)}</span>
                {" at "}
                {aapl.hi.issuer}
                {", the most expensive issuer"}
              </p>
              <p className="mt-1 font-outlier text-5xl font-medium leading-none tracking-mono-tight text-ink sm:text-6xl">
                <span data-count={aapl.lo.price.toFixed(2)} data-count-decimals="2" data-count-prefix="$">{fmtUsd(aapl.lo.price)}</span>
              </p>
              <p className="mt-3 text-sm leading-relaxed text-ink-2">
                {`at ${aapl.lo.issuer}. You save `}
                <span className="font-outlier font-medium text-ink">{fmtUsd(savePerUnit)}</span>
                {" per unit on the same share."}
              </p>
              <p className="mt-5 border-t border-rule pt-4 font-outlier text-xs leading-relaxed text-muted">
                {`Record: ${aapl.asset.symbol} · ${aapl.lo.issuer} vs ${aapl.hi.issuer} · Demo data, sample prices, not live · Data by CoinGecko API`}
              </p>
            </div>
          </div>
        </section>

        {/* Close — the action beside one last screen. */}
        <section>
          <div className="container ss-section flex flex-col gap-8">
            <div className="grid gap-px overflow-hidden rounded-card bg-rule lg:grid-cols-2" data-travel="right">
              <div className="flex flex-col justify-between gap-8 bg-paper-2 p-6 sm:p-8">
                <div className="flex flex-col gap-4">
                  <p className="running-head micro micro--muted">
                    <span>The gap board</span>
                  </p>
                  <h2>The gap board</h2>
                  <p className="text-base leading-relaxed text-ink-2">
                    Ranked by spread, widest first.
                  </p>
                </div>
                <div>
                  <Link
                    href="/stocksplit"
                    data-magnetic
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-pill bg-accent px-6 text-base font-medium text-accent-ink hover:brightness-110 sm:w-auto"
                  >
                    Open the radar <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
              <ol className="flex flex-col bg-paper-2">
                {ranked.map((r, i) => (
                  <li key={r.asset.symbol}>
                    <Link href="/stocksplit" className="flex min-h-11 items-center justify-between gap-3 border-b border-rule px-4 py-3 last:border-b-0 hover:bg-paper-3 sm:px-6">
                      <span className="flex min-w-0 items-baseline gap-3">
                        <span className="w-5 shrink-0 font-outlier text-sm text-muted">{i + 1}</span>
                        <span className="font-outlier text-sm font-medium text-ink">{r.asset.symbol}</span>
                        <span className="truncate text-sm text-muted">{r.asset.name}</span>
                      </span>
                      <span className={`shrink-0 font-outlier text-sm font-medium ${i === 0 ? "text-accent" : "text-ink"}`}>
                        {r.spread.toFixed(2)}%
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Footer — letter close on a lifted band. */}
        <footer className="bg-paper-2">
          <div className="container flex flex-col gap-4 py-10">
            <p className="font-display text-xl font-medium tracking-[0.01em] text-ink" translate="no">
              STOCK<span className="text-accent">/</span>SPLIT
            </p>
            <p className="max-w-[65ch] text-sm leading-relaxed text-muted">
              Built for the CoinGecko Long Tail hackathon. Data by
              CoinGecko API. Not investment advice.
            </p>
            <p className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
              <Link href="/stocksplit" className="inline-flex min-h-11 items-center font-medium text-ink underline decoration-rule-2 underline-offset-4 hover:text-accent">
                Open the radar
              </Link>
              <a href="https://github.com/Maximusdigitals/stocksplit" className="inline-flex min-h-11 items-center font-medium text-ink underline decoration-rule-2 underline-offset-4 hover:text-accent">
                GitHub
              </a>
              <a href="https://superteam.fun/earn/hackathon/long-tail" className="inline-flex min-h-11 items-center font-medium text-ink underline decoration-rule-2 underline-offset-4 hover:text-accent">
                Long Tail hackathon
              </a>
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
}
