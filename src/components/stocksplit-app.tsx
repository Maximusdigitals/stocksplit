// StockSplit — the main screen (Client Component).
// Data sources, in order (see load()): the build-time snapshot
// public/rwas.json (scripts/fetch-rwas.mjs — the only live source on
// GitHub Pages, which has no server), our own /api/rwas route handler
// (which talks to CoinGecko server-side, or returns clearly-labelled
// demo data when no key is set), then the demo data in the bundle.
// Mercury (2026-12-02): onyx ground, ivory ink, one cobalt signal.
// Cards are lifted paper-2, 12px radius, separated by value lift, not
// borders. Cobalt budget per view: the primary action (Watching),
// the widest-gap figure, the firing-alert field, the watched star.
// Selected states are lift + words, not colour. Controls are pills;
// filter/threshold chips show selection by lift, never by cobalt.
// Motion (motion.tsx): readings count up as they enter, asset cards
// enter in a staggered wave, the detail chart draws as you scroll to
// it, firing alerts animate in. Mobile-first: on phones the table
// becomes a stacked card list, filters scroll horizontally, every
// touch target is at least 44px.
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Drawer } from "vaul";
import { Command } from "cmdk";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Bell,
  BellRing,
  ChartLine,
  Eye,
  EyeOff,
  RefreshCw,
  Scale,
  Search,
  Star,
  X,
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
import { GapChart } from "@/components/gap-chart";
import {
  cheapest,
  dearest,
  DEMO_DATA,
  EMPTY_DATA,
  fmtCompactUsd,
  fmtUsd,
  ONE_DATA,
  spreadPct,
  totalTokenized,
  totalVolume24h,
  WORST_CASE_DATA,
  type AssetType,
  type RwaAsset,
  type StockSplitData,
} from "@/lib/stocksplit";
import { loadWatchlist, saveWatchlist, type WatchItem } from "@/lib/watchlist";
import {
  loadAlertHistory,
  recordAlertFiring,
  type AlertHistoryEntry,
} from "@/lib/alert-history";

// Base path under GitHub Pages (/stocksplit); empty on a root deploy.
// NEXT_PUBLIC_BASE_PATH is set to /stocksplit by the Pages deploy workflow.
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const DEFAULT_THRESHOLD = 2;
const ALL_TYPES: AssetType[] = ["Stock", "ETF", "Commodity", "Pre-IPO"];

// Break-ui data modes (dev-only): ?data=worst | empty | one swaps the
// fetched data for a fixture at the data boundary (the same boundary
// the demo data enters through). The toggle renders only when the page
// was loaded with a ?data= param — it never ships to a plain visit.
type DataMode = "demo" | "worst" | "empty" | "one";

// Sort for the radar list: volume keeps the fetched order (the
// default); spread is widest first; 24h change is gainers first
// with undefined last (never treated as 0).
type SortMode = "volume" | "spread" | "change";
const SORT_OPTIONS: { id: SortMode; label: string }[] = [
  { id: "volume", label: "Volume" },
  { id: "spread", label: "Spread" },
  { id: "change", label: "24h change" },
];
const FIXTURES: Record<Exclude<DataMode, "demo">, StockSplitData> = {
  worst: WORST_CASE_DATA,
  empty: EMPTY_DATA,
  one: ONE_DATA,
};

// Try one data source, returning null (never throwing) when it is
// missing, malformed, or the request fails — the caller falls through
// to the next source in line.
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

// 24h change — Mercury has NO green/red: up is ivory text with an
// up arrow, down is muted text with a down arrow, and the figure
// pulses once (scale/opacity, 0.6s) when its value changes. The
// pulse + arrow + ivory/muted IS the signal.
function Change24h({ value }: { value: number | undefined }) {
  if (value === undefined) {
    return <span className="font-outlier text-muted">—</span>;
  }
  const up = value >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      key={value}
      className={`ss-mover-pulse inline-flex items-center gap-0.5 font-outlier font-medium ${up ? "text-ink" : "text-muted"}`}
      aria-label={`24 hour change ${up ? "+" : ""}${value.toFixed(2)} percent`}
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      {`${up ? "+" : ""}${value.toFixed(2)}%`}
    </span>
  );
}

// Best-buy calculator — pure UI math on the quotes: units =
// amount / cheapest price; saved = units × (dearest − cheapest).
// One aggregated quote (the Demo key) means no spread to save on,
// so it honestly shows $0.00 saved and says why.
function BestBuyCalculator({ asset }: { asset: RwaAsset }) {
  const [amount, setAmount] = useState("1000");
  const lo = cheapest(asset.quotes);
  const hi = dearest(asset.quotes);
  const parsed = parseFloat(amount);
  const valid = Number.isFinite(parsed) && parsed >= 1;
  const units = valid ? parsed / lo.price : 0;
  const saved = valid ? units * (hi.price - lo.price) : 0;
  const singleQuote = asset.quotes.length < 2;
  return (
    <div className="flex flex-col gap-2 rounded-card bg-paper-2 px-4 py-3">
      <label className="flex flex-wrap items-center gap-2 text-sm text-ink-2">
        <span>Buy</span>
        <span className="flex items-center rounded-pill border border-rule bg-paper-3">
          <span className="pl-3 font-outlier text-base text-muted" aria-hidden="true">$</span>
          <Input
            type="number"
            min={1}
            step={1}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-label="Amount in dollars"
            className="h-11 w-28 border-0 bg-transparent font-outlier text-base text-ink"
          />
        </span>
        <span>worth</span>
      </label>
      {valid ? (
        <p className="text-sm leading-relaxed text-ink-2">
          {`You'd save `}
          <span className="font-outlier font-medium text-ink">{fmtUsd(saved)}</span>
          {` on ${fmtUsd(parsed)} (${units.toLocaleString("en-US", { maximumFractionDigits: 2 })} units)`}
        </p>
      ) : (
        <p className="text-sm text-muted">Enter $1 or more.</p>
      )}
      {singleQuote && (
        <p className="text-sm leading-relaxed text-muted">
          Per-issuer prices need the Analyst plan — with one aggregated quote there is no spread to save on.
        </p>
      )}
    </div>
  );
}

