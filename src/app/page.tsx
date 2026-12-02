// Landing page — StockSplit's front door.
// Dark Kyoto dusk hero (see src/app/gradients.css): the @heydamir
// "Kyoto dusk" ramp with its digits texture, burnt-orange horizon,
// giant type. Mobile-first: the phone is where this gets judged.
// Fonts: Space Grotesk headlines, Inter body, IBM Plex Mono numbers —
// loaded from Google Fonts at runtime (see layout.tsx). Never serif.
import Link from "next/link";
import { ArrowRight, ArrowDownRight, Bell, ChartLine, Database, Sparkles } from "lucide-react";
import { DEMO_DATA, cheapest, dearest, spreadPct } from "@/lib/stocksplit";

const features = [
  {
    n: "01",
    icon: ChartLine,
    title: "Spot the misprice",
    text: "The same stock tokenized by Backed, Dinari, Ondo and more — priced side by side, with the spread between the cheapest and most expensive issuer front and centre.",
    meta: "6 assets · up to 3 issuers each",
  },
  {
    n: "02",
    icon: Bell,
    title: "Alerts that matter",
    text: "Watch an asset, set your spread threshold, and StockSplit flags it the moment the gap gets wide enough to be worth a look.",
    meta: "Default alert 2% · stored on your device",
  },
  {
    n: "03",
    icon: Database,
    title: "Real CoinGecko RWA data",
    text: "Powered by the CoinGecko API's RWA endpoints — /rwas/markets, /rwas/{id}, /rwas/{id}/tickers — the aggregated onchain tokenized market, not the spot price.",
    meta: "5 RWA endpoints · free Demo key works",
  },
  {
    n: "04",
    icon: Sparkles,
    title: "Built for Long Tail",
    text: "A CoinGecko Long Tail hackathon entry: Analytics first, Trading second. One API, one table, one chart — done well.",
    meta: "Deadline 15 Dec · 5 winners per track",
  },
];

