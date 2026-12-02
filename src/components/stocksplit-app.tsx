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
    return <p className="text-sm text-zinc-500">{label}</p>;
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
      <p className="mt-1 flex items-center gap-1 text-sm">
        {up ? <ArrowUpRight className="size-4 text-emerald-600" /> : <ArrowDownRight className="size-4 text-red-600" />}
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
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      <Link href="/" className="flex items-center gap-1 text-sm text-zinc-500 hover:underline">
        <ArrowLeft className="size-4" /> Back to home
      </Link>

      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-zinc-900 px-3 py-1 text-xs font-medium text-white dark:bg-white dark:text-zinc-900">
            StockSplit
          </span>
          <span className="rounded-full border px-3 py-1 text-xs font-medium">
            CoinGecko Long Tail — Analytics · Trading
          </span>
          {data && data.source === "live" ? (
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-800">
              ● Live — CoinGecko API
            </span>
          ) : (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
              ● Demo data — sample prices, not live
            </span>
          )}
        </div>
        <h1 className="text-3xl font-bold sm:text-4xl">Same stock. Different issuer. Different price.</h1>
        <p className="max-w-2xl text-zinc-600 dark:text-zinc-400">
          Tokenized stocks, ETFs and gold on Solana, side by side by issuer.
          StockSplit finds the misprice — the gap between the cheapest and the
          most expensive version of the same asset — and alerts you when it
          gets wide enough to matter.
        </p>
        {data && <p className="text-xs text-zinc-500">{data.sourceNote}</p>}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={refreshing}>
            <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh prices
          </Button>
          <span className="self-center text-xs text-zinc-500">
            {data ? `Updated ${new Date(data.fetchedAt).toLocaleTimeString()}` : ""}
          </span>
        </div>
      </header>

      {loading && <p className="text-sm text-zinc-500">Loading tokenized assets…</p>}
      {error && (
        <Card>
          <CardContent className="pt-6 text-sm text-red-600">Couldn’t load data: {error}</CardContent>
        </Card>
      )}

      {stats && (
        <section className="grid grid-cols-3 gap-3">
          <Card>
            <CardHeader><CardTitle className="text-sm">Assets tracked</CardTitle></CardHeader>
            <CardContent><p className="text-2xl font-bold">{stats.count}</p></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-sm">Average spread</CardTitle></CardHeader>
            <CardContent><p className="text-2xl font-bold">{stats.avg.toFixed(2)}%</p></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-sm">Biggest gap</CardTitle></CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{spreadPct(stats.biggest.quotes).toFixed(2)}%</p>
              <p className="text-xs text-zinc-500">{stats.biggest.symbol} · {stats.biggest.name}</p>
            </CardContent>
          </Card>
        </section>
      )}

      {alerts.length > 0 && (
        <Card className="border-amber-300 bg-amber-50 dark:bg-amber-950/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BellRing className="size-5 text-amber-600" /> {alerts.length} misprice alert{alerts.length > 1 ? "s" : ""} firing
            </CardTitle>
            <CardDescription>Watched assets whose spread is at or above your threshold.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {alerts.map(({ asset, threshold, spread }) => (
              <button
                key={asset.id}
                onClick={() => setSelectedId(asset.id)}
                className="flex items-center justify-between rounded-lg border bg-white px-3 py-2 text-left text-sm hover:bg-zinc-50 dark:bg-zinc-900"
              >
                <span><strong>{asset.symbol}</strong> · {asset.name}</span>
                <span>spread <strong>{spread.toFixed(2)}%</strong> ≥ {threshold}%</span>
              </button>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search AAPL, Tesla, gold…"
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          {(["All", "Stock", "ETF", "Commodity", "Pre-IPO"] as const).map((t) => (
            <Button
              key={t}
              size="sm"
              variant={typeFilter === t ? "default" : "outline"}
              onClick={() => setTypeFilter(t)}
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
              <tr className="border-b text-xs text-zinc-500">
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
                    className={`cursor-pointer border-b hover:bg-zinc-50 dark:hover:bg-zinc-900 ${selectedId === a.id ? "bg-zinc-100 dark:bg-zinc-900" : ""}`}
                  >
                    <td className="px-3 py-3">
                      <strong>{a.symbol}</strong>
                      <span className="block text-xs text-zinc-500">{a.name} · {a.type}</span>
                    </td>
                    <td className="px-3 py-3">{a.quotes.length}</td>
                    <td className="px-3 py-3">{fmtUsd(lo.price)} <span className="block text-xs text-zinc-500">{lo.issuer}</span></td>
                    <td className="px-3 py-3">{fmtUsd(hi.price)} <span className="block text-xs text-zinc-500">{hi.issuer}</span></td>
                    <td className={`px-3 py-3 font-bold ${spread >= 2 ? "text-amber-600" : "text-emerald-700"}`}>
                      {spread.toFixed(2)}%
                    </td>
                    <td className="px-3 py-3">{fmtCompactUsd(totalVolume24h(a))}</td>
                    <td className="px-3 py-3">{fmtCompactUsd(totalTokenized(a))}</td>
                    <td className="px-3 py-3">
                      <button
                        aria-label={watched ? `Unwatch ${a.symbol}` : `Watch ${a.symbol}`}
                        onClick={(e) => { e.stopPropagation(); toggleWatch(a.id); }}
                        className="rounded p-1 hover:bg-zinc-200 dark:hover:bg-zinc-800"
                      >
                        <Star className={`size-4 ${watched ? "fill-amber-400 text-amber-400" : "text-zinc-400"}`} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && !loading && (
                <tr><td colSpan={8} className="px-3 py-6 text-center text-zinc-500">No assets match that search.</td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Issuer comparison + chart */}
      {selected && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-bold">
              {selected.symbol} · {selected.name}
            </h2>
            <div className="flex items-center gap-2">
              <Button variant={selectedWatch ? "default" : "outline"} size="sm" onClick={() => toggleWatch(selected.id)}>
                {selectedWatch ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                {selectedWatch ? "Watching" : "Watch this asset"}
              </Button>
              {selectedWatch && (
                <label className="flex items-center gap-2 text-sm">
                  <Bell className="size-4" /> Alert at
                  <Input
                    type="number"
                    min={0.1}
                    max={25}
                    step={0.1}
                    value={selectedWatch.thresholdPct}
                    onChange={(e) => setThreshold(selected.id, parseFloat(e.target.value))}
                    className="w-20"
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
                    <div key={`${q.issuer}-${q.token}`} className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm">
                      <div>
                        <strong>{q.issuer}</strong>
                        <span className="block text-xs text-zinc-500">{q.token} · {q.network}</span>
                      </div>
                      <div className="text-right">
                        <strong>{fmtUsd(q.price)}</strong>
                        <span className={`block text-xs ${over === 0 ? "text-emerald-600" : "text-zinc-500"}`}>
                          {over === 0 ? "cheapest" : `+${over.toFixed(2)}% vs cheapest`}
                        </span>
                      </div>
                      <div className="hidden text-right text-xs text-zinc-500 sm:block">
                        24h vol {fmtCompactUsd(q.volume24h)}
                        <span className="block">Tokenized {fmtCompactUsd(q.totalTokenized)}</span>
                      </div>
                    </div>
                  );
                })}
                <p className="text-xs text-zinc-500">
                  Best buy: <strong>{cheapest(selected.quotes).issuer}</strong> at {fmtUsd(cheapest(selected.quotes).price)} —{" "}
                  you’d save {fmtUsd(dearest(selected.quotes).price - cheapest(selected.quotes).price)} per unit
                  vs the most expensive issuer ({dearest(selected.quotes).issuer}).
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><ChartLine className="size-5" /> Gap chart — 14 days</CardTitle>
                <CardDescription>
                  {data?.source === "demo"
                    ? "Demo spread history (sample data) — the shape of the gap over time."
                    : liveChart?.note || "Live 14-day price move for this asset."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data?.source === "demo" ? (
                  <GapChart points={selected.gapHistory} label="Spread" />
                ) : liveChart && liveChart.points.length > 1 ? (
                  <GapChart points={liveChart.points} label="Price move" />
                ) : (
                  <p className="text-sm text-zinc-500">
                    {liveChart?.note || "Loading chart…"} Current spread:{" "}
                    <strong>{spreadPct(selected.quotes).toFixed(2)}%</strong>
                  </p>
                )}
                <p className="mt-3 text-xs text-zinc-500">
                  How to read it: a widening gap means the same asset is drifting apart
                  across issuers — that’s the arbitrage window StockSplit watches for.
                  Data by CoinGecko API.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>
      )}

      <footer className="border-t pt-4 text-xs text-zinc-500">
        <p>
          StockSplit is a CoinGecko Long Tail hackathon entry (Analytics primary, Trading secondary).
          It is <strong>not</strong> submitted to the Solana Perps hackathon. Prices shown are the
          aggregated onchain tokenized market from the CoinGecko API — not the underlying
          stock/commodity spot price, and not investment advice. Data by CoinGecko API.
        </p>
      </footer>
    </main>
  );
}
