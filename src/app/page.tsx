// Landing page — StockSplit's front door.
// Dark Kyoto dusk hero (see src/app/gradients.css): the @heydamir
// "Kyoto dusk" ramp with its digits texture, burnt-orange horizon,
// giant type. No more white shadcn default.
import Link from "next/link";
import { ArrowRight, ArrowDownRight, Bell, ChartLine, Database, Sparkles } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { DEMO_DATA, cheapest, spreadPct } from "@/lib/stocksplit";

const features = [
  {
    n: "01",
    icon: ChartLine,
    title: "Spot the misprice",
    text: "The same stock tokenized by Backed, Dinari, Ondo and more — priced side by side, with the spread between the cheapest and most expensive issuer front and centre.",
  },
  {
    n: "02",
    icon: Bell,
    title: "Alerts that matter",
    text: "Watch an asset, set your spread threshold, and StockSplit flags it the moment the gap gets wide enough to be worth a look.",
  },
  {
    n: "03",
    icon: Database,
    title: "Real CoinGecko RWA data",
    text: "Powered by the CoinGecko API's RWA endpoints — /rwas/markets, /rwas/{id}, /rwas/{id}/tickers — the aggregated onchain tokenized market, not the spot price.",
  },
  {
    n: "04",
    icon: Sparkles,
    title: "Built for Long Tail",
    text: "A CoinGecko Long Tail hackathon entry: Analytics first, Trading second. One API, one table, one chart — done well.",
  },
];

export default function Home() {
  const tickers = DEMO_DATA.assets.map((a) => ({
    symbol: a.symbol,
    spread: spreadPct(a.quotes),
    cheapest: cheapest(a.quotes).issuer,
  }));
  const biggest = tickers.reduce((b, t) => (t.spread > b.spread ? t : b), tickers[0]);

  return (
    <div className="dark ss-dark min-h-full bg-[#081120] text-[#f2ede3]">
      {/* Top bar */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/" className="font-mono text-sm font-bold tracking-[0.22em] text-[#f2ede3]">
          STOCK<span className="text-[#e66c27]">/</span>SPLIT
        </Link>
        <nav className="flex items-center gap-5 font-mono text-[11px] tracking-[0.18em] text-[#9fb0c3] uppercase">
          <Link href="/stocksplit" className="hidden hover:text-[#f2ede3] sm:block">Radar</Link>
          <Link href="#how-it-works" className="hidden hover:text-[#f2ede3] sm:block">How it works</Link>
          <span className="rounded-full border border-white/15 px-3 py-1 text-[#e8ae7e] normal-case tracking-normal">
            Demo data — sample prices, not live
          </span>
        </nav>
      </header>

      {/* Hero — Kyoto dusk */}
      <main className="flex w-full flex-1 flex-col">
        <section className="ss-hero">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-7 px-6 pb-20 pt-14 sm:pt-20">
            <p className="ss-eyebrow rounded-full border border-white/20 bg-black/20 px-3 py-1.5 text-[#e8ae7e]">
              CoinGecko Long Tail · Analytics + Trading
            </p>
            <h1 className="max-w-3xl text-[2.9rem] font-extrabold leading-[0.95] tracking-tight sm:text-7xl">
              Same stock.
              <br />
              Different issuer.
              <br />
              <span className="ss-grad-text">Different price.</span>
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-[#c7d0dc]">
              Tokenized stocks, ETFs and gold on Solana, compared issuer by
              issuer. StockSplit finds the misprice gap — and alerts you when
              it gets wide enough to matter.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/stocksplit" className={buttonVariants({ size: "lg" })}>
                Open the radar <ArrowRight className="size-4" />
              </Link>
              <Link
                href="#how-it-works"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                How it works
              </Link>
            </div>
            <p className="font-mono text-xs text-[#9fb0c3]">
              6 assets tracked · widest gap right now{" "}
              <span className="font-bold text-[#e8ae7e]">
                {biggest.symbol} {biggest.spread.toFixed(2)}%
              </span>{" "}
              · cheapest via {biggest.cheapest}
            </p>
          </div>
        </section>

        {/* Ticker tape — spreads straight from the demo dataset */}
        <section className="border-y border-white/10 bg-[#0a1633]">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap gap-x-8 gap-y-2 px-6 py-4 font-mono text-xs">
            {tickers.map((t) => (
              <span key={t.symbol} className="flex items-baseline gap-2">
                <span className="font-bold text-[#f2ede3]">{t.symbol}</span>
                <span className={t.spread >= 1.5 ? "text-[#e66c27]" : "text-[#8bb1ac]"}>
                  {t.spread.toFixed(2)}%
                </span>
                <span className="text-[#8294a8]">via {t.cheapest}</span>
              </span>
            ))}
            <span className="ml-auto hidden items-center gap-1 text-[#8294a8] sm:flex">
              <ArrowDownRight className="size-3" /> spread = (most expensive − cheapest) ÷ cheapest
            </span>
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto grid w-full max-w-6xl gap-4 px-6 py-16 sm:grid-cols-2">
          {features.map((f) => (
            <article key={f.title} className="ss-panel p-6">
              <div className="flex items-center justify-between">
                <f.icon className="size-5 text-[#e66c27]" />
                <span className="font-mono text-xs text-[#8294a8]">{f.n}</span>
              </div>
              <h3 className="mt-4 text-xl font-bold tracking-tight">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#9fb0c3]">{f.text}</p>
            </article>
          ))}
        </section>

        {/* How it works */}
        <section id="how-it-works" className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 pb-16">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-3xl font-extrabold tracking-tight">How it works</h2>
            <span className="ss-eyebrow text-[#8bb1ac]">Three steps, no noise</span>
          </div>
          <ol className="grid gap-4 sm:grid-cols-3">
            {[
              ["01", "Compare issuers", "Pick a tokenized stock — AAPL, NVDA, TSLA, SPY or gold — and see every issuer's price side by side."],
              ["02", "Watch the gap", "The spread is the misprice. Watch an asset and set your alert threshold — 2% by default."],
              ["03", "Catch the window", "When the gap widens past your threshold, StockSplit flags it. The chart shows whether it's widening or closing."],
            ].map(([n, title, text]) => (
              <li key={title} className="ss-panel overflow-hidden p-6">
                <span className="font-mono text-3xl font-bold text-[#e66c27]">{n}</span>
                <h3 className="mt-3 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#9fb0c3]">{text}</p>
                <div className="ss-tide mt-5 h-1.5 rounded-full" />
              </li>
            ))}
          </ol>
          <p className="text-sm text-[#8294a8]">
            Long Tail (CoinGecko API × Superteam) — build window 1–15 Dec 2026, results 22 Dec.
            Data by CoinGecko API. Demo data is clearly labelled until a key is added.
          </p>
          <div>
            <Link href="/stocksplit" className={buttonVariants({ size: "lg" })}>
              Open the radar <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-white/10">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-6 py-6 text-xs text-[#8294a8] sm:flex-row sm:items-center sm:justify-between">
            <p>
              <span className="font-mono font-bold tracking-[0.22em] text-[#f2ede3]">
                STOCK<span className="text-[#e66c27]">/</span>SPLIT
              </span>{" "}
              · CoinGecko Long Tail hackathon entry (Analytics + Trading)
            </p>
            <p>Data by CoinGecko API · Prices are the aggregated onchain tokenized market, not the underlying spot price. Not investment advice.</p>
          </div>
        </footer>
      </main>
    </div>
  );
}