export default function Home() {
  const tickers = DEMO_DATA.assets.map((a) => ({
    symbol: a.symbol,
    spread: spreadPct(a.quotes),
    cheapest: cheapest(a.quotes).issuer,
  }));
  const biggest = tickers.reduce((b, t) => (t.spread > b.spread ? t : b), tickers[0]);
  const aapl = DEMO_DATA.assets.find((a) => a.symbol === "AAPL") ?? DEMO_DATA.assets[0];
  const aaplGap = aapl.gapHistory;
  const gapMove = `${aaplGap[0].toFixed(2)}% → ${aaplGap[aaplGap.length - 1].toFixed(2)}%`;

  return (
    <div className="dark ss-dark min-h-screen bg-[#081120] font-sans text-[#f2ede3]">
      {/* Top bar — wordmark + a Radar button that is always visible, even on mobile */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#081120]/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="flex min-h-11 items-center font-display text-base font-bold tracking-[0.18em] text-[#f2ede3]"
          >
            STOCK<span className="text-[#e66c27]">/</span>SPLIT
          </Link>
          <nav className="flex items-center gap-2 sm:gap-5">
            <Link
              href="#how-it-works"
              className="hidden font-mono text-[11px] uppercase tracking-[0.18em] text-[#a9b8c9] hover:text-[#f2ede3] sm:block"
            >
              How it works
            </Link>
            <span className="hidden rounded-full border border-white/15 px-3 py-1.5 text-xs text-[#e8ae7e] md:block">
              Demo data — sample prices, not live
            </span>
            <Link
              href="/stocksplit"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#e66c27] px-4 text-sm font-bold text-white hover:bg-[#c85a1d]"
            >
              Radar <ArrowRight className="size-4" />
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero — Kyoto dusk */}
      <main className="flex w-full flex-1 flex-col">
        <section className="ss-hero">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-6 px-4 pb-14 pt-10 sm:gap-7 sm:px-6 sm:pb-20 sm:pt-20">
            <p className="ss-eyebrow rounded-full border border-white/20 bg-black/20 px-3 py-1.5 text-[#e8ae7e]">
              CoinGecko Long Tail · Analytics + Trading
            </p>
            <h1 className="max-w-3xl font-display text-[2.4rem] font-bold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
              Same stock.
              <br />
              Different issuer.
              <br />
              <span className="ss-grad-text">Different price.</span>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[#c7d0dc] sm:text-lg">
              Tokenized stocks, ETFs and gold on Solana, compared issuer by
              issuer. StockSplit finds the misprice gap — and alerts you when
              it gets wide enough to matter.
            </p>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                href="/stocksplit"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#e66c27] px-6 text-base font-bold text-white hover:bg-[#c85a1d] sm:w-auto"
              >
                Open the radar <ArrowRight className="size-4" />
              </Link>
              <Link
                href="#how-it-works"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-6 text-base font-semibold text-[#f2ede3] hover:bg-white/10 sm:w-auto"
              >
                How it works
              </Link>
            </div>
            <p className="font-mono text-sm text-[#a9b8c9]">
              {"6 assets tracked · widest gap right now "}
              <span className="font-bold text-[#e8ae7e]">
                {biggest.symbol} {biggest.spread.toFixed(2)}%
              </span>
              {" · cheapest via "}
              {biggest.cheapest}
            </p>
          </div>
        </section>

        {/* Ticker tape — spreads straight from the demo dataset.
            Scrolls horizontally on phones instead of wrapping. */}
        <section className="border-y border-white/10 bg-[#0a1633]">
          <div className="mx-auto flex w-full max-w-6xl flex-nowrap gap-x-8 overflow-x-auto px-4 py-4 font-mono text-sm [-ms-overflow-style:none] [scrollbar-width:none] sm:px-6 [&::-webkit-scrollbar]:hidden">
            {tickers.map((t) => (
              <span key={t.symbol} className="flex shrink-0 items-baseline gap-2">
                <span className="font-bold text-[#f2ede3]">{t.symbol}</span>
                <span className={t.spread >= 1.5 ? "text-[#e66c27]" : "text-[#8bb1ac]"}>
                  {t.spread.toFixed(2)}%
                </span>
                <span className="text-[#a9b8c9]">{"via "}{t.cheapest}</span>
              </span>
            ))}
            <span className="ml-auto hidden shrink-0 items-center gap-1 text-[#a9b8c9] sm:flex">
              <ArrowDownRight className="size-3" /> {"spread = (most expensive − cheapest) ÷ cheapest"}
            </span>
          </div>
        </section>

        {/* Features — one column on phones, two on desktop. Each card
            ends with a real meta line so there is no dead space. */}
        <section className="mx-auto grid w-full max-w-6xl gap-4 px-4 py-12 sm:px-6 sm:py-16 sm:grid-cols-2">
          {features.map((f) => (
            <article key={f.title} className="ss-panel flex flex-col p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <span className="flex size-11 items-center justify-center rounded-xl bg-[#e66c27]/15">
                  <f.icon className="size-5 text-[#e66c27]" />
                </span>
                <span className="font-mono text-xs text-[#a9b8c9]">{f.n}</span>
              </div>
              <h3 className="mt-4 font-display text-xl font-bold tracking-tight">{f.title}</h3>
              <p className="mt-2 text-base leading-relaxed text-[#c7d0dc]">{f.text}</p>
              <div className="mt-auto pt-4">
                <p className="border-t border-white/10 pt-3 font-mono text-xs text-[#8bb1ac]">
                  {f.meta}
                </p>
              </div>
            </article>
          ))}
        </section>

        {/* How it works — eyebrow sits under the heading, not orphaned
            on the far right. Tide bar is pinned to the card bottom. */}
        <section id="how-it-works" className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pb-14 sm:px-6 sm:pb-16">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">How it works</h2>
            <p className="ss-eyebrow mt-2 text-[#8bb1ac]">Three steps, no noise</p>
          </div>
          <ol className="grid gap-4 sm:grid-cols-3">
            {[
              {
                n: "01",
                title: "Compare issuers",
                text: "Pick a tokenized stock — AAPL, NVDA, TSLA, SPY or gold — and see every issuer's price side by side.",
                proof: `AAPL ${cheapest(aapl.quotes).issuer} ${"$"}${cheapest(aapl.quotes).price.toFixed(2)} → ${dearest(aapl.quotes).issuer} ${"$"}${dearest(aapl.quotes).price.toFixed(2)}`,
              },
              {
                n: "02",
                title: "Watch the gap",
                text: "The spread is the misprice. Watch an asset and set your alert threshold — 2% by default.",
                proof: `${biggest.symbol} at ${biggest.spread.toFixed(2)}% — ${biggest.spread >= 2 ? "past the 2% line" : "just under the 2% line"}`,
              },
              {
                n: "03",
                title: "Catch the window",
                text: "When the gap widens past your threshold, StockSplit flags it. The chart shows whether it's widening or closing.",
                proof: `AAPL spread ${gapMove} over 14 days`,
              },
            ].map(({ n, title, text, proof }) => (
              <li key={title} className="ss-panel flex flex-col p-5 sm:p-6">
                <span className="font-display text-3xl font-bold text-[#e66c27]">{n}</span>
                <h3 className="mt-3 font-display text-lg font-bold">{title}</h3>
                <p className="mt-2 text-base leading-relaxed text-[#c7d0dc]">{text}</p>
                <p className="mt-3 font-mono text-xs text-[#8bb1ac]">{proof}</p>
                <div className="mt-auto pt-5">
                  <div className="ss-tide h-1.5 rounded-full" />
                </div>
              </li>
            ))}
          </ol>
          <p className="text-sm leading-relaxed text-[#a9b8c9]">
            {"Long Tail (CoinGecko API × Superteam) — build window 1–15 Dec 2026, results 22 Dec. Data by CoinGecko API. Demo data is clearly labelled until a key is added."}
          </p>
          <div>
            <Link
              href="/stocksplit"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#e66c27] px-6 text-base font-bold text-white hover:bg-[#c85a1d] sm:w-auto"
            >
              Open the radar <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-white/10">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-6 text-sm leading-relaxed text-[#a9b8c9] sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>
              <span className="font-display font-bold tracking-[0.18em] text-[#f2ede3]">
                STOCK<span className="text-[#e66c27]">/</span>SPLIT
              </span>
              {" · CoinGecko Long Tail hackathon entry (Analytics + Trading)"}
            </p>
            <p>{"Data by CoinGecko API · Prices are the aggregated onchain tokenized market, not the underlying spot price. Not investment advice."}</p>
          </div>
        </footer>
      </main>
    </div>
  );
}
