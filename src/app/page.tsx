// Landing page (the first screen people see).
// This is a Server Component: it renders on the server, so it loads fast.
// Edit the text below to make it your hackathon idea.
import Link from "next/link";
import { ArrowRight, Bell, ChartLine, Database, Sparkles } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { WaitlistForm } from "@/components/waitlist-form";

const features = [
  {
    icon: ChartLine,
    title: "Spot the misprice",
    text: "The same stock tokenized by Backed, Dinari, Ondo and more — priced side by side, with the spread between the cheapest and most expensive issuer front and centre.",
  },
  {
    icon: Bell,
    title: "Alerts that matter",
    text: "Watch an asset, set your spread threshold, and StockSplit flags it the moment the gap gets wide enough to be worth a look.",
  },
  {
    icon: Database,
    title: "Real CoinGecko RWA data",
    text: "Powered by the CoinGecko API's RWA endpoints — /rwas/markets, /rwas/{id}, /rwas/{id}/tickers — the aggregated onchain tokenized market, not the spot price.",
  },
  {
    icon: Sparkles,
    title: "Built for Long Tail",
    text: "A CoinGecko Long Tail hackathon entry: Analytics first, Trading second. One API, one table, one chart — done well.",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-16 px-6 py-16">
      {/* Hero */}
      <section className="flex flex-col items-start gap-6">
        <p className="rounded-full border px-3 py-1 text-xs font-medium">
          StockSplit — CoinGecko Long Tail hackathon · Analytics + Trading
        </p>
        <h1 className="max-w-2xl text-4xl font-bold leading-tight sm:text-5xl">
          Same stock. Different issuer. Different price.
        </h1>
        <p className="max-w-xl text-lg text-zinc-600 dark:text-zinc-400">
          Tokenized stocks, ETFs and gold on Solana, compared issuer by issuer.
          StockSplit finds the misprice gap and alerts you when it gets wide.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/stocksplit" className={buttonVariants({ size: "lg" })}>
            Open StockSplit <ArrowRight className="size-4" />
          </Link>
          <Link
            href="#how-it-works"
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            How it works
          </Link>
        </div>
        <WaitlistForm />
      </section>

      {/* Features */}
      <section className="grid gap-4 sm:grid-cols-2">
        {features.map((f) => (
          <Card key={f.title}>
            <CardHeader>
              <f.icon className="size-5" />
              <CardTitle>{f.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>{f.text}</CardDescription>
            </CardContent>
          </Card>
        ))}
      </section>

      {/* How it works */}
      <section id="how-it-works" className="flex flex-col gap-4">
        <h2 className="text-2xl font-bold">How it works</h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {[
            ["1. Compare issuers", "Pick a tokenized stock — AAPL, NVDA, TSLA, SPY or gold — and see every issuer's price side by side."],
            ["2. Watch the gap", "The spread is the misprice. Watch an asset and set your alert threshold — 2% by default."],
            ["3. Catch the window", "When the gap widens past your threshold, StockSplit flags it. The chart shows whether it's widening or closing."],
          ].map(([title, text]) => (
            <Card key={title}>
              <CardHeader>
                <CardTitle className="text-base">{title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>{text}</CardDescription>
              </CardContent>
            </Card>
          ))}
        </ol>
        <p className="text-sm text-zinc-500">
          Long Tail (CoinGecko API × Superteam) — build window 1–15 Dec 2026, results 22 Dec.
          Data by CoinGecko API. Demo data is clearly labelled until a key is added.
        </p>
      </section>
    </main>
  );
}
