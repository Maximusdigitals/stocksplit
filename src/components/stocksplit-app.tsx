// StockSplit — the main screen (Client Component).
// Fetches from our own /api/rwas route handler (which talks to CoinGecko
// server-side, or returns clearly-labelled demo data when no key is set).
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  BellRing,
  ChartLine,
  Eye,
  EyeOff,
  RefreshCw,
  Search,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  cheapest,
  dearest,
  DEMO_DATA,
  fmtCompactUsd,
  fmtUsd,
  spreadPct,
  totalTokenized,
  totalVolume24h,
  type AssetType,
  type RwaAsset,
  type StockSplitData,
} from "@/lib/stocksplit";
import { loadWatchlist, saveWatchlist, type WatchItem } from "@/lib/watchlist";

// Base path under GitHub Pages (/stocksplit); empty on a root deploy.
// NEXT_PUBLIC_BASE_PATH is set to /stocksplit by the Pages deploy workflow.
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const DEFAULT_THRESHOLD = 2;

function GapChart({ points, label }: { points: number[]; label: string }) {
  if (points.length < 2) {
    return <p className="text-sm text-[#8294a8]">{label}</p>;
  }
  const w = 560;
  const h = 160;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const xy = points.map((p, i) => [
    (i / (points.length - 1)) * (w - 20) + 10,
    h - 12 - ((p - min) / span) * (h - 28),
  ]);
  const line = xy.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${xy[xy.length - 1][0].toFixed(1)},${h - 12} L${xy[0][0].toFixed(1)},${h - 12} Z`;
  const last = points[points.length - 1];
  const first = points[0];
  const up = last >= first;
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label={label}>
        <path d={area} fill="currentColor" opacity={0.08} />
        <path d={line} fill="none" stroke="currentColor" strokeWidth={2} />
        <circle cx={xy[xy.length - 1][0]} cy={xy[xy.length - 1][1]} r={4} fill="currentColor" />
      </svg>
      <p className="mt-1 flex items-center gap-1 text-sm text-[#c7d0dc]">
        {up ? <ArrowUpRight className="size-4 text-[#8bb1ac]" /> : <ArrowDownRight className="size-4 text-[#e66c27]" />}
        {label}: <strong>{first.toFixed(2)}% → {last.toFixed(2)}%</strong> over 14 days
      </p>
    </div>
  );
}

export default function StockSplitApp() {
  const [data, setData] = useState<StockSplitData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"All" | AssetType>("All");
  const [watchlist, setWatchlist] = useState<WatchItem[]>([]);
  const [liveChart, setLiveChart] = useState<{ points: number[]; note: string } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    setRefreshing(true);
    try {
      const res = await fetch(`${BASE}/api/rwas`);
      if (!res.ok) throw new Error(`API returned ${res.status}`);
      const json = (await res.json()) as StockSplitData;
      setData(json);
      setError(null);
      if (!selectedId && json.assets.length > 0) setSelectedId(json.assets[0].id);
    } catch {
      // No server on GitHub Pages (static export): /api/rwas is a baked
      // static file, and if even that is missing, show the demo data that
      // ships in the bundle rather than a blank table.
      const demo = { ...DEMO_DATA, fetchedAt: new Date().toISOString() };
      setData(demo);
      setError(null);
      if (!selectedId && demo.assets.length > 0) setSelectedId(demo.assets[0].id);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    setWatchlist(loadWatchlist());
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = useMemo(
    () => data?.assets.find((a) => a.id === selectedId) ?? null,
    [data, selectedId],
  );

  // Live chart: only when the selected asset has no demo gap history.
  useEffect(() => {
    if (!selected || data?.source !== "live" || selected.gapHistory.length > 0) {
      setLiveChart(null);
      return;
    }
    let cancelled = false;
    fetch(`${BASE}/api/rwas?id=${encodeURIComponent(selected.id)}`)
      .then((r) => r.json())
      .then((d: { chart: number[] | null; chartNote: string }) => {
        if (!cancelled) {
          setLiveChart(d.chart ? { points: d.chart, note: d.chartNote } : { points: [], note: d.chartNote });
        }
      })
      .catch(() => {
        if (!cancelled) setLiveChart({ points: [], note: "Live chart unavailable." });
      });
    return () => {
      cancelled = true;
    };
  }, [selected, data?.source]);

  const filtered = useMemo(() => {
    if (!data) return [];
    return data.assets.filter((a) => {
      const q = query.trim().toLowerCase();
      const matchesQ =
        !q || a.symbol.toLowerCase().includes(q) || a.name.toLowerCase().includes(q);
      const matchesT = typeFilter === "All" || a.type === typeFilter;
      return matchesQ && matchesT;
    });
  }, [data, query, typeFilter]);

  const stats = useMemo(() => {
    if (!data || data.assets.length === 0) return null;
    const spreads = data.assets.map((a) => spreadPct(a.quotes));
    const biggest = data.assets.reduce((best, a) =>
      spreadPct(a.quotes) > spreadPct(best.quotes) ? a : best,
    );
    return {
      count: data.assets.length,
      avg: spreads.reduce((s, v) => s + v, 0) / spreads.length,
      biggest,
    };
  }, [data]);

  const alerts = useMemo(() => {
    if (!data) return [];
    return watchlist
      .map((w) => ({ watch: w, asset: data.assets.find((a) => a.id === w.assetId) }))
      .filter((x): x is { watch: WatchItem; asset: RwaAsset } => Boolean(x.asset))
      .filter(({ watch, asset }) => spreadPct(asset.quotes) >= watch.thresholdPct)
      .map(({ watch, asset }) => ({ asset, threshold: watch.thresholdPct, spread: spreadPct(asset.quotes) }));
  }, [data, watchlist]);

  function toggleWatch(assetId: string) {
    setWatchlist((prev) => {
      const next = prev.some((w) => w.assetId === assetId)
        ? prev.filter((w) => w.assetId !== assetId)
        : [...prev, { assetId, thresholdPct: DEFAULT_THRESHOLD }];
      saveWatchlist(next);
      return next;
    });
  }

  function setThreshold(assetId: string, pct: number) {
    const clamped = Math.max(0.1, Math.min(25, Number.isFinite(pct) ? pct : DEFAULT_THRESHOLD));
    setWatchlist((prev) => {
      const next = prev.map((w) => (w.assetId === assetId ? { ...w, thresholdPct: clamped } : w));
      saveWatchlist(next);
      return next;
    });
  }

  const watchedIds = new Set(watchlist.map((w) => w.assetId));
  const selectedWatch = watchlist.find((w) => w.assetId === selectedId);

  return (
    <div className="dark ss-dark min-h-full bg-[#081120] text-[#f2ede3]">
    <main className="ss-app-bg mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      <Link href="/" className="flex items-center gap-1 font-mono text-xs tracking-[0.18em] text-[#8294a8] uppercase hover:text-[#f2ede3]">
        <ArrowLeft className="size-4" /> Back to home
      </Link>

      {/* Header band — Low tide teal with wave lines */}
      <header className="ss-tide overflow-hidden rounded-2xl">
        <div className="flex flex-col gap-3 px-5 py-6 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white backdrop-blur">
            StockSplit
          </span>
          <span className="rounded-full border border-white/25 px-3 py-1 text-xs font-medium text-white/90">
            CoinGecko Long Tail — Analytics · Trading
          </span>
          {data && data.source === "live" ? (
            <span className="rounded-full bg-[#8bb1ac] px-3 py-1 text-xs font-bold text-[#0a1a24]">
              ● Live — CoinGecko API
            </span>
          ) : (
            <span className="rounded-full bg-[#e66c27] px-3 py-1 text-xs font-bold text-white">
              ● Demo data — sample prices, not live
            </span>
          )}
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Same stock. Different issuer. <span className="text-[#e8ae7e]">Different price.</span></h1>
        <p className="max-w-2xl text-[#d7e2e0]">
          Tokenized stocks, ETFs and gold on Solana, side by side by issuer.
          StockSplit finds the misprice — the gap between the cheapest and the
          most expensive version of the same asset — and alerts you when it
          gets wide enough to matter.
        </p>
        {data && <p className="text-xs text-white/70">{data.sourceNote}</p>}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={refreshing} className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white">
            <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh prices
          </Button>
          <span className="self-center font-mono text-xs text-white/70">
            {data ? `Updated ${new Date(data.fetchedAt).toLocaleTimeString()}` : ""}
          </span>
        </div>
        </div>
      </header>

      {loading && <p className="text-sm text-[#8294a8]">Loading tokenized assets…</p>}
      {error && (
        <Card>
          <CardContent className="pt-6 text-sm text-[#e66c27]">Couldn’t load data: {error}</CardContent>
        </Card>
      )}

      {stats && (
        <section className="grid grid-cols-3 gap-3">
          <Card>
            <CardHeader className="pb-1"><CardTitle className="ss-eyebrow text-[#8294a8]">Assets tracked</CardTitle></CardHeader>
            <CardContent><p className="font-mono text-3xl font-bold">{stats.count}</p></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-1"><CardTitle className="ss-eyebrow text-[#8294a8]">Average spread</CardTitle></CardHeader>
            <CardContent><p className="font-mono text-3xl font-bold text-[#8bb1ac]">{stats.avg.toFixed(2)}%</p></CardContent>
          </Card>
          <Card className="border-[#e66c27]/40">
            <CardHeader className="pb-1"><CardTitle className="ss-eyebrow text-[#e8ae7e]">Biggest gap</CardTitle></CardHeader>
            <CardContent>
              <p className="font-mono text-3xl font-bold text-[#e66c27]">{spreadPct(stats.biggest.quotes).toFixed(2)}%</p>
              <p className="text-xs text-[#8294a8]">{stats.biggest.symbol} · {stats.biggest.name}</p>
            </CardContent>
          </Card>
        </section>
      )}

      {alerts.length > 0 && (
        <Card className="border-[#e66c27]/50 bg-[#e66c27]/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base text-[#e8ae7e]">
              <BellRing className="size-5 text-[#e66c27]" /> {alerts.length} misprice alert{alerts.length > 1 ? "s" : ""} firing
            </CardTitle>
            <CardDescription>Watched assets whose spread is at or above your threshold.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {alerts.map(({ asset, threshold, spread }) => (
              <button
                key={asset.id}
                onClick={() => setSelectedId(asset.id)}
                className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 text-left text-sm hover:bg-white/10"
              >
                <span><strong>{asset.symbol}</strong> · {asset.name}</span>
                <span>spread <strong className="text-[#e66c27]">{spread.toFixed(2)}%</strong> ≥ {threshold}%</span>
              </button>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8294a8]" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search AAPL, Tesla, gold…"
            className="border-white/15 bg-white/[0.05] pl-9 text-[#f2ede3] placeholder:text-[#8294a8]"
          />
        </div>
        <div className="flex gap-2">
          {(["All", "Stock", "ETF", "Commodity", "Pre-IPO"] as const).map((t) => (
            <Button
              key={t}
              size="sm"
              variant={typeFilter === t ? "default" : "outline"}
              onClick={() => setTypeFilter(t)}
              className={typeFilter === t ? "" : "border-white/15 bg-transparent text-[#c7d0dc] hover:bg-white/10 hover:text-white"}
            >
              {t}
            </Button>
          ))}
        </div>
      </div>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle>Tokenized assets by issuer</CardTitle>
          <CardDescription>
            Tap a row to compare issuers and see the gap chart. Spread = (most expensive − cheapest) ÷ cheapest.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto px-0 sm:px-6">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 font-mono text-[11px] uppercase tracking-[0.14em] text-[#8294a8]">
                <th className="px-3 py-2">Asset</th>
                <th className="px-3 py-2">Issuers</th>
                <th className="px-3 py-2">Cheapest</th>
                <th className="px-3 py-2">Most expensive</th>
                <th className="px-3 py-2">Spread</th>
                <th className="px-3 py-2">24h volume</th>
                <th className="px-3 py-2">Total tokenized</th>
                <th className="px-3 py-2">Watch</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => {
                const lo = cheapest(a.quotes);
                const hi = dearest(a.quotes);
                const spread = spreadPct(a.quotes);
                const watched = watchedIds.has(a.id);
                return (
                  <tr
                    key={a.id}
                    onClick={() => setSelectedId(a.id)}
                    className={`cursor-pointer border-b border-white/[0.07] hover:bg-white/[0.04] ${selectedId === a.id ? "bg-[#e66c27]/10" : ""}`}
                  >
                    <td className="px-3 py-3">
                      <strong className="font-mono">{a.symbol}</strong>
                      <span className="block text-xs text-[#8294a8]">{a.name} · {a.type}</span>
                    </td>
                    <td className="px-3 py-3 font-mono">{a.quotes.length}</td>
                    <td className="px-3 py-3 font-mono">{fmtUsd(lo.price)} <span className="block font-sans text-xs text-[#8294a8]">{lo.issuer}</span></td>
                    <td className="px-3 py-3 font-mono">{fmtUsd(hi.price)} <span className="block font-sans text-xs text-[#8294a8]">{hi.issuer}</span></td>
                    <td className={`px-3 py-3 font-mono font-bold ${spread >= 2 ? "text-[#e66c27]" : "text-[#8bb1ac]"}`}>
                      {spread.toFixed(2)}%
                    </td>
                    <td className="px-3 py-3 font-mono">{fmtCompactUsd(totalVolume24h(a))}</td>
                    <td className="px-3 py-3 font-mono">{fmtCompactUsd(totalTokenized(a))}</td>
                    <td className="px-3 py-3">
                      <button
                        aria-label={watched ? `Unwatch ${a.symbol}` : `Watch ${a.symbol}`}
                        onClick={(e) => { e.stopPropagation(); toggleWatch(a.id); }}
                        className="rounded p-1 hover:bg-white/10"
                      >
                        <Star className={`size-4 ${watched ? "fill-[#e66c27] text-[#e66c27]" : "text-[#8294a8]"}`} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && !loading && (
                <tr><td colSpan={8} className="px-3 py-6 text-center text-[#8294a8]">No assets match that search.</td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Issuer comparison + chart */}
      {selected && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-mono text-2xl font-bold tracking-tight">
              {selected.symbol} <span className="text-[#8294a8]">· {selected.name}</span>
            </h2>
            <div className="flex items-center gap-2">
              <Button variant={selectedWatch ? "default" : "outline"} size="sm" onClick={() => toggleWatch(selected.id)} className={selectedWatch ? "" : "border-white/15 bg-transparent text-[#c7d0dc] hover:bg-white/10 hover:text-white"}>
                {selectedWatch ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                {selectedWatch ? "Watching" : "Watch this asset"}
              </Button>
              {selectedWatch && (
                <label className="flex items-center gap-2 text-sm text-[#c7d0dc]">
                  <Bell className="size-4 text-[#e8ae7e]" /> Alert at
                  <Input
                    type="number"
                    min={0.1}
                    max={25}
                    step={0.1}
                    value={selectedWatch.thresholdPct}
                    onChange={(e) => setThreshold(selected.id, parseFloat(e.target.value))}
                    className="w-20 border-white/15 bg-white/[0.05] text-[#f2ede3]"
                  />
                  %
                </label>
              )}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Issuer comparison</CardTitle>
                <CardDescription>Every issuer’s version of {selected.symbol}, priced side by side.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {[...selected.quotes].sort((a, b) => a.price - b.price).map((q) => {
                  const lo = cheapest(selected.quotes).price;
                  const over = ((q.price - lo) / lo) * 100;
                  return (
                    <div key={`${q.issuer}-${q.token}`} className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm">
                      <div>
                        <strong>{q.issuer}</strong>
                        <span className="block text-xs text-[#8294a8]">{q.token} · {q.network}</span>
                      </div>
                      <div className="text-right">
                        <strong className="font-mono">{fmtUsd(q.price)}</strong>
                        <span className={`block text-xs ${over === 0 ? "text-[#8bb1ac]" : "text-[#8294a8]"}`}>
                          {over === 0 ? "cheapest" : `+${over.toFixed(2)}% vs cheapest`}
                        </span>
                      </div>
                      <div className="hidden text-right text-xs text-[#8294a8] sm:block">
                        24h vol {fmtCompactUsd(q.volume24h)}
                        <span className="block">Tokenized {fmtCompactUsd(q.totalTokenized)}</span>
                      </div>
                    </div>
                  );
                })}
                <p className="text-xs text-[#8294a8]">
                  Best buy: <strong className="text-[#8bb1ac]">{cheapest(selected.quotes).issuer}</strong> at {fmtUsd(cheapest(selected.quotes).price)} —{" "}
                  you’d save {fmtUsd(dearest(selected.quotes).price - cheapest(selected.quotes).price)} per unit
                  vs the most expensive issuer ({dearest(selected.quotes).issuer}).
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><ChartLine className="size-5 text-[#e66c27]" /> Gap chart — 14 days</CardTitle>
                <CardDescription>
                  {data?.source === "demo"
                    ? "Demo spread history (sample data) — the shape of the gap over time."
                    : liveChart?.note || "Live 14-day price move for this asset."}
                </CardDescription>
              </CardHeader>
              <CardContent className="text-[#e8ae7e]">
                {data?.source === "demo" ? (
                  <GapChart points={selected.gapHistory} label="Spread" />
                ) : liveChart && liveChart.points.length > 1 ? (
                  <GapChart points={liveChart.points} label="Price move" />
                ) : (
                  <p className="text-sm text-[#8294a8]">
                    {liveChart?.note || "Loading chart…"} Current spread:{" "}
                    <strong className="text-[#e66c27]">{spreadPct(selected.quotes).toFixed(2)}%</strong>
                  </p>
                )}
                <p className="mt-3 text-xs text-[#8294a8]">
                  How to read it: a widening gap means the same asset is drifting apart
                  across issuers — that’s the arbitrage window StockSplit watches for.
                  Data by CoinGecko API.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>
      )}

      <footer className="border-t border-white/10 pt-4 text-xs text-[#8294a8]">
        <p>
          StockSplit is a CoinGecko Long Tail hackathon entry (Analytics primary, Trading secondary).
          It is <strong className="text-[#c7d0dc]">not</strong> submitted to the Solana Perps hackathon. Prices shown are the
          aggregated onchain tokenized market from the CoinGecko API — not the underlying
          stock/commodity spot price, and not investment advice. Data by CoinGecko API.
        </p>
      </footer>
    </main>
    </div>
  );
}
