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
// flag at the widest gap.
// Data (2026-12-02): the build-time snapshot public/rwas.json
// (scripts/fetch-rwas.mjs) — the same source as the radar. Live
// CoinGecko prices on the free Demo key when the snapshot is there;
// clearly-labelled DEMO_DATA only when the fetch fails or the JSON is
// malformed. Every number on this page is derived from the loaded
// snapshot — nothing hardcoded, nothing invented. The page shell
// renders a dark skeleton until the fetch resolves, so no demo figure
// ever flashes on live data. On live data spreads read 0% (one
// Aggregated quote per asset — per-issuer prices need the Analyst
// plan), so the record panel leads with the biggest 24h mover, the
// tape shows live price + 24h change, and the skyline bars are the
// |24h change| (spreads are all 0 there); on demo, spread everywhere.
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

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bell, ChartLine, RefreshCw, Table2 } from "lucide-react";
import { GapChart } from "@/components/gap-chart";
import { Skyline } from "@/components/skyline";
import { Strands } from "@/components/strands";
import {
  DEMO_DATA,
  cheapest,
  dearest,
  fmtCompactUsd,
  fmtUsd,
  spreadPct,
  totalVolume24h,
  type IssuerQuote,
  type RwaAsset,
  type StockSplitData,
} from "@/lib/stocksplit";

// Base path under GitHub Pages (/stocksplit); empty on a root deploy.
// NEXT_PUBLIC_BASE_PATH is set to /stocksplit by the Pages deploy workflow.
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const ENDPOINTS = [
  { path: "/rwas/markets", what: "the aggregated tokenized market" },
  { path: "/rwas/{id}", what: "one asset, every issuer" },
  { path: "/rwas/{id}/tickers", what: "per-venue prices" },
  { path: "/rwas/{id}/market_chart", what: "the 14-day trace" },
  { path: "/rwas/issuers/list", what: "who issues what" },
];

const MOMENTS = ["Radar", "Issuers", "Trace", "Alerts"] as const;
type Moment = (typeof MOMENTS)[number];

// One row of the loaded data: the spread math plus the live price
// (first quote — the Aggregated quote on live data) and 24h volume.
// lo/hi are null only when an asset carries no quotes at all.
type Row = {
  asset: RwaAsset;
  spread: number;
  lo: IssuerQuote | null;
  hi: IssuerQuote | null;
  price: number | null;
  volume: number;
};

async function fetchData(url: string): Promise<StockSplitData | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = (await res.json()) as StockSplitData;
    if (!json || !Array.isArray(json.assets)) return null;
    return json;
  } catch {
    return null;
  }
}

function fmtChange(c?: number): string {
  return c === undefined ? "—" : `${c >= 0 ? "+" : ""}${c.toFixed(2)}%`;
}

// Masthead — wordmark, one signal action. Mercury separates by
// value lift and rhythm, not by rules: no double rule beneath.
// Shared by the loading shell and the loaded page so the shell
// already looks like the page.
function Masthead() {
  return (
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
            href="/issuers"
            className="hidden min-h-11 items-center text-sm font-medium text-muted hover:text-ink sm:flex"
          >
            Issuers
          </Link>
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
  );
}