// Asset detail — issuer comparison + gap chart + watch controls.
// Rendered twice, from one source: inline (desktop, lg+) and inside
// the Vaul bottom sheet (phones, <lg). drawMode "scroll" keeps the
// scrubbed draw for the inline panel; "mount" draws once on open for
// the sheet — a sheet's content scrolls inside itself, so a
// window-scroll trigger would never fire there, and data-reveal would
// strand content below the sheet's fold at opacity 0, so the sheet
// version drops data-reveal entirely. Vaul's own open animation plus
// the mount-draw chart and the mount race bars carry the motion.
function AssetDetail({
  asset,
  watch,
  onToggleWatch,
  onSetThreshold,
  liveChart,
  source,
  drawMode,
  reveal,
}: {
  asset: RwaAsset;
  watch: WatchItem | undefined;
  onToggleWatch: (assetId: string) => void;
  onSetThreshold: (assetId: string, pct: number) => void;
  liveChart: { points: number[]; note: string } | null;
  source: "demo" | "live" | undefined;
  drawMode: "scroll" | "mount";
  reveal: boolean;
}) {
  // Chart source (live only): the detail fetch (/api/rwas?id=, dev
  // server) wins when it landed; otherwise the snapshot's own 14-day
  // series, baked in at build time by scripts/fetch-rwas.mjs. Demo
  // uses the sample spread history. When neither exists the card says
  // so instead of drawing nothing — the note never claims a live
  // chart the data does not have.
  const livePoints =
    liveChart && liveChart.points.length > 1 ? liveChart.points : null;
  const snapshotPoints = asset.gapHistory.length > 1 ? asset.gapHistory : null;
  const chartPoints =
    source === "demo" ? asset.gapHistory : livePoints ?? snapshotPoints;
  const chartNote =
    source === "demo"
      ? "Demo spread history (sample data)."
      : liveChart?.note ||
        asset.chartNote ||
        (chartPoints && chartPoints.length > 1
          ? "Live 14-day price move for this asset."
          : "Live 14-day chart unavailable — showing the table spread instead.");
  return (
    <section className="flex flex-col gap-5" {...(reveal ? { "data-reveal": true } : {})}>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <h2 className="font-display text-2xl font-semibold tracking-[-0.02em]">
          {asset.symbol} <span className="text-muted">{`· ${asset.name}`}</span>
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant={watch ? "default" : "outline"} size="lg" onClick={() => onToggleWatch(asset.id)} data-magnetic data-magnetic-strength="5" className={`min-h-11 rounded-pill ${watch ? "" : "border-rule-2 bg-transparent text-muted hover:bg-paper-2 hover:text-ink"}`}>
            {watch ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
            {watch ? "Watching" : "Watch this asset"}
          </Button>
        </div>
      </div>

      {/* Threshold control — visible once watching, with quick chips
          so it is actually usable on a phone. Chips show selection
          by lift, never by cobalt. */}
      {watch && (
        <div className="flex flex-col gap-4 rounded-card bg-paper-2 p-6 sm:flex-row sm:items-center sm:justify-between" {...(reveal ? { "data-reveal": true } : {})}>
          <label className="flex flex-wrap items-center gap-2 text-sm text-ink-2">
            <Bell className="size-4 shrink-0 text-muted" aria-hidden="true" />
            <span>Alert me when the spread hits</span>
            <Input
              type="number"
              min={0.1}
              max={25}
              step={0.1}
              value={watch.thresholdPct}
              onChange={(e) => onSetThreshold(asset.id, parseFloat(e.target.value))}
              className="h-11 w-24 rounded-pill border-rule bg-paper-3 font-outlier text-base text-ink"
              aria-label="Alert threshold in percent"
            />
            <span>%</span>
          </label>
          <div className="flex gap-2" role="group" aria-label="Quick threshold">
            {[1, 2, 5].map((pct) => (
              <Button
                key={pct}
                size="lg"
                variant="outline"
                onClick={() => onSetThreshold(asset.id, pct)}
                className={`h-11 min-w-11 rounded-pill px-4 ${watch.thresholdPct === pct ? "border-rule-2 bg-paper-3 text-ink" : "border-rule-2 bg-transparent text-muted hover:bg-paper-2 hover:text-ink"}`}
              >
                {`${pct}%`}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Break-ui: an asset with no quotes has no issuer comparison
          and no chart — the map would render nothing and the "Best
          buy" line would throw (cheapest/dearest on an empty array),
          so the whole grid is replaced by the honest note. */}
      {asset.quotes.length === 0 ? (
        <p className="rounded-card bg-paper-2 p-6 text-sm leading-relaxed text-muted">
          {`No issuers yet — ${asset.symbol} has no tokenized version on the radar, so there is no issuer comparison or gap chart for it.`}
        </p>
      ) : (
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Mercury 3: the issuer comparison and the gap chart are
            spotlight surfaces — the cobalt halo follows the pointer
            across each card. Glow is the last child, so it paints
            above the card's bands. */}
        <Card className="ss-spot border-0 shadow-none" data-spot>
          <CardHeader>
            <CardTitle className="font-display">Issuer comparison</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {[...asset.quotes].sort((a, b) => a.price - b.price).map((q) => {
              const lo = cheapest(asset.quotes).price;
              const over = ((q.price - lo) / lo) * 100;
              const isLo = q.price === lo;
              const isHi = q.price === dearest(asset.quotes).price;
              // Anvilry race (ercankeskinx): the bar's length is how
              // much you overpay vs the cheapest — the shortest bar
              // wins. Scaled 15–100% so the cheapest still shows a
              // stub and the dearest runs the full width.
              const maxOver = ((dearest(asset.quotes).price - lo) / lo) * 100 || 1;
              const racePct = 15 + (over / maxOver) * 85;
              return (
                <div key={`${q.issuer}-${q.token}`} className={`flex flex-col gap-2 rounded-card px-4 py-3 text-sm ${isLo ? "bg-paper-3" : "bg-paper-2"}`}>
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <div className="flex items-center justify-between gap-3 sm:block">
                    <div>
                      <strong>{q.issuer}</strong>
                      <span className="block text-xs text-muted">{`${q.token} · ${q.network}`}</span>
                    </div>
                    <div className="text-right sm:hidden">
                      <strong className="font-outlier">{fmtUsd(q.price)}</strong>
                      <span className={`block text-xs ${over === 0 ? "text-ink" : "text-muted"}`}>
                        {over === 0 ? "cheapest" : `+${over.toFixed(2)}% vs cheapest`}
                      </span>
                    </div>
                  </div>
                  <div className="hidden text-right sm:block">
                    <strong className="font-outlier">{fmtUsd(q.price)}</strong>
                    <span className={`block text-xs ${over === 0 ? "text-ink" : "text-muted"}`}>
                      {over === 0 ? "cheapest" : `+${over.toFixed(2)}% vs cheapest`}
                    </span>
                  </div>
                  <div className="font-outlier text-xs text-muted sm:text-right">
                    {`24h vol ${fmtCompactUsd(q.volume24h)} · tokenized ${fmtCompactUsd(q.totalTokenized)}`}
                  </div>
                  </div>
                  <div className="h-1 overflow-hidden rounded-full bg-rule" aria-hidden="true">
                    <div
                      className={`ss-race-bar h-1 rounded-full ${isLo ? "bg-accent" : "bg-ink"}`}
                      style={{ "--w": `${racePct.toFixed(0)}%` } as React.CSSProperties}
                    />
                  </div>
                </div>
              );
            })}
            <p className="text-sm leading-relaxed text-ink-2">
              {`Best buy: ${cheapest(asset.quotes).issuer} at ${fmtUsd(cheapest(asset.quotes).price)}. You’d save `}
              <span className="font-outlier font-medium text-ink">{fmtUsd(dearest(asset.quotes).price - cheapest(asset.quotes).price)}</span>
              {` per unit vs the most expensive issuer (${dearest(asset.quotes).issuer}).`}
            </p>
            <BestBuyCalculator asset={asset} />
          </CardContent>
          <span data-spot-glow aria-hidden="true" />
        </Card>

        <Card className="ss-spot border-0 shadow-none" data-spot>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display"><ChartLine className="size-5 shrink-0 text-muted" aria-hidden="true" /> Gap chart, 14 days</CardTitle>
            <CardDescription className="text-sm text-ink-2">
              {chartNote}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {chartPoints && chartPoints.length > 1 ? (
              <GapChart
                points={chartPoints}
                label={source === "demo" ? "Spread" : "Price move"}
                {...(source === "demo"
                  ? { thresholdPct: watch ? watch.thresholdPct : undefined }
                  : {})}
                drawOnScroll={drawMode === "scroll"}
              />
            ) : (
              <p className="text-sm text-muted">
                {liveChart?.note || asset.chartNote || "Loading chart…"} {`Current spread: `}
                <strong className="font-outlier text-accent">{spreadPct(asset.quotes).toFixed(2)}%</strong>
              </p>
            )}
          </CardContent>
          <span data-spot-glow aria-hidden="true" />
        </Card>
      </div>
      )}
    </section>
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
  // Watchlist persistence lives OUTSIDE the setWatchlist updater
  // (smoothness fix, 2026-12-02): a side effect inside an updater is
  // a code smell, and StrictMode double-invokes updaters. The state
  // update itself is synchronous and cheap; the localStorage write is
  // debounced 200ms, fire-and-forget, and flushed on pagehide /
  // tab-hide so a quick tab-away never loses the tap. The ref mirror
  // is refreshed in an effect — React flushes passive effects before
  // the next discrete event, so a second tap always reads the latest
  // list (the updater form's race safety, without the side effect).
  const watchlistRef = useRef<WatchItem[]>([]);
  useEffect(() => {
    watchlistRef.current = watchlist;
  }, [watchlist]);
  const watchlistTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingWatchlist = useRef<WatchItem[] | null>(null);
  const persistWatchlist = (next: WatchItem[]) => {
    pendingWatchlist.current = next;
    if (watchlistTimer.current) clearTimeout(watchlistTimer.current);
    watchlistTimer.current = setTimeout(() => {
      watchlistTimer.current = null;
      if (pendingWatchlist.current) {
        saveWatchlist(pendingWatchlist.current);
        pendingWatchlist.current = null;
      }
    }, 200);
  };
  useEffect(() => {
    const flush = () => {
      if (pendingWatchlist.current) {
        if (watchlistTimer.current) clearTimeout(watchlistTimer.current);
        saveWatchlist(pendingWatchlist.current);
        pendingWatchlist.current = null;
      }
    };
    const onVis = () => {
      if (document.hidden) flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  const [liveChart, setLiveChart] = useState<{ points: number[]; note: string } | null>(null);
  // Vaul bottom sheet (kevindatas): on phones the asset detail opens
  // as a native sheet instead of pushing the list down; on desktop
  // the inline panel stays. The sheet opens only below lg.
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>("volume");
  const [cmdKOpen, setCmdKOpen] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [alertHistory, setAlertHistory] = useState<AlertHistoryEntry[]>([]);

  // Break-ui data mode (dev-only): the active fixture, the fetched
  // data kept aside so switching back to Demo restores it, and the
  // toggle's visibility (on only if the page loaded with ?data=).
  // The refs exist because load() closes over the mount-time state;
  // the async fetch must read the CURRENT mode, not the first one.
  const [dataMode, setDataMode] = useState<DataMode>("demo");
  const dataModeRef = useRef<DataMode>("demo");
  const fetchedRef = useRef<StockSplitData | null>(null);
  // Break-ui: the toggle renders only when the page loaded with a
  // ?data= param. It MUST start false and flip in an effect — reading
  // window.location during the first render makes the server render
  // (no toggle) differ from the client render (toggle), a hydration
  // mismatch (React error #418) on every ?data= page.
  const [showDataToggle, setShowDataToggle] = useState(false);

  // Switch the data mode: swap the dataset at the boundary, keep the
  // URL in sync (replace, not push), and re-pick the selection from
  // the ?asset= param against the new dataset.
  function applyMode(mode: DataMode) {
    dataModeRef.current = mode;
    setDataMode(mode);
    const url = new URL(window.location.href);
    if (mode === "demo") url.searchParams.delete("data");
    else url.searchParams.set("data", mode);
    window.history.replaceState(null, "", url.toString());
    if (mode === "demo") {
      if (fetchedRef.current) setData(fetchedRef.current);
    } else {
      setData({ ...FIXTURES[mode], fetchedAt: new Date().toISOString() });
    }
    setSelectedId(null);
    // Re-pick the selection from the ?asset= param against the new
    // dataset (the fetched data for Demo, the fixture otherwise).
    const assets = mode === "demo" ? fetchedRef.current?.assets ?? [] : FIXTURES[mode].assets;
    const id = pickInitial(assets);
    if (id) setSelectedId(id);
  }

  // Tap an asset: select it, and on a phone open the sheet with it.
  // Keep the URL reflecting the selection (web-design-guidelines:
  // deep-link all stateful UI) — replace, not push, so tapping cards
  // does not pollute history.
  function openAsset(asset: RwaAsset) {
    setSelectedId(asset.id);
    const url = new URL(window.location.href);
    if (url.searchParams.get("asset") !== asset.symbol) {
      url.searchParams.set("asset", asset.symbol);
      window.history.replaceState(null, "", url.toString());
    }
    if (window.matchMedia("(max-width: 1023.5px)").matches) setDrawerOpen(true);
  }

  // Deep-link (?asset=TSLA): prefer the linked asset over the first
  // one when the data loads; an unknown symbol falls back to first.
  function pickInitial(assets: RwaAsset[]): string | null {
    if (assets.length === 0) return null;
    const param = new URLSearchParams(window.location.search).get("asset");
    const linked = param ? assets.find((a) => a.symbol === param) : undefined;
    return (linked ?? assets[0]).id;
  }
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    setRefreshing(true);
    try {
      // Data sources, in order — (a) the build-time snapshot
      // (public/rwas.json, written by scripts/fetch-rwas.mjs): the
      // only live source on GitHub Pages, which has no server;
      // (b) the dev server route (live when a key is set, demo
      // otherwise); (c) the demo data shipped in the bundle.
      const json =
        (await fetchData(`${BASE}/rwas.json`)) ??
        (await fetchData(`${BASE}/api/rwas`)) ?? {
          ...DEMO_DATA,
          fetchedAt: new Date().toISOString(),
        };
      // The fetched data is always kept aside (fetchedRef) so the
      // dev toggle can switch back to Demo; it only reaches the
      // screen when no fixture is active (dataModeRef).
      fetchedRef.current = json;
      if (dataModeRef.current !== "demo") return;
      setData(json);
      setError(null);
      if (!selectedId) {
        const id = pickInitial(json.assets);
        if (id) setSelectedId(id);
      }
    } catch {
      // Even the demo fallback failed (should not happen): keep the
      // screen honest rather than blank.
      const demo = { ...DEMO_DATA, fetchedAt: new Date().toISOString() };
      fetchedRef.current = demo;
      if (dataModeRef.current !== "demo") return;
      setData(demo);
      setError(null);
      if (!selectedId) {
        const id = pickInitial(demo.assets);
        if (id) setSelectedId(id);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    setWatchlist(loadWatchlist());
    setAlertHistory(loadAlertHistory());
    // The toggle's visibility is set here (client-only) so the first
    // render matches the server's (see the showDataToggle note above).
    setShowDataToggle(new URLSearchParams(window.location.search).has("data"));
    // A ?data= param opts into a break-ui fixture before the first
    // fetch lands, so the fixture — not the demo data — is what the
    // page shows. The toggle stays visible for the session.
    const mode = new URLSearchParams(window.location.search).get("data");
    if (mode === "worst" || mode === "empty" || mode === "one") applyMode(mode);
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ⌘K / Ctrl+K opens the quick search from anywhere on the radar.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdKOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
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
    const list = data.assets.filter((a) => {
      const q = query.trim().toLowerCase();
      const matchesQ =
        !q || a.symbol.toLowerCase().includes(q) || a.name.toLowerCase().includes(q);
      const matchesT = typeFilter === "All" || a.type === typeFilter;
      return matchesQ && matchesT;
    });
    if (sortMode === "spread") {
      return [...list].sort((a, b) => spreadPct(b.quotes) - spreadPct(a.quotes));
    }
    if (sortMode === "change") {
      // Gainers first; undefined sorts last, never as 0.
      return [...list].sort(
        (a, b) => (b.change24h ?? -Infinity) - (a.change24h ?? -Infinity),
      );
    }
    return list;
  }, [data, query, typeFilter, sortMode]);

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
      byType("Stock") ? `${byType("Stock")} stock${byType("Stock") > 1 ? "s" : ""}` : null,
      byType("ETF") ? `${byType("ETF")} ETF${byType("ETF") > 1 ? "s" : ""}` : null,
      byType("Commodity") ? `${byType("Commodity")} commodit${byType("Commodity") > 1 ? "ies" : "y"}` : null,
      byType("Pre-IPO") ? `${byType("Pre-IPO")} pre-IPO${byType("Pre-IPO") > 1 ? "s" : ""}` : null,
    ].filter(Boolean).join(", ");
    return {
      count: data.assets.length,
      typeLine,
      avg: spreads.reduce((s, v) => s + v, 0) / spreads.length,
      median,
      range: `${Math.min(...spreads).toFixed(2)}–${Math.max(...spreads).toFixed(2)}%`,
      biggest,
      // Break-ui: the widest-gap asset can have no quotes (a
      // 0-issuer asset) — cheapest/dearest reduce on an empty array
      // and throw, so the save is "—" when there is nothing to buy.
      biggestSave: biggest.quotes.length > 0
        ? fmtUsd(dearest(biggest.quotes).price - cheapest(biggest.quotes).price)
        : "—",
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

  // Record a real firing in the alert history (dedupe + cap live in
  // the lib — the same asset+threshold within 24h records once).
  function recordFiring(asset: RwaAsset, thresholdPct: number, spread: number) {
    const next = recordAlertFiring({
      assetId: asset.id,
      symbol: asset.symbol,
      thresholdPct,
      spread,
    });
    if (next) setAlertHistory(next);
  }

  // Transition detection: compare the current firing set against the
  // previous render's set and record newly-firing watched assets. The
  // first run only seeds the set — assets already firing at load are
  // not "newly" firing.
  const firingPrevRef = useRef<Map<string, { asset: RwaAsset; threshold: number; spread: number }> | null>(null);
  useEffect(() => {
    const current = new Map(
      alerts.map((a) => [`${a.asset.id}:${a.threshold}`, a] as const),
    );
    if (firingPrevRef.current === null) {
      firingPrevRef.current = current;
      return;
    }
    for (const [key, a] of current) {
      if (!firingPrevRef.current.has(key)) {
        recordFiring(a.asset, a.threshold, a.spread);
      }
    }
    firingPrevRef.current = current;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alerts]);

  function toggleCompare(assetId: string) {
    setCompareIds((prev) => {
      if (prev.includes(assetId)) return prev.filter((id) => id !== assetId);
      if (prev.length >= 3) {
        toast("Compare holds 3 assets", {
          id: "compare-full",
          description: "Remove one to add another.",
        });
        return prev;
      }
      return [...prev, assetId];
    });
  }

  const compareAssets = useMemo(
    () =>
      compareIds
        .map((id) => data?.assets.find((a) => a.id === id))
        .filter((a): a is RwaAsset => Boolean(a)),
    [compareIds, data],
  );

  function toggleWatch(assetId: string) {
    const asset = data?.assets.find((a) => a.id === assetId);
    const watching = watchlistRef.current.some((w) => w.assetId === assetId);
    const next = watching
      ? watchlistRef.current.filter((w) => w.assetId !== assetId)
      : [...watchlistRef.current, { assetId, thresholdPct: DEFAULT_THRESHOLD }];
    setWatchlist(next);
    persistWatchlist(next);
    // Sonner toast, from the event handler (never an effect — effects
    // double-fire under StrictMode and the toast would duplicate).
    // Stable id so a repeat tap updates the toast instead of stacking.
    if (!asset) return;
    if (watching) {
      toast(`Stopped watching ${asset.symbol}`, { id: `watch-${assetId}`, duration: 2500 });
    } else {
      const spread = spreadPct(asset.quotes);
      const firing = spread >= DEFAULT_THRESHOLD;
      toast(firing ? `${asset.symbol} is already past your threshold` : `Watching ${asset.symbol}`, {
        id: `watch-${assetId}`,
        description: firing
          ? `Gap ${spread.toFixed(2)}% vs your ${DEFAULT_THRESHOLD}% threshold.`
          : `Alert at ${DEFAULT_THRESHOLD}% — the radar invites you when the gap fires.`,
      });
    }
  }

  function setThreshold(assetId: string, pct: number) {
    const clamped = Math.max(0.1, Math.min(25, Number.isFinite(pct) ? pct : DEFAULT_THRESHOLD));
    const asset = data?.assets.find((a) => a.id === assetId);
    const prev = watchlistRef.current.find((w) => w.assetId === assetId);
    const wasFiring = asset && prev ? spreadPct(asset.quotes) >= prev.thresholdPct : false;
    const nowFiring = asset ? spreadPct(asset.quotes) >= clamped : false;
    const next = watchlistRef.current.map((w) => (w.assetId === assetId ? { ...w, thresholdPct: clamped } : w));
    setWatchlist(next);
    persistWatchlist(next);
    // The alert-fires moment: a threshold change that trips a watched
    // asset gets a toast with a View action (opens the asset — the
    // sheet on a phone, the inline panel on desktop).
    if (asset && prev && !wasFiring && nowFiring) {
      recordFiring(asset, clamped, spreadPct(asset.quotes));
      toast(`${asset.symbol} just crossed your threshold`, {
        id: `fire-${assetId}`,
        description: `Gap ${spreadPct(asset.quotes).toFixed(2)}% vs ${clamped}%.`,
        action: { label: "View", onClick: () => openAsset(asset) },
      });
    }
  }

  const watchedIds = new Set(watchlist.map((w) => w.assetId));
  const selectedWatch = watchlist.find((w) => w.assetId === selectedId);

  return (
    <div className="dark ss-dark min-h-screen bg-paper font-sans text-ink">
      {/* Mover pulse: a brief scale/opacity pulse on the 24h figure
          when its value changes (keyed remount in Change24h). */}
      <style>{`@keyframes ss-mover-pulse { from { transform: scale(1.12); opacity: 0.4; } to { transform: scale(1); opacity: 1; } } .ss-mover-pulse { animation: ss-mover-pulse 0.6s ease-out; }`}</style>
      {/* Same masthead as the landing page — wordmark, no rules. */}
      <header className="sticky top-0 z-20 bg-paper">
        <div className="container flex items-center justify-between gap-3 py-4">
          <Link href="/" translate="no" className="flex min-h-11 items-center font-display text-lg font-medium tracking-[0.01em] text-ink">
            STOCK<span className="text-accent">/</span>SPLIT
          </Link>
          <nav className="flex items-center gap-2 sm:gap-5">
            <Link
              href="/"
              className="hidden min-h-11 items-center px-2 text-sm font-medium text-muted hover:text-ink sm:flex"
            >
              Home
            </Link>
            <Link
              href="/issuers"
              className="hidden min-h-11 items-center px-2 text-sm font-medium text-muted hover:text-ink sm:flex"
            >
              Issuers
            </Link>
            <span className="hidden rounded-[4px] bg-paper-3 px-2 py-1 text-xs font-medium text-muted md:block">
              Radar
            </span>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-pill border border-rule-2 bg-paper-2 px-4 text-sm font-medium text-ink hover:bg-paper-3 sm:hidden"
            >
              <ArrowLeft className="size-4" aria-hidden="true" /> Home
            </Link>
          </nav>
        </div>
      </header>

      <main id="main" className="container flex flex-1 flex-col gap-6 py-8 sm:gap-8 sm:py-10 lg:pb-56">
        {/* The radar's own title — not a repeat of the landing headline. */}
        <header className="flex flex-col gap-4">
          <p className="running-head micro micro--muted">
            <span>StockSplit · The radar</span>
          </p>
          <h1 className="font-display text-3xl font-semibold leading-[1.08] tracking-[-0.02em] sm:text-4xl">The radar</h1>
          <p className="max-w-[65ch] text-base leading-relaxed text-ink-2">
            Tokenized stocks, ETFs and gold on Solana, side by side by
            issuer.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {data && data.source === "live" ? (
              <span className="rounded-[4px] bg-paper-3 px-2 py-1 text-xs font-medium text-muted">
                Live prices · CoinGecko
              </span>
            ) : (
              <span className="rounded-[4px] bg-paper-3 px-2 py-1 text-xs font-medium text-muted">
                Demo data, sample prices, not live
              </span>
            )}
            <span className="rounded-[2px] border border-rule px-2 py-1 text-xs font-medium text-muted">
              CoinGecko Long Tail, Analytics
            </span>
          </div>
          {data && <p className="text-sm text-muted">{data.sourceNote}</p>}
          <div className="flex flex-wrap items-center gap-4">
            <Button
              variant="outline"
              size="lg"
              onClick={() => void load()}
              disabled={refreshing}
              data-magnetic
              data-magnetic-strength="5"
              className="min-h-12 rounded-pill border-rule-2 bg-paper-2 text-ink hover:bg-paper-3 hover:text-ink"
            >
              <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" /> Refresh prices
            </Button>
            <span className="font-outlier text-sm text-muted">
              {data ? `Updated ${new Date(data.fetchedAt).toLocaleTimeString()}` : ""}
            </span>
          </div>
        </header>

        {loading && !data && (
          <div className="flex flex-col gap-4" aria-live="polite">
            <div className="h-24 animate-pulse rounded-card bg-paper-2" />
            <div className="h-12 animate-pulse rounded-card bg-paper-2" />
            <div className="h-64 animate-pulse rounded-card bg-paper-2" />
            <p className="text-sm text-muted">Loading tokenized assets…</p>
          </div>
        )}
        {error && (
          <Card>
            <CardContent className="pt-6 text-sm text-bad">Couldn’t load data: {error}</CardContent>
          </Card>
        )}

        {/* Readings — three values from one surface, divided by hairlines.
            Label, figure, sublabel: every cell filled, equal heights.
            The figures count up as they enter (motion.tsx) and the tiles
            build one by one (Solstice tile-by-tile). Only the
            widest gap is cobalt — the one signal in this view. */}
        {stats && (
          <section className="grid grid-cols-3 gap-px overflow-hidden rounded-card bg-rule" aria-label="Summary" data-stagger-group>
            <div className="ss-spot flex min-w-0 flex-col gap-1 bg-paper-2 p-4 sm:p-5" data-stagger-item data-spot>
              <p className="micro micro--muted" data-stagger-support><span className="sm:hidden">Assets</span><span className="hidden sm:inline">Assets tracked</span></p>
              <p className="mt-1 font-outlier text-xl font-medium leading-none sm:text-3xl"><span data-count={String(stats.count)} data-count-decimals="0">{stats.count}</span></p>
              <p className="mt-1 text-xs leading-snug text-muted" data-stagger-support>{stats.typeLine}</p>
              <span data-spot-glow aria-hidden="true" />
            </div>
            <div className="ss-spot flex min-w-0 flex-col gap-1 bg-paper-2 p-4 sm:p-5" data-stagger-item data-spot>
              <p className="micro micro--muted" data-stagger-support><span className="sm:hidden">Avg spread</span><span className="hidden sm:inline">Average spread</span></p>
              <p className="mt-1 font-outlier text-xl font-medium leading-none tracking-mono-tight sm:text-3xl"><span data-count={stats.avg.toFixed(2)} data-count-decimals="2">{stats.avg.toFixed(2)}</span><span className="ml-[0.06em]">%</span></p>
              <p className="mt-1 text-xs leading-snug text-muted" data-stagger-support>{`median ${stats.median.toFixed(2)}% · range ${stats.range}`}</p>
              <span data-spot-glow aria-hidden="true" />
            </div>
            <div className="ss-spot flex min-w-0 flex-col gap-1 bg-paper-2 p-4 sm:p-5" data-stagger-item data-spot>
              <p className="micro micro--signal" data-stagger-support><span className="sm:hidden">Widest gap</span><span className="hidden sm:inline">Widest gap</span></p>
              <p className="mt-1 font-outlier text-xl font-medium leading-none tracking-mono-tight text-accent sm:text-3xl"><span data-count={spreadPct(stats.biggest.quotes).toFixed(2)} data-count-decimals="2">{spreadPct(stats.biggest.quotes).toFixed(2)}</span><span className="ml-[0.06em]">%</span></p>
              <p className="mt-1 text-xs leading-snug text-muted" data-stagger-support>{`${stats.biggest.symbol} · save ${stats.biggestSave}`}</p>
              <span data-spot-glow aria-hidden="true" />
            </div>
          </section>
        )}

        {/* Firing alerts — the one signal field on the page. Mercury 3:
            the banner travels in from the right (data-travel) and the
            bell rocks while an alert is firing (ss-bell-ring). */}
        {alerts.length > 0 && (
          <section className="rounded-card bg-accent p-6 text-accent-ink sm:p-8" aria-label="Misprice alerts firing" data-travel="right">
            <p className="flex items-center gap-2 font-display text-lg font-medium">
              <BellRing className="ss-bell-ring size-5" aria-hidden="true" /> {`${alerts.length} misprice alert${alerts.length > 1 ? "s" : ""} firing`}
            </p>
            <p className="mt-1 text-sm leading-relaxed opacity-80">Watched assets whose spread is at or above your threshold.</p>
            <div className="mt-4 flex flex-col gap-2">
              {alerts.map(({ asset, threshold, spread }) => (
                <button
                  key={asset.id}
                  onClick={() => setSelectedId(asset.id)}
                  className="flex min-h-11 items-center justify-between gap-2 rounded-[4px] bg-paper px-4 py-2 text-left text-sm text-ink hover:bg-paper-2"
                >
                  <span><strong>{asset.symbol}</strong>{` · ${asset.name}`}</span>
                  <span className="shrink-0">{`spread `}<strong className="font-outlier text-accent">{spread.toFixed(2)}%</strong>{` ≥ ${threshold}%`}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Your waiting room (Queue / Iris, maybeflorent): the watchlist
            as a place, not a feature checkbox. When empty, the room
            itself is the invitation: watch an asset to join the list.
            Each watched asset shows its live spread against its
            threshold; tap one to open it. */}
        {data && (
          <section className="rounded-card bg-paper-2 p-6 sm:p-8" aria-label="Your waiting room" data-travel="left">
            <p className="micro micro--muted">Your waiting room</p>
            {watchlist.length === 0 ? (
              <p className="mt-4 text-sm leading-relaxed text-muted">
                The room is empty. Tap the star on any asset below to watch it.
              </p>
            ) : (
              <ul className="mt-4 flex flex-col gap-2">
                {watchlist.map((w) => {
                  const asset = data.assets.find((a) => a.id === w.assetId);
                  if (!asset) return null;
                  const spread = spreadPct(asset.quotes);
                  const firing = spread >= w.thresholdPct;
                  return (
                    <li key={w.assetId}>
                      <button
                        onClick={() => setSelectedId(w.assetId)}
                        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-[4px] bg-paper-3 px-4 py-2 text-left text-sm hover:bg-paper-2"
                      >
                        <span>
                          <strong>{asset.symbol}</strong>
                          {` · ${asset.name}`}
                        </span>
                        <span className="shrink-0 font-outlier">
                          <span className={firing ? "text-accent" : "text-ink"}>{`${spread.toFixed(2)}%`}</span>
                          {` / ${w.thresholdPct}%`}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}

        {/* Alert history — every real firing, newest first. Never
            seeded: an empty list says so in one line. */}
        {data && (
          <section className="rounded-card bg-paper-2 p-6 sm:p-8" aria-label="Alert history" data-travel="left">
            <p className="micro micro--muted">Alert history</p>
            {alertHistory.length === 0 ? (
              <p className="mt-4 text-sm leading-relaxed text-muted">
                No alerts have fired yet — watch an asset and set a threshold.
              </p>
            ) : (
              <ul className="mt-4 flex flex-col gap-2">
                {alertHistory.map((h) => {
                  const asset = data.assets.find((a) => a.id === h.assetId);
                  const fired = new Date(h.firedAt);
                  const today = new Date();
                  const isToday = fired.toDateString() === today.toDateString();
                  const time = fired.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
                  const when = isToday
                    ? `fired ${time}`
                    : `fired ${fired.toLocaleDateString([], { month: "short", day: "numeric" })} ${time}`;
                  return (
                    <li key={h.id}>
                      <button
                        onClick={() => asset && openAsset(asset)}
                        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-[4px] bg-paper-3 px-4 py-2 text-left text-sm hover:bg-paper-2"
                      >
                        <span>
                          <strong>{h.symbol}</strong>
                          {` · spread ${h.spread.toFixed(2)}% vs ${h.thresholdPct}%`}
                        </span>
                        <span className="shrink-0 font-outlier text-muted">{when}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}

        {/* Filters — search full-width, pills scroll horizontally on phones.
            Chips show selection by lift, never by cobalt (Mercury: the
            accent is the primary action only). */}
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => setCmdKOpen(true)}
            data-magnetic
            data-magnetic-strength="4"
            className="flex h-12 min-h-12 w-full items-center justify-between gap-3 rounded-pill border border-rule bg-paper-2 px-4 text-left text-base text-muted hover:bg-paper-3 hover:text-ink"
            aria-label="Search assets, Command K"
          >
            <span className="flex items-center gap-2">
              <Search className="size-4" aria-hidden="true" /> Search…
            </span>
            <kbd className="rounded-[4px] bg-paper-3 px-2 py-1 font-outlier text-xs text-muted">⌘K</kbd>
          </button>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search AAPL, Tesla, gold…"
              aria-label="Search assets"
              className="h-12 rounded-pill border-rule bg-paper-2 pl-10 text-base text-ink placeholder:text-muted"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden" role="group" aria-label="Filter by asset type">
            <Button
              key="All"
              size="lg"
              variant="outline"
              onClick={() => setTypeFilter("All")}
              className={`h-11 shrink-0 rounded-pill px-4 ${typeFilter === "All" ? "border-rule-2 bg-paper-2 text-ink" : "border-rule-2 bg-transparent text-muted hover:bg-paper-2 hover:text-ink"}`}
            >
              All
            </Button>
            {visibleTypes.map((t) => (
              <Button
                key={t}
                size="lg"
                variant="outline"
                onClick={() => setTypeFilter(t)}
                className={`h-11 shrink-0 rounded-pill px-4 ${typeFilter === t ? "border-rule-2 bg-paper-2 text-ink" : "border-rule-2 bg-transparent text-muted hover:bg-paper-2 hover:text-ink"}`}
              >
                {t}
              </Button>
            ))}
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden" role="group" aria-label="Sort assets">
            {SORT_OPTIONS.map((s) => (
              <Button
                key={s.id}
                size="lg"
                variant="outline"
                onClick={() => setSortMode(s.id)}
                aria-pressed={sortMode === s.id}
                className={`h-11 shrink-0 rounded-pill px-4 ${sortMode === s.id ? "border-rule-2 bg-paper-2 text-ink" : "border-rule-2 bg-transparent text-muted hover:bg-paper-2 hover:text-ink"}`}
              >
                {s.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Compare tray — up to 3 assets side by side; appears once
            one is picked. Tap a card to open its detail. */}
        {compareAssets.length > 0 && (
          <section className="rounded-card bg-paper-2 p-6 sm:p-8" aria-label="Compare assets" data-travel="right">
            <div className="flex items-center justify-between gap-3">
              <p className="micro micro--muted">{`Compare · ${compareAssets.length}/3`}</p>
              <Button
                size="lg"
                variant="outline"
                onClick={() => setCompareIds([])}
                className="h-11 rounded-pill border-rule-2 bg-transparent px-4 text-muted hover:bg-paper-3 hover:text-ink"
              >
                Clear all
              </Button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3" data-stagger-group>
              {compareAssets.map((a) => (
                <article
                  key={a.id}
                  data-stagger-item
                  onClick={() => openAsset(a)}
                  role="button"
                  tabIndex={0}
                  aria-label={`Open ${a.symbol} detail`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openAsset(a);
                    }
                  }}
                  className="ss-spot cursor-pointer rounded-card bg-paper-3 p-4"
                  data-spot
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-outlier text-base font-medium">{a.symbol}</p>
                      <p className="mt-0.5 truncate text-xs text-muted">{a.name}</p>
                    </div>
                    <button
                      aria-label={`Remove ${a.symbol} from compare`}
                      onClick={(e) => { e.stopPropagation(); toggleCompare(a.id); }}
                      data-magnetic
                      data-magnetic-strength="4"
                      className="flex size-11 shrink-0 items-center justify-center rounded-[4px] text-muted hover:bg-paper-2 hover:text-ink"
                    >
                      <X className="size-5" aria-hidden="true" />
                    </button>
                  </div>
                  <dl className="mt-3 flex flex-col gap-1.5 text-sm">
                    <div className="flex justify-between gap-2"><dt className="text-muted">Price</dt><dd className="font-outlier">{a.quotes.length > 0 ? fmtUsd(cheapest(a.quotes).price) : "—"}</dd></div>
                    <div className="flex justify-between gap-2"><dt className="text-muted">Spread</dt><dd className="font-outlier font-medium">{spreadPct(a.quotes).toFixed(2)}%</dd></div>
                    <div className="flex justify-between gap-2"><dt className="text-muted">24h</dt><dd><Change24h value={a.change24h} /></dd></div>
                    <div className="flex justify-between gap-2"><dt className="text-muted">24h volume</dt><dd className="font-outlier">{fmtCompactUsd(totalVolume24h(a))}</dd></div>
                    <div className="flex justify-between gap-2"><dt className="text-muted">Issuers</dt><dd className="font-outlier">{a.quotes.length}</dd></div>
                  </dl>
                  <span data-spot-glow aria-hidden="true" />
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Assets — stacked cards on phones, ledger table on desktop.
            Cards enter in a staggered wave (motion.tsx). Selected is
            one more step of lift, not a colour. */}
        <div className="flex flex-col gap-3 sm:hidden" aria-label="Tokenized assets" data-stagger-group>
          {filtered.map((a) => {
            // Break-ui: an asset can have no quotes (0 issuers) —
            // cheapest/dearest reduce on an empty array and throw, so
            // they are only called when a quote exists.
            const lo = a.quotes.length > 0 ? cheapest(a.quotes) : null;
            const hi = a.quotes.length > 0 ? dearest(a.quotes) : null;
            const spread = spreadPct(a.quotes);
            const watched = watchedIds.has(a.id);
            const isSelected = selectedId === a.id;
            return (
              <article
                key={a.id}
                data-stagger-item
                onClick={() => openAsset(a)}
                // The card is a button-like region (web-design-guidelines:
                // no bare onClick without keyboard support). role +
                // tabIndex + Enter/Space make it operable by keyboard
                // and VoiceOver; the global :focus-visible rule draws
                // the ring. The star inside stays a real button.
                role="button"
                tabIndex={0}
                aria-label={`Open ${a.symbol} detail`}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openAsset(a);
                  }
                }}
                className={`ss-lift ss-spot cursor-pointer rounded-card p-6 ${isSelected ? "bg-paper-3" : "bg-paper-2"}`}
                data-spot
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-outlier text-lg font-medium leading-tight">{a.symbol}</p>
                    <p className="mt-1 truncate text-sm text-muted" data-stagger-support>{`${a.name} · ${a.type}`}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                  <button
                    aria-label={compareIds.includes(a.id) ? `Remove ${a.symbol} from compare` : `Compare ${a.symbol}`}
                    aria-pressed={compareIds.includes(a.id)}
                    onClick={(e) => { e.stopPropagation(); toggleCompare(a.id); }}
                    data-magnetic data-magnetic-strength="4" data-magnetic-press="0.94"
                    className={`flex size-11 items-center justify-center rounded-[4px] ${compareIds.includes(a.id) ? "bg-paper-3 text-ink" : "bg-paper-3 text-muted active:bg-paper-2"}`}
                  >
                    <Scale className="size-5" aria-hidden="true" />
                  </button>
                  <button
                    aria-label={watched ? `Unwatch ${a.symbol}` : `Watch ${a.symbol}`}
                    onClick={(e) => { e.stopPropagation(); toggleWatch(a.id); }}
                    data-magnetic data-magnetic-strength="4" data-magnetic-press="0.94"
                    className="ss-star flex size-11 shrink-0 items-center justify-center rounded-[4px] bg-paper-3 active:bg-paper-2"
                  >
                    <Star className={`size-5 ${watched ? "fill-accent text-accent" : "text-muted"}`} aria-hidden="true" />
                  </button>
                  </div>
                </div>
                {lo && hi ? (
                  <>
                    <div className="mt-4 flex items-end justify-between gap-3 border-t border-rule pt-4">
                      <div>
                        <p className="micro micro--muted">Cheapest</p>
                        <p className="mt-1 font-outlier text-base font-medium">{fmtUsd(lo.price)}</p>
                        <p className="mt-1 text-xs text-muted">{lo.issuer}</p>
                      </div>
                      <div className="text-right">
                        <p className="micro micro--muted">Most expensive</p>
                        <p className="mt-1 font-outlier text-base font-medium">{fmtUsd(hi.price)}</p>
                        <p className="mt-1 text-xs text-muted">{hi.issuer}</p>
                      </div>
                      <div className="text-right">
                        <p className="micro micro--muted">Spread</p>
                        <p className="mt-1 font-outlier text-xl font-medium tracking-mono-tight text-ink">{spread.toFixed(2)}%</p>
                        <p className="mt-1 text-xs text-muted">{`${a.quotes.length} issuer${a.quotes.length === 1 ? "" : "s"}`}</p>
                      </div>
                      <div className="text-right">
                        <p className="micro micro--muted">24h</p>
                        <p className="mt-1 text-base"><Change24h value={a.change24h} /></p>
                      </div>
                    </div>
                    <p className="mt-3 font-outlier text-xs text-muted">{`24h vol ${fmtCompactUsd(totalVolume24h(a))} · tokenized ${fmtCompactUsd(totalTokenized(a))}`}</p>
                  </>
                ) : (
                  <p className="mt-4 border-t border-rule pt-4 text-sm text-muted">
                    No issuers yet — this asset has no tokenized version on the radar.
                  </p>
                )}
                {/* Mercury 3: the card is a spotlight surface. */}
                <span data-spot-glow aria-hidden="true" />
              </article>
            );
          })}
          {filtered.length === 0 && !loading && (
            <p className="py-6 text-center text-sm text-muted">
              {data && data.assets.length === 0
                ? "No assets on the radar yet."
                : "No assets match that search."}
            </p>
          )}
        </div>

        <Card className="hidden border-0 shadow-none sm:block">
          <CardHeader>
            <CardTitle className="font-display">Tokenized assets by issuer</CardTitle>
            <CardDescription className="text-sm text-ink-2">
              Tap a row to compare issuers and see the gap chart.
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto px-0 sm:px-6">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-rule text-muted">
                  <th className="micro micro--muted px-3 py-3">Asset</th>
                  <th className="micro micro--muted px-3 py-3">Issuers</th>
                  <th className="micro micro--muted px-3 py-3">Cheapest</th>
                  <th className="micro micro--muted px-3 py-3">Most expensive</th>
                  <th className="micro micro--muted px-3 py-3">Spread</th>
                  <th className="micro micro--muted px-3 py-3">24h</th>
                  <th className="micro micro--muted px-3 py-3">24h volume</th>
                  <th className="micro micro--muted px-3 py-3">Total tokenized</th>
                  <th className="micro micro--muted px-3 py-3">Watch</th>
                  <th className="micro micro--muted px-3 py-3">Compare</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => {
                  const lo = a.quotes.length > 0 ? cheapest(a.quotes) : null;
                  const hi = a.quotes.length > 0 ? dearest(a.quotes) : null;
                  const spread = spreadPct(a.quotes);
                  const watched = watchedIds.has(a.id);
                  return (
                    <tr
                      key={a.id}
                      onClick={() => openAsset(a)}
                      className={`cursor-pointer border-b border-rule hover:bg-paper-3 ${selectedId === a.id ? "bg-paper-3" : ""}`}
                    >
                      <td className="px-3 py-4">
                        {/* The symbol is a real button (web-design-guidelines):
                            a <tr> cannot take role="button" without losing
                            its row semantics, so the keyboard path lives
                            on the symbol; the row click stays for mouse. */}
                        <button
                          type="button"
                          onClick={() => openAsset(a)}
                          aria-label={`Open ${a.symbol} detail`}
                          // A 44px touch target (the check enforces it):
                          // min-h-11 for height, px-3 -mx-3 so the hit
                          // area is wide enough without moving the text
                          // (the negative margin cancels the padding's
                          // shift against the cell's own px-3).
                          className="min-h-11 min-w-11 rounded px-3 -mx-3 font-outlier font-medium text-ink hover:underline"
                        >
                          {a.symbol}
                        </button>
                        <span className="block text-xs text-muted">{`${a.name} · ${a.type}`}</span>
                      </td>
                      <td className="px-3 py-4 font-outlier">{a.quotes.length}</td>
                      <td className="px-3 py-4 font-outlier">{lo ? <>{fmtUsd(lo.price)} <span className="block font-sans text-xs text-muted">{lo.issuer}</span></> : "—"}</td>
                      <td className="px-3 py-4 font-outlier">{hi ? <>{fmtUsd(hi.price)} <span className="block font-sans text-xs text-muted">{hi.issuer}</span></> : "—"}</td>
                      <td className="px-3 py-4 font-outlier font-medium text-ink">
                        {spread.toFixed(2)}%
                      </td>
                      <td className="px-3 py-4">
                        <Change24h value={a.change24h} />
                      </td>
                      <td className="px-3 py-4 font-outlier">{fmtCompactUsd(totalVolume24h(a))}</td>
                      <td className="px-3 py-4 font-outlier">{fmtCompactUsd(totalTokenized(a))}</td>
                      <td className="px-3 py-4">
                        <button
                          aria-label={watched ? `Unwatch ${a.symbol}` : `Watch ${a.symbol}`}
                          onClick={(e) => { e.stopPropagation(); toggleWatch(a.id); }}
                          data-magnetic data-magnetic-strength="4" data-magnetic-press="0.94"
                          className="ss-star flex size-11 items-center justify-center rounded-[4px] hover:bg-paper-3"
                        >
                          <Star className={`size-5 ${watched ? "fill-accent text-accent" : "text-muted"}`} aria-hidden="true" />
                        </button>
                      </td>
                      <td className="px-3 py-4">
                        <button
                          aria-label={compareIds.includes(a.id) ? `Remove ${a.symbol} from compare` : `Compare ${a.symbol}`}
                          aria-pressed={compareIds.includes(a.id)}
                          onClick={(e) => { e.stopPropagation(); toggleCompare(a.id); }}
                          data-magnetic data-magnetic-strength="4" data-magnetic-press="0.94"
                          className={`flex size-11 items-center justify-center rounded-[4px] hover:bg-paper-3 ${compareIds.includes(a.id) ? "text-ink" : "text-muted"}`}
                        >
                          <Scale className="size-5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && !loading && (
                  <tr><td colSpan={10} className="px-3 py-6 text-center text-muted">
                    {data && data.assets.length === 0
                      ? "No assets on the radar yet."
                      : "No assets match that search."}
                  </td></tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>

        {/* Issuer comparison + chart — inline on desktop (lg+),
            the Vaul sheet on phones. One source (AssetDetail, above). */}
        {selected && (
          <div className="hidden flex-col gap-5 lg:flex">
            <AssetDetail
              asset={selected}
              watch={selectedWatch}
              onToggleWatch={toggleWatch}
              onSetThreshold={setThreshold}
              liveChart={liveChart}
              source={data?.source}
              drawMode="scroll"
              reveal
            />
          </div>
        )}

        {/* Vaul bottom sheet (kevindatas, vaul 1.1.2): the same detail,
            as a native sheet on phones — drag down to dismiss, snap to
            near-full height. data-lenis-prevent lets the sheet scroll
            natively; Lenis must not steal wheel events inside it. */}
        <Drawer.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
          <Drawer.Portal>
            <Drawer.Overlay className="fixed inset-0 z-40 bg-black/60" />
            <Drawer.Content
              data-lenis-prevent
              className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-y-auto overscroll-contain rounded-t-2xl bg-paper px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-3 outline-none"
            >
              <div className="mx-auto mb-4 h-1.5 w-10 shrink-0 rounded-full bg-rule-2" aria-hidden="true" />
              <Drawer.Title className="sr-only">
                {selected ? `${selected.symbol} detail` : "Asset detail"}
              </Drawer.Title>
              <Drawer.Description className="sr-only">
                Issuer comparison, gap chart and watch controls for the selected asset.
              </Drawer.Description>
              {selected && (
                <AssetDetail
                  asset={selected}
                  watch={selectedWatch}
                  onToggleWatch={toggleWatch}
                  onSetThreshold={setThreshold}
                  liveChart={liveChart}
                  source={data?.source}
                  drawMode="mount"
                  reveal={false}
                />
              )}
            </Drawer.Content>
          </Drawer.Portal>
        </Drawer.Root>

        <footer className="pt-5 text-sm leading-relaxed text-muted">
          <p>
            CoinGecko Long Tail hackathon entry. Data by CoinGecko API.
            Not investment advice.
          </p>
          <p className="mt-2">
            <Link href="/issuers" className="underline hover:text-ink">Issuers</Link>
          </p>
        </footer>
      </main>

      {/* ⌘K quick search (cmdk Command.Dialog) — every asset, filter
          as you type; Enter/click opens it, Esc closes. The text
          search input above is untouched. */}
      <Command.Dialog
        open={cmdKOpen}
        onOpenChange={setCmdKOpen}
        label="Search assets"
        overlayClassName="fixed inset-0 z-50 bg-black/60"
        contentClassName="fixed left-1/2 top-[14vh] z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 overflow-hidden rounded-card border border-rule-2 bg-paper-2 outline-none"
      >
        <Command.Input
          placeholder="Search assets…"
          className="h-12 w-full border-b border-rule bg-transparent px-4 text-base text-ink outline-none placeholder:text-muted"
        />
        <Command.List className="max-h-[50vh] overflow-y-auto p-2">
          <Command.Empty className="px-4 py-6 text-center text-sm text-muted">
            No assets match that search.
          </Command.Empty>
          {(data?.assets ?? []).map((a) => {
            const price = a.quotes.length > 0 ? cheapest(a.quotes).price : null;
            return (
              <Command.Item
                key={a.id}
                value={`${a.symbol} ${a.name}`}
                onSelect={() => {
                  setCmdKOpen(false);
                  openAsset(a);
                }}
                className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-[4px] px-4 py-2 text-sm text-ink aria-selected:bg-paper-3 data-[selected=true]:bg-paper-3"
              >
                <span>
                  <strong className="font-outlier">{a.symbol}</strong>
                  {` · ${a.name}`}
                </span>
                <span className="shrink-0 font-outlier text-muted">
                  {price !== null ? fmtUsd(price) : "—"}
                </span>
              </Command.Item>
            );
          })}
        </Command.List>
      </Command.Dialog>

      {/* Break-ui data toggle (dev-only): renders only when the page
          loaded with a ?data= param. Fixed bottom-center, above the
          sheet (z-50) but below Sonner's toasts; small, neutral,
          obviously chrome — it is not part of the product. */}
      {showDataToggle && (
        <div
          className="fixed bottom-3 left-1/2 z-[60] flex -translate-x-1/2 rounded-full border border-rule-2 bg-paper-2 p-1 shadow-none"
          role="group"
          aria-label="Test data"
        >
          {(["demo", "worst", "empty", "one"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => applyMode(m)}
              aria-pressed={dataMode === m}
              className={`min-h-11 rounded-full px-3 py-1.5 text-xs font-medium capitalize ${
                dataMode === m ? "bg-ink text-paper" : "text-muted hover:text-ink"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
