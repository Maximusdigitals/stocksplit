// StockSplit — the main screen (Client Component).
// Fetches from our own /api/rwas route handler (which talks to CoinGecko
// server-side, or returns clearly-labelled demo data when no key is set).
// Mobile-first: on phones the table becomes a stacked card list, filters
// scroll horizontally, and every touch target is at least 44px.
// Fonts: Space Grotesk headlines, Inter body, IBM Plex Mono numbers —
// loaded from Google Fonts at runtime (see layout.tsx). Never serif.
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
const ALL_TYPES: AssetType[] = ["Stock", "ETF", "Commodity", "Pre-IPO"];

/** Gap chart with real axes: gridlines + % labels on the left,
 * day labels along the bottom, first/last values marked. The viewBox
 * is 360 wide so labels stay legible at phone width (they render ~1:1
 * at 390px instead of shrinking to 7px). */
function GapChart({ points, label }: { points: number[]; label: string }) {
  if (points.length < 2) {
    return <p className="text-sm text-[#a9b8c9]">{label}</p>;
  }
  const w = 360;
  const h = 180;
  const padL = 40;
  const padR = 12;
  const padT = 14;
  const padB = 24;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const x = (i: number) => padL + (i / (points.length - 1)) * plotW;
  const y = (v: number) => padT + (1 - (v - min) / span) * plotH;
  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p).toFixed(1)}`).join(" ");
  const area = `${line} L${x(points.length - 1).toFixed(1)},${padT + plotH} L${x(0).toFixed(1)},${padT + plotH} Z`;
  const first = points[0];
  const last = points[points.length - 1];
  const up = last >= first;
  const mid = (min + max) / 2;
  const midIdx = Math.floor(points.length / 2);
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label={label}>
        {[min, mid, max].map((v) => (
          <g key={v}>
            <line x1={padL} x2={w - padR} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
            <text x={padL - 6} y={y(v) + 3.5} textAnchor="end" fontSize="10" fill="#a9b8c9" fontFamily="IBM Plex Mono, monospace">
              {`${v.toFixed(1)}%`}
            </text>
          </g>
        ))}
        <path d={area} fill="#e66c27" opacity={0.16} />
        <path d={line} fill="none" stroke="#e66c27" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(0)} cy={y(first)} r="3.5" fill="#e8ae7e" />
        <circle cx={x(points.length - 1)} cy={y(last)} r="4" fill="#e66c27" stroke="#081120" strokeWidth="1.5" />
        <text x={x(points.length - 1)} y={y(last) - 8} textAnchor="end" fontSize="11" fontWeight="700" fill="#e8ae7e" fontFamily="IBM Plex Mono, monospace">
          {`${last.toFixed(2)}%`}
        </text>
        {[
          [0, "Day 1"],
          [midIdx, "Day 7"],
          [points.length - 1, "Day 14"],
        ].map(([i, t]) => (
          <text key={t} x={x(i as number)} y={h - 8} textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"} fontSize="10" fill="#a9b8c9" fontFamily="IBM Plex Mono, monospace">
            {t}
          </text>
        ))}
      </svg>
      <p className="mt-2 flex items-center gap-1.5 text-sm text-[#c7d0dc]">
        {up ? <ArrowUpRight className="size-4 shrink-0 text-[#8bb1ac]" /> : <ArrowDownRight className="size-4 shrink-0 text-[#e66c27]" />}
        <span>
          {`${label}: ${first.toFixed(2)}% → ${last.toFixed(2)}% over 14 days`}
        </span>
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

  // "Pre-IPO" only exists as a filter when an asset of that type exists —
  // the demo set has none, so showing the pill promises a list that is empty.
  const visibleTypes = useMemo(() => {
    if (!data) return ALL_TYPES;
    const present = new Set(data.assets.map((a) => a.type));
    return ALL_TYPES.filter((t) => t === "Pre-IPO" ? present.has("Pre-IPO") : true);
  }, [data]);

  const stats = useMemo(() => {
    if (!data || data.assets.length === 0) return null;
    const spreads = data.assets.map((a) => spreadPct(a.quotes));
    const sorted = [...spreads].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    const biggest = data.assets.reduce((best, a) =>
      spreadPct(a.quotes) > spreadPct(best.quotes) ? a : best,
    );
    const byType = (t: AssetType) => data.assets.filter((a) => a.type === t).length;
    const typeLine = [
      byType("Stock") ? `${byType("Stock")} stocks` : null,
      byType("ETF") ? `${byType("ETF")} ETF${byType("ETF") > 1 ? "s" : ""}` : null,
      byType("Commodity") ? `${byType("Commodity")} commodity` : null,
      byType("Pre-IPO") ? `${byType("Pre-IPO")} pre-IPO` : null,
    ].filter(Boolean).join(" · ");
    return {
      count: data.assets.length,
      typeLine,
      avg: spreads.reduce((s, v) => s + v, 0) / spreads.length,
      median,
      range: `${Math.min(...spreads).toFixed(2)}–${Math.max(...spreads).toFixed(2)}%`,
      biggest,
      biggestSave: fmtUsd(dearest(biggest.quotes).price - cheapest(biggest.quotes).price),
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
    <div className="dark ss-dark min-h-screen bg-[#081120] font-sans text-[#f2ede3]">
      {/* Same nav as the landing page — wordmark, Home, Radar. */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#081120]/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex min-h-11 items-center font-display text-base font-bold tracking-[0.18em] text-[#f2ede3]">
            STOCK<span className="text-[#e66c27]">/</span>SPLIT
          </Link>
          <nav className="flex items-center gap-2 sm:gap-5">
            <Link
              href="/"
              className="hidden font-mono text-[11px] uppercase tracking-[0.18em] text-[#a9b8c9] hover:text-[#f2ede3] sm:block"
            >
              Home
            </Link>
            <span className="hidden rounded-full border border-[#e66c27]/50 bg-[#e66c27]/15 px-3 py-1.5 text-xs font-bold text-[#e8ae7e] md:block">
              Radar
            </span>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-4 text-sm font-semibold text-[#f2ede3] hover:bg-white/10"
            >
              <ArrowLeft className="size-4" /> Home
            </Link>
          </nav>
        </div>
      </header>

    <main className="ss-app-bg mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-6 sm:gap-6 sm:px-6 sm:py-8">
      {/* Header band — same Kyoto dusk hero as the landing page,
          with a Low tide strip along the bottom edge. */}
      <header className="ss-hero overflow-hidden rounded-2xl">
        <div className="flex flex-col gap-3 px-5 py-6 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">
            StockSplit
          </span>
          <span className="rounded-full border border-white/25 px-3 py-1.5 text-xs font-medium text-white/90">
            CoinGecko Long Tail — Analytics · Trading
          </span>
          {data && data.source === "live" ? (
            <span className="rounded-full bg-[#8bb1ac] px-3 py-1.5 text-xs font-bold text-[#0a1a24]">
              ● Live — CoinGecko API
            </span>
          ) : (
            <span className="rounded-full bg-[#e66c27] px-3 py-1.5 text-xs font-bold text-white">
              ● Demo data — sample prices, not live
            </span>
          )}
        </div>
        <h1 className="font-display text-[1.7rem] font-bold leading-[1.05] tracking-tight text-white sm:text-4xl">Same stock. Different issuer. <span className="ss-grad-text">Different price.</span></h1>
        <p className="max-w-2xl text-base leading-relaxed text-[#d7e2e0]">
          Tokenized stocks, ETFs and gold on Solana, side by side by issuer.
          StockSplit finds the misprice — the gap between the cheapest and the
          most expensive version of the same asset — and alerts you when it
          gets wide enough to matter.
        </p>
        {data && <p className="text-sm text-white/80">{data.sourceNote}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="lg" onClick={() => void load()} disabled={refreshing} className="min-h-12 border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white">
            <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh prices
          </Button>
          <span className="self-center font-mono text-sm text-white/80">
            {data ? `Updated ${new Date(data.fetchedAt).toLocaleTimeString()}` : ""}
          </span>
        </div>
        </div>
        <div className="ss-tide h-1.5 w-full" aria-hidden="true" />
      </header>

      {loading && !data && (
        <div className="flex flex-col gap-4" aria-live="polite">
          <div className="ss-panel h-24 animate-pulse" />
          <div className="ss-panel h-12 animate-pulse" />
          <div className="ss-panel h-64 animate-pulse" />
          <p className="text-sm text-[#a9b8c9]">Loading tokenized assets…</p>
        </div>
      )}
      {error && (
        <Card>
          <CardContent className="pt-6 text-sm text-[#e66c27]">Couldn’t load data: {error}</CardContent>
        </Card>
      )}

      {stats && (
        <section className="grid grid-cols-3 gap-2 sm:gap-3" aria-label="Summary">
          <div className="ss-panel flex min-w-0 flex-col gap-1 p-3 sm:p-4">
            <p className="ss-eyebrow leading-snug text-[#a9b8c9]"><span className="sm:hidden">Assets</span><span className="hidden sm:inline">Assets tracked</span></p>
            <p className="font-mono text-2xl font-bold leading-none sm:text-3xl">{stats.count}</p>
            <p className="text-[11px] leading-snug text-[#a9b8c9] sm:text-xs">{stats.typeLine}</p>
          </div>
          <div className="ss-panel flex min-w-0 flex-col gap-1 p-3 sm:p-4">
            <p className="ss-eyebrow leading-snug text-[#a9b8c9]"><span className="sm:hidden">Avg spread</span><span className="hidden sm:inline">Average spread</span></p>
            <p className="font-mono text-2xl font-bold leading-none text-[#8bb1ac] sm:text-3xl">{stats.avg.toFixed(2)}%</p>
            <p className="text-[11px] leading-snug text-[#a9b8c9] sm:text-xs">{`median ${stats.median.toFixed(2)}% · ${stats.range}`}</p>
          </div>
          <div className="ss-panel flex min-w-0 flex-col gap-1 border-[#e66c27]/40 p-3 sm:p-4">
            <p className="ss-eyebrow leading-snug text-[#e8ae7e]"><span className="sm:hidden">Biggest gap</span><span className="hidden sm:inline">Biggest gap</span></p>
            <p className="font-mono text-2xl font-bold leading-none text-[#e66c27] sm:text-3xl">{spreadPct(stats.biggest.quotes).toFixed(2)}%</p>
            <p className="text-[11px] leading-snug text-[#a9b8c9] sm:text-xs">{`${stats.biggest.symbol} · save ${stats.biggestSave} / unit`}</p>
          </div>
        </section>
      )}

      {alerts.length > 0 && (
        <Card className="border-[#e66c27]/50 bg-[#e66c27]/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display text-base text-[#e8ae7e]">
              <BellRing className="size-5 text-[#e66c27]" /> {`${alerts.length} misprice alert${alerts.length > 1 ? "s" : ""} firing`}
            </CardTitle>
            <CardDescription className="text-sm text-[#c7d0dc]">Watched assets whose spread is at or above your threshold.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {alerts.map(({ asset, threshold, spread }) => (
              <button
                key={asset.id}
                onClick={() => setSelectedId(asset.id)}
                className="flex min-h-11 items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 text-left text-sm hover:bg-white/10"
              >
                <span><strong>{asset.symbol}</strong>{` · ${asset.name}`}</span>
                <span className="shrink-0">{`spread `}<strong className="font-mono text-[#e66c27]">{spread.toFixed(2)}%</strong>{` ≥ ${threshold}%`}</span>
              </button>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Filters — search full-width, pills scroll horizontally on phones */}
      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#a9b8c9]" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search AAPL, Tesla, gold…"
            className="h-12 border-white/15 bg-white/[0.05] pl-10 text-base text-[#f2ede3] placeholder:text-[#a9b8c9]"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden" role="group" aria-label="Filter by asset type">
          <Button
            key="All"
            size="lg"
            variant={typeFilter === "All" ? "default" : "outline"}
            onClick={() => setTypeFilter("All")}
            className={`h-11 shrink-0 px-4 ${typeFilter === "All" ? "" : "border-white/15 bg-transparent text-[#c7d0dc] hover:bg-white/10 hover:text-white"}`}
          >
            All
          </Button>
          {visibleTypes.map((t) => (
            <Button
              key={t}
              size="lg"
              variant={typeFilter === t ? "default" : "outline"}
              onClick={() => setTypeFilter(t)}
              className={`h-11 shrink-0 px-4 ${typeFilter === t ? "" : "border-white/15 bg-transparent text-[#c7d0dc] hover:bg-white/10 hover:text-white"}`}
            >
              {t}
            </Button>
          ))}
        </div>
      </div>

      {/* Assets — stacked cards on phones, table on desktop */}
      <div className="flex flex-col gap-3 sm:hidden" aria-label="Tokenized assets">
        {filtered.map((a) => {
          const lo = cheapest(a.quotes);
          const hi = dearest(a.quotes);
          const spread = spreadPct(a.quotes);
          const watched = watchedIds.has(a.id);
          const isSelected = selectedId === a.id;
          return (
            <article
              key={a.id}
              onClick={() => setSelectedId(a.id)}
              className={`ss-panel cursor-pointer p-4 ${isSelected ? "ring-2 ring-[#e66c27]/60" : ""}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-lg font-bold leading-tight">{a.symbol}</p>
                  <p className="truncate text-sm text-[#a9b8c9]">{`${a.name} · ${a.type}`}</p>
                </div>
                <button
                  aria-label={watched ? `Unwatch ${a.symbol}` : `Watch ${a.symbol}`}
                  onClick={(e) => { e.stopPropagation(); toggleWatch(a.id); }}
                  className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] active:bg-white/15"
                >
                  <Star className={`size-5 ${watched ? "fill-[#e66c27] text-[#e66c27]" : "text-[#a9b8c9]"}`} />
                </button>
              </div>
              <div className="mt-3 flex items-end justify-between gap-3 border-t border-white/10 pt-3">
                <div>
                  <p className="ss-eyebrow text-[#a9b8c9]">Cheapest</p>
                  <p className="font-mono text-base font-bold">{fmtUsd(lo.price)}</p>
                  <p className="text-xs text-[#a9b8c9]">{lo.issuer}</p>
                </div>
                <div className="text-right">
                  <p className="ss-eyebrow text-[#a9b8c9]">Most expensive</p>
                  <p className="font-mono text-base font-bold">{fmtUsd(hi.price)}</p>
                  <p className="text-xs text-[#a9b8c9]">{hi.issuer}</p>
                </div>
                <div className="text-right">
                  <p className="ss-eyebrow text-[#a9b8c9]">Spread</p>
                  <p className={`font-mono text-xl font-bold ${spread >= 2 ? "text-[#e66c27]" : "text-[#8bb1ac]"}`}>{spread.toFixed(2)}%</p>
                  <p className="text-xs text-[#a9b8c9]">{`${a.quotes.length} issuers`}</p>
                </div>
              </div>
              <p className="mt-2 font-mono text-xs text-[#a9b8c9]">{`24h vol ${fmtCompactUsd(totalVolume24h(a))} · tokenized ${fmtCompactUsd(totalTokenized(a))}`}</p>
            </article>
          );
        })}
        {filtered.length === 0 && !loading && (
          <p className="py-6 text-center text-sm text-[#a9b8c9]">No assets match that search.</p>
        )}
      </div>

      <Card className="hidden sm:block">
        <CardHeader>
          <CardTitle className="font-display">Tokenized assets by issuer</CardTitle>
          <CardDescription className="text-sm text-[#c7d0dc]">
            Tap a row to compare issuers and see the gap chart. Spread = (most expensive − cheapest) ÷ cheapest.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto px-0 sm:px-6">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 font-mono text-[11px] uppercase tracking-[0.14em] text-[#a9b8c9]">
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
                      <span className="block text-xs text-[#a9b8c9]">{`${a.name} · ${a.type}`}</span>
                    </td>
                    <td className="px-3 py-3 font-mono">{a.quotes.length}</td>
                    <td className="px-3 py-3 font-mono">{fmtUsd(lo.price)} <span className="block font-sans text-xs text-[#a9b8c9]">{lo.issuer}</span></td>
                    <td className="px-3 py-3 font-mono">{fmtUsd(hi.price)} <span className="block font-sans text-xs text-[#a9b8c9]">{hi.issuer}</span></td>
                    <td className={`px-3 py-3 font-mono font-bold ${spread >= 2 ? "text-[#e66c27]" : "text-[#8bb1ac]"}`}>
                      {spread.toFixed(2)}%
                    </td>
                    <td className="px-3 py-3 font-mono">{fmtCompactUsd(totalVolume24h(a))}</td>
                    <td className="px-3 py-3 font-mono">{fmtCompactUsd(totalTokenized(a))}</td>
                    <td className="px-3 py-3">
                      <button
                        aria-label={watched ? `Unwatch ${a.symbol}` : `Watch ${a.symbol}`}
                        onClick={(e) => { e.stopPropagation(); toggleWatch(a.id); }}
                        className="flex size-11 items-center justify-center rounded-lg hover:bg-white/10"
                      >
                        <Star className={`size-5 ${watched ? "fill-[#e66c27] text-[#e66c27]" : "text-[#a9b8c9]"}`} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && !loading && (
                <tr><td colSpan={8} className="px-3 py-6 text-center text-[#a9b8c9]">No assets match that search.</td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Issuer comparison + chart */}
      {selected && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <h2 className="font-display text-2xl font-bold tracking-tight">
              {selected.symbol} <span className="text-[#a9b8c9]">{`· ${selected.name}`}</span>
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant={selectedWatch ? "default" : "outline"} size="lg" onClick={() => toggleWatch(selected.id)} className={`min-h-11 ${selectedWatch ? "" : "border-white/15 bg-transparent text-[#c7d0dc] hover:bg-white/10 hover:text-white"}`}>
                {selectedWatch ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                {selectedWatch ? "Watching" : "Watch this asset"}
              </Button>
            </div>
          </div>

          {/* Threshold control — always visible once watching, with quick
              chips so it is actually usable on a phone. */}
          {selectedWatch && (
            <div className="ss-panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <label className="flex items-center gap-2 text-sm text-[#c7d0dc]">
                <Bell className="size-4 shrink-0 text-[#e8ae7e]" />
                <span>Alert me when the spread hits</span>
                <Input
                  type="number"
                  min={0.1}
                  max={25}
                  step={0.1}
                  value={selectedWatch.thresholdPct}
                  onChange={(e) => setThreshold(selected.id, parseFloat(e.target.value))}
                  className="h-11 w-24 border-white/15 bg-white/[0.05] text-base text-[#f2ede3]"
                  aria-label="Alert threshold in percent"
                />
                <span>%</span>
              </label>
              <div className="flex gap-2" role="group" aria-label="Quick threshold">
                {[1, 2, 5].map((pct) => (
                  <Button
                    key={pct}
                    size="lg"
                    variant={selectedWatch.thresholdPct === pct ? "default" : "outline"}
                    onClick={() => setThreshold(selected.id, pct)}
                    className={`h-11 min-w-11 px-4 ${selectedWatch.thresholdPct === pct ? "" : "border-white/15 bg-transparent text-[#c7d0dc] hover:bg-white/10 hover:text-white"}`}
                  >
                    {`${pct}%`}
                  </Button>
                ))}
              </div>
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="font-display">Issuer comparison</CardTitle>
                <CardDescription className="text-sm text-[#c7d0dc]">{`Every issuer’s version of ${selected.symbol}, priced side by side.`}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {[...selected.quotes].sort((a, b) => a.price - b.price).map((q) => {
                  const lo = cheapest(selected.quotes).price;
                  const over = ((q.price - lo) / lo) * 100;
                  return (
                    <div key={`${q.issuer}-${q.token}`} className="flex flex-col gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:py-2">
                      <div className="flex items-center justify-between gap-3 sm:block">
                        <div>
                          <strong>{q.issuer}</strong>
                          <span className="block text-xs text-[#a9b8c9]">{`${q.token} · ${q.network}`}</span>
                        </div>
                        <div className="text-right sm:hidden">
                          <strong className="font-mono">{fmtUsd(q.price)}</strong>
                          <span className={`block text-xs ${over === 0 ? "text-[#8bb1ac]" : "text-[#a9b8c9]"}`}>
                            {over === 0 ? "cheapest" : `+${over.toFixed(2)}% vs cheapest`}
                          </span>
                        </div>
                      </div>
                      <div className="hidden text-right sm:block">
                        <strong className="font-mono">{fmtUsd(q.price)}</strong>
                        <span className={`block text-xs ${over === 0 ? "text-[#8bb1ac]" : "text-[#a9b8c9]"}`}>
                          {over === 0 ? "cheapest" : `+${over.toFixed(2)}% vs cheapest`}
                        </span>
                      </div>
                      <div className="font-mono text-xs text-[#a9b8c9] sm:text-right">
                        {`24h vol ${fmtCompactUsd(q.volume24h)} · tokenized ${fmtCompactUsd(q.totalTokenized)}`}
                      </div>
                    </div>
                  );
                })}
                <p className="text-sm leading-relaxed text-[#c7d0dc]">
                  {`Best buy: ${cheapest(selected.quotes).issuer} at ${fmtUsd(cheapest(selected.quotes).price)} — you’d save ${fmtUsd(dearest(selected.quotes).price - cheapest(selected.quotes).price)} per unit vs the most expensive issuer (${dearest(selected.quotes).issuer}).`}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 font-display"><ChartLine className="size-5 shrink-0 text-[#e66c27]" /> Gap chart — 14 days</CardTitle>
                <CardDescription className="text-sm text-[#c7d0dc]">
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
                  <p className="text-sm text-[#a9b8c9]">
                    {liveChart?.note || "Loading chart…"} {`Current spread: `}
                    <strong className="font-mono text-[#e66c27]">{spreadPct(selected.quotes).toFixed(2)}%</strong>
                  </p>
                )}
                <p className="mt-3 text-sm leading-relaxed text-[#a9b8c9]">
                  How to read it: a widening gap means the same asset is drifting apart
                  across issuers — that’s the arbitrage window StockSplit watches for.
                  Data by CoinGecko API.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>
      )}

      <footer className="border-t border-white/10 pt-4 text-sm leading-relaxed text-[#a9b8c9]">
        <p>
          StockSplit is a CoinGecko Long Tail hackathon entry (Analytics primary, Trading secondary).
          It is <strong className="text-[#f2ede3]">not</strong> submitted to the Solana Perps hackathon. Prices shown are the
          aggregated onchain tokenized market from the CoinGecko API — not the underlying
          stock/commodity spot price, and not investment advice. Data by CoinGecko API.
        </p>
      </footer>
    </main>
    </div>
  );
}