export default function Home() {
  const [moment, setMoment] = useState<Moment>("Radar");
  const [alertThreshold, setAlertThreshold] = useState(2);
  const [data, setData] = useState<StockSplitData | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Same source order as the radar (stocksplit-app.tsx load()):
  // the build-time snapshot, then the dev server route, then the
  // demo data shipped in the bundle.
  async function load() {
    setRefreshing(true);
    try {
      const json =
        (await fetchData(`${BASE}/rwas.json`)) ??
        (await fetchData(`${BASE}/api/rwas`)) ?? {
          ...DEMO_DATA,
          fetchedAt: new Date().toISOString(),
        };
      setData(json);
    } catch {
      setData({ ...DEMO_DATA, fetchedAt: new Date().toISOString() });
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Loading shell: dark skeleton, no figures at all — the page never
  // renders demo numbers first and swaps them. The Motion component's
  // MutationObserver wires the real content when it mounts.
  if (!data) {
    return (
      <div className="dark ss-dark min-h-screen bg-paper font-sans text-ink">
        <Masthead />
        <main id="main" className="flex w-full flex-1 flex-col">
          <div className="container flex flex-col gap-4 pt-14" aria-live="polite">
            <div className="h-12 w-2/3 animate-pulse rounded-card bg-paper-2" />
            <div className="h-6 w-1/2 animate-pulse rounded-card bg-paper-2" />
            <div className="h-64 animate-pulse rounded-card bg-paper-2" />
            <div className="h-12 animate-pulse rounded-card bg-paper-2" />
            <p className="text-sm text-muted">Loading live prices…</p>
          </div>
        </main>
      </div>
    );
  }

  if (data.assets.length === 0) {
    return (
      <div className="dark ss-dark min-h-screen bg-paper font-sans text-ink">
        <Masthead />
        <main id="main" className="flex w-full flex-1 flex-col">
          <div className="container flex flex-col gap-4 pt-14">
            <p className="text-base text-ink-2">No assets right now — check back soon.</p>
          </div>
        </main>
      </div>
    );
  }

  const isLive = data.source === "live";
  const badge = isLive ? "Live prices · CoinGecko" : "Demo data, sample prices, not live";

  const rows: Row[] = data.assets.map((a) => ({
    asset: a,
    spread: spreadPct(a.quotes),
    lo: a.quotes.length ? cheapest(a.quotes) : null,
    hi: a.quotes.length ? dearest(a.quotes) : null,
    price: a.quotes.length ? a.quotes[0].price : null,
    volume: totalVolume24h(a),
  }));
  const ranked = [...rows].sort((a, b) => b.spread - a.spread);
  const biggest = ranked[0];
  const byVolume = [...rows].sort((a, b) => b.volume - a.volume);
  // The top asset: highest 24h volume. Every "See it work" moment,
  // the response example and Before/after are generic over it.
  const top = byVolume[0];
  const top6 = byVolume.slice(0, 6);
  // The live record: the biggest 24h mover (largest absolute
  // change24h). Undefined changes sort last, never as 0.
  const movers = [...rows]
    .filter((r) => typeof r.asset.change24h === "number")
    .sort(
      (a, b) =>
        Math.abs(b.asset.change24h ?? 0) - Math.abs(a.asset.change24h ?? 0),
    );
  const mover = movers[0] ?? biggest;
  const moverChange = mover.asset.change24h ?? 0;
  const moverVol = totalVolume24h(mover.asset);
  const alertFiring = top.spread >= alertThreshold;
  const savePerUnit = (top.hi?.price ?? 0) - (top.lo?.price ?? 0);
  const updatedAt = new Date(data.fetchedAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  // Skyline heights: spread on demo; |24h change| on live, where every
  // spread reads 0% (one Aggregated quote per asset) and a spread
  // skyline would be flat with every bar cobalt.
  const skylineBars = ranked.map((r) => ({
    symbol: r.asset.symbol,
    spread: isLive ? Math.abs(r.asset.change24h ?? 0) : r.spread,
  }));
  // The gap board: widest spread on demo, biggest 24h move on live.
  const board = isLive
    ? [...rows].sort(
        (a, b) =>
          Math.abs(b.asset.change24h ?? 0) - Math.abs(a.asset.change24h ?? 0),
      )
    : ranked;

  return (
    <div className="dark ss-dark min-h-screen bg-paper font-sans text-ink">
      <Masthead />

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
              different rates as you scroll. pointer-events-none on
              the strands wrapper (regression fix, 2026-12-02): the
              wrapper is absolute and oversized, so it spanned the
              whole hero including the tape row below the CTAs, and
              intercepted every tap on the Pause/Refresh buttons —
              the SVG inside already ignores pointers, the wrapper
              did not. Nothing listens for pointers on this layer:
              the parallax is a GSAP scroll scrub (motion.tsx
              wireParallax), so dropping its hit-testing changes
              nothing about the drift. */}
          <div data-parallax data-parallax-speed="-14" className="pointer-events-none absolute -inset-y-[8%] inset-x-0 overflow-hidden" aria-hidden="true">
            <Strands />
          </div>
          <div className="ss-grain" data-parallax data-parallax-speed="10" aria-hidden="true" />
          <div className="container ss-enter relative flex flex-col gap-10 pb-10 pt-14 sm:pt-20">
            <div className="flex flex-col gap-6">
              <h1 className="max-w-[20ch] ss-hero-sway">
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

          </div>

          {/* The tape — moved into the hero (smoothness fix,
              2026-12-02): it sat 334px below the fold on a phone, so the
              only fast legible motion was invisible at idle. Now it sits
              directly under the CTAs, in the first viewport at 390x844.
              Same strip, same items, same controls — only the position
              changed. A marquee, not a scroll strip: the list is duplicated
              once for a seamless loop, one full loop, linear (scrolltide prompt 04) — CSS-driven since
            the 2026-12-02 smoothness fix, duration set so the base speed
            is ~85px/s whatever the content width. Pauses on
            hover and when the tab is hidden. On live: symbol + live
            price + 24h change (never a spread — spreads are 0 there);
            on demo: symbol + spread + cheapest issuer. */}
          <section className="ss-tape overflow-hidden bg-paper-2" aria-label={isLive ? "Live prices by asset" : "Spreads by asset"}>
          <div className="container flex items-center gap-8 py-4">
            <div className="min-w-0 flex-1 overflow-hidden">
              <div className="ss-tape-track font-outlier text-sm">
                {[0, 1].map((copy) => (
                  <span key={copy} className="flex shrink-0 items-baseline" aria-hidden={copy === 1}>
                    {(isLive ? byVolume : ranked).map((r) => (
                      <span key={`${copy}-${r.asset.symbol}`} className="flex shrink-0 items-baseline gap-2 pr-8">
                        <span className="font-medium text-ink">{r.asset.symbol}</span>
                        {isLive ? (
                          <>
                            <span className="font-medium text-ink">
                              {r.price !== null ? fmtUsd(r.price) : "—"}
                            </span>
                            <span className="text-muted">{fmtChange(r.asset.change24h)}</span>
                          </>
                        ) : (
                          <>
                            <span className="font-medium text-ink">
                              {r.spread.toFixed(2)}%
                            </span>
                            <span className="text-muted">via {r.lo?.issuer ?? "—"}</span>
                          </>
                        )}
                      </span>
                    ))}
                  </span>
                ))}
              </div>
            </div>
            <span className="flex shrink-0 items-center gap-3">
              <span className="hidden font-outlier text-xs text-muted md:block">
                Updated {updatedAt}
              </span>
              {/* Refresh re-fetches the snapshot client-side (same
                  button as the radar's). The snapshot is build-time,
                  so the time only moves on a new build. */}
              <button
                type="button"
                onClick={() => void load()}
                disabled={refreshing}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-pill border border-rule-2 px-3 font-outlier text-xs text-muted hover:text-ink disabled:opacity-60"
              >
                <RefreshCw className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
                Refresh
              </button>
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

          <div className="container ss-enter relative flex flex-col gap-10 pb-16 pt-10">
            {/* The Skyline (Numeris, maybeflorent): the hero IS the
                chart — one rounded bar per asset, height ∝ spread
                (demo) or ∝ |24h change| (live — spreads are 0 there),
                tallest bar the widest gap / biggest mover. The data
                is the decoration. */}
            <div data-hero-fade>
              <Skyline
                bars={skylineBars}
                ariaLabel={
                  data.source === "live"
                    ? "24h move by asset, as cells"
                    : "Spreads by asset, as cells"
                }
              />
            </div>

            {/* The record — the widest gap (demo) or the biggest 24h
                mover (live), set large. A lifted card: paper-2 on
                paper, 12px radius, 32px padding on desktop. The
                figure counts up as it enters, and it is the cobalt
                in this view (accent use 2 of 3). On live there is no
                spread to gauge — the gauge block becomes the live
                price / 24h volume line, and the bottom chart becomes
                the asset's chart note. */}
            {/* Mercury 3 + Linear (doubleburger, 2026-12-02): the
                record panel carries a 1px hairline (border-rule) —
                Linear's hairline on Mercury's graphite card. One
                card only; the system's cards stay borderless lift. */}
            <div className="ss-spot overflow-hidden rounded-card border border-rule bg-paper-2" data-hero-panel data-spot>
              <div className="p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="micro micro--signal">{isLive ? "Biggest move right now" : "Widest gap right now"}</p>
                  <span className="rounded-[4px] bg-paper-3 px-2 py-1 text-xs font-medium text-muted">
                    {badge}
                  </span>
                </div>
                <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_15rem] lg:items-end">
                  <div>
                    {isLive ? (
                      <>
                        <p className="font-outlier text-sm text-muted">
                          {`${mover.asset.symbol} · ${mover.asset.name}`}
                        </p>
                        <p className="mt-1 font-outlier text-5xl font-medium leading-none tracking-mono-tight text-ink sm:text-6xl">
                          <span data-count={moverChange.toFixed(2)} data-count-decimals="2">{moverChange.toFixed(2)}</span>
                          <span className="ml-[0.06em] text-accent">%</span>
                        </p>
                        <p className="mt-3 text-sm leading-relaxed text-ink-2">
                          {`via ${mover.asset.quotes[0]?.issuer ?? "Aggregated"} · ${mover.asset.quotes.length} ${mover.asset.quotes.length === 1 ? "quote" : "quotes"}`}
                        </p>
                        {/* The gauge is spread-specific: on live it is
                            replaced by the mover's price/volume line. */}
                        <div className="mt-5">
                          <p className="micro micro--muted">Live price · 24h volume</p>
                          <p className="mt-2 font-outlier text-lg font-medium text-ink">
                            {`${mover.price !== null ? fmtUsd(mover.price) : "—"} · ${fmtCompactUsd(moverVol)}`}
                          </p>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="font-outlier text-sm text-muted">
                          <span className="line-through decoration-bad">{biggest.hi !== null ? fmtUsd(biggest.hi.price) : "—"}</span>
                          {" at "}
                          {biggest.hi?.issuer ?? "—"}
                        </p>
                        <p className="mt-1 font-outlier text-5xl font-medium leading-none tracking-mono-tight text-ink sm:text-6xl">
                          <span data-count={biggest.spread.toFixed(2)} data-count-decimals="2">{biggest.spread.toFixed(2)}</span>
                          <span className="ml-[0.06em] text-accent">%</span>
                        </p>
                        <p className="mt-3 text-sm leading-relaxed text-ink-2">
                          {`${biggest.asset.symbol} · ${biggest.asset.name}, cheapest ${biggest.lo?.issuer ?? "—"} at `}
                          <span className="font-outlier font-medium text-ink">{biggest.lo !== null ? fmtUsd(biggest.lo.price) : "—"}</span>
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
                      </>
                    )}
                  </div>
                  <div className="border-t border-rule pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                    <p className="micro micro--muted">{isLive ? "Next biggest movers" : "Next widest"}</p>
                    <ul className="mt-3 flex flex-col gap-2">
                      {isLive
                        ? movers.slice(1, 3).map((r) => (
                            <li key={r.asset.symbol} className="flex items-baseline justify-between gap-3 font-outlier text-sm">
                              <span className="font-medium text-ink">{r.asset.symbol}</span>
                              <span className="font-medium text-ink">{fmtChange(r.asset.change24h)}</span>
                              <span className="text-muted">{r.price !== null ? fmtUsd(r.price) : "—"}</span>
                            </li>
                          ))
                        : ranked.slice(1, 3).map((r) => (
                            <li key={r.asset.symbol} className="flex items-baseline justify-between gap-3 font-outlier text-sm">
                              <span className="font-medium text-ink">{r.asset.symbol}</span>
                              <span className="font-medium text-ink">{r.spread.toFixed(2)}%</span>
                              <span className="text-muted">via {r.lo?.issuer ?? "—"}</span>
                            </li>
                          ))}
                    </ul>
                  </div>
                </div>
              </div>
              <div className="bg-paper-3 p-6 sm:p-8">
                {isLive ? (
                  <>
                    <p className="micro micro--muted">
                      {`${mover.asset.symbol} · 14-day chart`}
                    </p>
                    <p className="mt-4 text-sm leading-relaxed text-muted">
                      {mover.asset.chartNote ?? "The 14-day chart needs the Analyst plan (free for Long Tail builders, claim by 12 Dec)."}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="micro micro--muted">
                      {`${biggest.asset.symbol} spread, 14 days`}
                    </p>
                    <div className="mt-4">
                      <GapChart points={biggest.asset.gapHistory} label="Spread" drawOnScroll />
                    </div>
                  </>
                )}
              </div>
              {/* Mercury 3: the record panel is a spotlight surface —
                  the cobalt halo follows the pointer across the widest
                  gap. Last child, so it paints above the bands. */}
              <span data-spot-glow aria-hidden="true" />
            </div>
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
                    {isLive
                      ? "One aggregated price — per-issuer comparison needs the Analyst plan."
                      : `You overpay ${fmtUsd((biggest.hi?.price ?? 0) - (biggest.lo?.price ?? 0))} per unit.`}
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
                    {isLive
                      ? "Live now: prices stream from the CoinGecko Demo key at build time (snapshot), refreshed on every build. Spreads and the 14-day chart need the Analyst plan (free for Long Tail builders, claim by 12 Dec)."
                      : `Until a key is added, the site runs on clearly labelled demo data: ${data.assets.length} assets, invented sample prices.`}
                  </li>
                </ul>
              </div>
            </div>
            {/* Pretty (maybeflorent): feature sections as live product
                UI, not icon cards — the endpoint's actual response shape,
                with the values for the top asset. Show, then tell. */}
            <div className="overflow-hidden rounded-card bg-paper-2" data-travel="right">
              <p className="micro micro--muted border-b border-rule px-4 py-3 sm:px-6">GET /rwas/markets?asset={top.asset.symbol} — what comes back</p>
              <pre className="overflow-x-auto px-4 py-4 font-outlier text-[13px] leading-relaxed text-ink-2 sm:px-6">
{`{
  "symbol": "${top.asset.symbol}",
  "cheapest": { "issuer": "${top.lo?.issuer ?? "—"}", "price": ${top.lo?.price ?? 0} },
  "dearest": { "issuer": "${top.hi?.issuer ?? "—"}", "price": ${top.hi?.price ?? 0} },
  "spread": "${top.spread.toFixed(2)}%"
}`}
                {/* Mercury 3: a blinking block caret — the response is
                    live, the terminal is waiting. No text. */}
                <span className="ss-caret" aria-hidden="true" />
              </pre>
            </div>
          </div>
        </section>

        {/* See it work — four live moments, switched, not stacked.
            Every moment is generic over the loaded data: the top
            asset is the highest-volume one, never a hardcoded
            symbol. On live, spreads read 0% — the moments show
            live price + 24h change and say so where a spread
            would have been. */}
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
                  <p className="hidden font-outlier text-xs text-muted sm:block">
                    {rows.length > top6.length ? `Top ${top6.length} of ${rows.length} assets` : `${rows.length} assets`}
                  </p>
                </div>
                <ul className="divide-y divide-rule bg-paper-2">
                  {top6.map((r, i) => (
                    <li key={r.asset.symbol}>
                      <Link href="/stocksplit" className="flex min-h-11 items-center justify-between gap-3 px-4 py-3 hover:bg-paper-3 sm:px-6">
                        <span className="flex min-w-0 items-baseline gap-2">
                          <span className="font-outlier text-sm font-medium text-ink">{r.asset.symbol}</span>
                          <span className="truncate text-sm text-muted">{r.asset.name}</span>
                        </span>
                        <span className="flex shrink-0 items-baseline gap-3">
                          {isLive ? (
                            <span className="hidden font-outlier text-sm text-muted sm:inline">{r.price !== null ? fmtUsd(r.price) : "—"}</span>
                          ) : (
                            <span className="hidden font-outlier text-sm text-muted sm:inline">{r.lo !== null ? `${fmtUsd(r.lo.price)} via ${r.lo.issuer}` : "—"}</span>
                          )}
                          <span className={`font-outlier text-sm font-medium ${i === 0 ? "text-accent" : "text-ink"}`}>
                            {isLive ? fmtChange(r.asset.change24h) : `${r.spread.toFixed(2)}%`}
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
                  <p className="text-sm font-medium text-ink">
                    {isLive
                      ? `${top.asset.symbol} · aggregated live price`
                      : `${top.asset.symbol}: every issuer's version, side by side`}
                  </p>
                  <p className="hidden font-outlier text-xs text-muted sm:block">
                    {isLive
                      ? `${top.asset.quotes.length} ${top.asset.quotes.length === 1 ? "quote" : "quotes"}`
                      : `${top.asset.quotes.length} issuers`}
                  </p>
                </div>
                <ul className="flex flex-col gap-px bg-rule">
                  {[...top.asset.quotes]
                    .sort((x, y) => x.price - y.price)
                    .map((q) => {
                      const over = top.lo !== null && top.lo.price > 0 ? ((q.price - top.lo.price) / top.lo.price) * 100 : 0;
                      const isLo = top.lo !== null && q.price === top.lo.price;
                      return (
                        <li
                          key={q.issuer}
                          className={`flex items-center justify-between gap-3 px-4 py-3 sm:px-6 ${
                            isLo ? "bg-paper-3" : "bg-paper-2"
                          }`}
                        >
                          <span className="flex min-w-0 flex-col">
                            <span className="text-sm font-medium text-ink">{q.issuer}</span>
                            <span className="text-xs text-muted">{`${q.token} · ${q.network}`}</span>
                          </span>
                          <span className="shrink-0 text-right">
                            <span className="block font-outlier text-sm font-medium text-ink">{fmtUsd(q.price)}</span>
                            <span className={`block text-xs ${isLo ? "text-ink" : "text-muted"}`}>
                              {isLive ? "aggregated price" : isLo ? "cheapest" : `+${over.toFixed(2)}% vs cheapest`}
                            </span>
                          </span>
                        </li>
                      );
                    })}
                </ul>
                <p className="border-t border-rule bg-paper-2 px-4 py-3 text-sm leading-relaxed text-ink-2 sm:px-6">
                  {isLive ? (
                    "Per-issuer comparison needs the Analyst plan — this is the aggregated price for now."
                  ) : (
                    <>
                      {`Best buy: ${top.lo?.issuer ?? "—"} at ${top.lo !== null ? fmtUsd(top.lo.price) : "—"}. You would save `}
                      <span className="font-outlier font-medium text-ink">{fmtUsd(savePerUnit)}</span>
                      {` per unit vs ${top.hi?.issuer ?? "—"}.`}
                    </>
                  )}
                </p>
                <span data-spot-glow aria-hidden="true" />
              </div>
            )}

            {moment === "Trace" && (
              <div className="ss-lift ss-spot rounded-card bg-paper-2 p-6 sm:p-8" data-reveal data-spot>
                <p className="flex items-center gap-2 text-sm font-medium text-ink">
                  <ChartLine className="size-4 text-muted" aria-hidden="true" /> {isLive ? `${top.asset.symbol} · 14-day chart` : `${top.asset.symbol} spread, 14 days`}
                </p>
                {isLive ? (
                  <p className="mt-4 text-sm leading-relaxed text-muted">
                    {top.asset.chartNote ?? "The 14-day chart needs the Analyst plan (free for Long Tail builders, claim by 12 Dec)."}
                  </p>
                ) : (
                  <>
                    <div className="mt-4">
                      <GapChart points={top.asset.gapHistory} label="Spread" thresholdPct={2} />
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-muted">
                      The dashed line is the 2% alert threshold.
                    </p>
                  </>
                )}
                <span data-spot-glow aria-hidden="true" />
              </div>
            )}

            {moment === "Alerts" && (
              <div className="ss-lift ss-spot rounded-card bg-paper-2 p-6 sm:p-8" data-reveal data-spot>
                <p className="flex items-center gap-2 text-sm font-medium text-ink">
                  <Bell className="ss-bell-ring size-4 text-muted" aria-hidden="true" /> Watch {top.asset.symbol}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-ink-2">
                  {`Alert me when the spread hits `}
                  <span className="font-outlier font-medium text-ink">{alertThreshold}%</span>
                  {`. Right now it is `}
                  <span className="font-outlier font-medium text-accent">{top.spread.toFixed(2)}%</span>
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
                    {`${top.asset.symbol} misprice alert firing: spread ${top.spread.toFixed(2)}% is at or above your ${alertThreshold}% threshold.`}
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
              <p className="micro micro--muted">{top.asset.symbol}, one unit</p>
              {isLive ? (
                <>
                  <p className="mt-5 font-outlier text-sm text-muted">
                    Live price, aggregated across issuers
                  </p>
                  <p className="mt-1 font-outlier text-5xl font-medium leading-none tracking-mono-tight text-ink sm:text-6xl">
                    <span data-count={(top.price ?? 0).toFixed(2)} data-count-decimals="2" data-count-prefix="$">{top.price !== null ? fmtUsd(top.price) : "—"}</span>
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-ink-2">
                    {`at ${top.asset.quotes[0]?.issuer ?? "Aggregated"}. You save `}
                    <span className="font-outlier font-medium text-ink">{fmtUsd(0)}</span>
                    {" per unit — per-issuer prices need the Analyst plan."}
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-5 font-outlier text-sm text-muted">
                    <span className="line-through decoration-bad">{top.hi !== null ? fmtUsd(top.hi.price) : "—"}</span>
                    {" at "}
                    {top.hi?.issuer ?? "—"}
                    {", the most expensive issuer"}
                  </p>
                  <p className="mt-1 font-outlier text-5xl font-medium leading-none tracking-mono-tight text-ink sm:text-6xl">
                    <span data-count={(top.lo?.price ?? 0).toFixed(2)} data-count-decimals="2" data-count-prefix="$">{top.lo !== null ? fmtUsd(top.lo.price) : "—"}</span>
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-ink-2">
                    {`at ${top.lo?.issuer ?? "—"}. You save `}
                    <span className="font-outlier font-medium text-ink">{fmtUsd(savePerUnit)}</span>
                    {" per unit on the same share."}
                  </p>
                </>
              )}
              <p className="mt-5 border-t border-rule pt-4 font-outlier text-xs leading-relaxed text-muted">
                {isLive
                  ? `Record: ${top.asset.symbol} · ${top.asset.quotes[0]?.issuer ?? "Aggregated"} · Live prices · CoinGecko · Data by CoinGecko API`
                  : `Record: ${top.asset.symbol} · ${top.lo?.issuer ?? "—"} vs ${top.hi?.issuer ?? "—"} · Demo data, sample prices, not live · Data by CoinGecko API`}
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
                    {isLive ? "Ranked by 24h move, biggest first." : "Ranked by spread, widest first."}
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
                {board.map((r, i) => (
                  <li key={r.asset.symbol}>
                    <Link href="/stocksplit" className="flex min-h-11 items-center justify-between gap-3 border-b border-rule px-4 py-3 last:border-b-0 hover:bg-paper-3 sm:px-6">
                      <span className="flex min-w-0 items-baseline gap-3">
                        <span className="w-5 shrink-0 font-outlier text-sm text-muted">{i + 1}</span>
                        <span className="font-outlier text-sm font-medium text-ink">{r.asset.symbol}</span>
                        <span className="truncate text-sm text-muted">{r.asset.name}</span>
                      </span>
                      <span className={`shrink-0 font-outlier text-sm font-medium ${i === 0 ? "text-accent" : "text-ink"}`}>
                        {isLive ? fmtChange(r.asset.change24h) : `${r.spread.toFixed(2)}%`}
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
