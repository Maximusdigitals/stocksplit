// StockSplit — tokenized-stocks arbitrage radar.
// Types, spread math, and the clearly-labelled DEMO dataset used until a
// CoinGecko API key is configured (see src/lib/coingecko.ts).
// Demo prices are invented sample numbers for UI testing only — they are
// NEVER presented as live prices; the UI always badges them "Demo data".

export type AssetType = "Stock" | "ETF" | "Commodity" | "Pre-IPO";

export type IssuerQuote = {
  issuer: string;
  token: string;
  network: string;
  price: number;
  volume24h: number;
  marketCap: number;
  /** Total value of this issuer's tokenized version of the asset. */
  totalTokenized: number;
};

export type RwaAsset = {
  id: string;
  symbol: string;
  name: string;
  type: AssetType;
  quotes: IssuerQuote[];
  /** Spread history in %, oldest → newest (14 points). */
  gapHistory: number[];
  /**
   * 24h price change in %, from tokenized_market_data
   * (price_change_percentage_24h). Live on every key incl. Demo.
   * Undefined when the source did not carry it (fixtures, old
   * snapshots) — the UI shows "—" and sorts it last, never 0.
   */
  change24h?: number;
  /**
   * Live-chart note for this asset (snapshot only). Present when the
   * snapshot's 14-day chart is live, or explains why it isn't (the
   * chart endpoint needs a Basic plan or above). The client shows it
   * on the chart card; demo assets never carry it.
   */
  chartNote?: string;
};

export type DataSource = "live" | "demo";

/**
 * Per-section freshness (snapshot only, written by
 * scripts/fetch-rwas.mjs): which parts of the snapshot are live
 * CoinGecko data vs demo. The badge reads `source`; this is the
 * record behind it, so the badge never lies — table prices can be
 * live while the 14-day charts stay demo on a Demo key.
 */
export type DataSections = {
  /** Table prices from /rwas/markets. */
  prices: "live" | "demo";
  /** 14-day charts from /rwas/{id}/market_chart: every / some / no asset. */
  charts: "live" | "partial" | "demo";
  /** Venue quotes from /rwas/{id}/tickers (probed once, first asset). */
  tickers: "live" | "demo";
};

/**
 * Issuer directory data (scripts/fetch-rwas.mjs, /rwas/issuers/list +
 * /rwas/issuers/{id} — both work on the free Demo key). Only what the
 * API returns: name, market cap, 24h volume, token count + the first
 * tokens. Nothing invented — a failed detail fetch leaves 0/"—".
 */
export type IssuerInfo = {
  id: string;
  name: string;
  marketCap: number;
  volume24h: number;
  tokenCount: number;
  tokens: { id: string; symbol: string; name: string }[];
};

export type IssuersData = {
  source: "live" | "demo";
  fetchedAt: string;
  issuers: IssuerInfo[];
};

export type StockSplitData = {
  source: DataSource;
  /** Human-readable note about the source, shown in the UI. */
  sourceNote: string;
  fetchedAt: string;
  assets: RwaAsset[];
  /** Snapshot only: which sections are live vs demo. */
  sections?: DataSections;
};

export function cheapest(q: IssuerQuote[]): IssuerQuote {
  return q.reduce((a, b) => (b.price < a.price ? b : a));
}

export function dearest(q: IssuerQuote[]): IssuerQuote {
  return q.reduce((a, b) => (b.price > a.price ? b : a));
}

/** Spread between the cheapest and most expensive issuer, in %. */
export function spreadPct(quotes: IssuerQuote[]): number {
  if (quotes.length < 2) return 0;
  const lo = cheapest(quotes).price;
  const hi = dearest(quotes).price;
  return ((hi - lo) / lo) * 100;
}

export function totalVolume24h(a: RwaAsset): number {
  return a.quotes.reduce((s, q) => s + q.volume24h, 0);
}

export function totalTokenized(a: RwaAsset): number {
  return a.quotes.reduce((s, q) => s + q.totalTokenized, 0);
}

// Deterministic pseudo-random walk, so demo charts are stable between loads.
function seededWalk(seed: number, points: number, base: number, amp: number): number[] {
  let x = seed;
  const out: number[] = [];
  let v = base;
  for (let i = 0; i < points; i++) {
    x = (x * 1103515245 + 12345) % 2147483648;
    const r = x / 2147483648 - 0.5;
    v = Math.max(0.2, Math.min(4.5, v + r * amp));
    out.push(Math.round(v * 100) / 100);
  }
  return out;
}

function asset(
  id: string,
  symbol: string,
  name: string,
  type: AssetType,
  seed: number,
  gapBase: number,
  quotes: IssuerQuote[],
  change24h = 0,
): RwaAsset {
  return { id, symbol, name, type, quotes, gapHistory: seededWalk(seed, 14, gapBase, 0.7), change24h };
}

/**
 * DEMO DATA — sample prices only. Every price below is invented for
 * testing the table, spread math, alerts and charts end to end.
 * Replace with live data by setting COINGECKO_API_KEY (see .env.example).
 */
export const DEMO_DATA: StockSplitData = {
  source: "demo",
  sourceNote:
    "Demo data — sample prices for testing. Add a CoinGecko API key (free Demo key works for the core RWA endpoints) to switch to live prices.",
  fetchedAt: new Date().toISOString(),
  assets: [
    asset("apple-inc", "AAPL", "Apple Inc.", "Stock", 11, 1.4, [
      { issuer: "Backed", token: "xAAPL", network: "Solana", price: 268.42, volume24h: 1840000, marketCap: 41200000, totalTokenized: 18200000 },
      { issuer: "Dinari", token: "dAAPL", network: "Solana", price: 267.1, volume24h: 960000, marketCap: 23800000, totalTokenized: 9400000 },
      { issuer: "Ondo", token: "AAPLon", network: "Solana", price: 269.85, volume24h: 2210000, marketCap: 51700000, totalTokenized: 22600000 },
    ], 0.84),
    asset("nvidia-corp", "NVDA", "NVIDIA Corp.", "Stock", 23, 1.9, [
      { issuer: "Backed", token: "xNVDA", network: "Solana", price: 192.3, volume24h: 3120000, marketCap: 68400000, totalTokenized: 30100000 },
      { issuer: "Dinari", token: "dNVDA", network: "Solana", price: 190.85, volume24h: 1480000, marketCap: 33900000, totalTokenized: 14200000 },
      { issuer: "xStocks", token: "NVDAx", network: "Solana", price: 193.6, volume24h: 2740000, marketCap: 59800000, totalTokenized: 26400000 },
    ], -1.18),
    asset("tesla-inc", "TSLA", "Tesla Inc.", "Stock", 37, 2.6, [
      { issuer: "Backed", token: "xTSLA", network: "Solana", price: 418.2, volume24h: 2980000, marketCap: 61200000, totalTokenized: 27800000 },
      { issuer: "Dinari", token: "dTSLA", network: "Solana", price: 411.9, volume24h: 1210000, marketCap: 27400000, totalTokenized: 11900000 },
      { issuer: "xStocks", token: "TSLAx", network: "Solana", price: 420.05, volume24h: 2650000, marketCap: 55300000, totalTokenized: 24100000 },
    ], 2.41),
    asset("microsoft-corp", "MSFT", "Microsoft Corp.", "Stock", 41, 1.1, [
      { issuer: "Backed", token: "xMSFT", network: "Solana", price: 508.4, volume24h: 1640000, marketCap: 38900000, totalTokenized: 17100000 },
      { issuer: "Dinari", token: "dMSFT", network: "Solana", price: 505.15, volume24h: 820000, marketCap: 19600000, totalTokenized: 8300000 },
      { issuer: "Ondo", token: "MSFTon", network: "Solana", price: 510.2, volume24h: 1980000, marketCap: 44200000, totalTokenized: 19800000 },
    ], 0.52),
    asset("spy-etf", "SPY", "SPDR S&P 500 ETF", "ETF", 53, 0.8, [
      { issuer: "Backed", token: "xSPY", network: "Solana", price: 684.1, volume24h: 980000, marketCap: 21400000, totalTokenized: 9600000 },
      { issuer: "Dinari", token: "dSPY", network: "Solana", price: 681.55, volume24h: 540000, marketCap: 12800000, totalTokenized: 5400000 },
    ], 0.31),
    asset("gold-spot", "XAU", "Gold (spot)", "Commodity", 67, 1.2, [
      { issuer: "Backed", token: "xGOLD", network: "Solana", price: 248.3, volume24h: 2210000, marketCap: 47600000, totalTokenized: 21300000 },
      { issuer: "Ondo", token: "XAUMon", network: "Solana", price: 246.9, volume24h: 1340000, marketCap: 28900000, totalTokenized: 12700000 },
      { issuer: "Matrixdock", token: "XAUm", network: "Solana", price: 249.75, volume24h: 1870000, marketCap: 39400000, totalTokenized: 17600000 },
    ], 0.69),
  ],
};

export function fmtUsd(n: number): string {
  // Win fix (2026-12-02): an exact zero rendered as "$0.0000" — the
  // sub-$1 branch (4 decimals, for tiny prices) caught it. Zero is
  // not a tiny price; it is no money, and reads "$0.00" everywhere
  // (the live calculator's "$0.00 saved", the live Before/after).
  if (n === 0) return "$0.00";
  return n >= 1
    ? `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : `$${n.toFixed(4)}`;
}

export function fmtCompactUsd(n: number): string {
  // Break-ui: the old version stopped at M, so a $1.23T volume rendered
  // as "$1230000.0M". B and T tiers keep huge values compact.
  if (n >= 1_000_000_000_000) return `$${(n / 1_000_000_000_000).toFixed(2)}T`;
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return fmtUsd(n);
}

/**
 * WORST-CASE DATA (break-ui, dev-only) — one realistic worst case per
 * field, spread across the rows (the catalog's "one dataset, many
 * failures"). Loaded only via ?data=worst on the app (a dev-only
 * toggle, never linked from the UI). Values are plausible, not random:
 * a 142% spread (a real delisting gap), a 1-issuer asset, a 0-issuer
 * asset, a very long name, a very long issuer name, a $1.23M price,
 * a 12-issuer asset. The app must render all of these without
 * overflowing, crashing, or showing a wrong number.
 */
export const WORST_CASE_DATA: StockSplitData = {
  source: "demo",
  sourceNote: "Worst-case test data — break-ui fixture. Sample prices for testing only.",
  fetchedAt: new Date().toISOString(),
  assets: [
    // 1. The 142% spread — a delisting gap. The gauge caps at 100%
    // (0–3% scale), the skyline bar is the tallest, the save is huge,
    // and the summit flag flies at the right edge (the max is the
    // last point — the flag's x-clamp gets exercised).
    {
      id: "tesla-inc", symbol: "TSLA", name: "Tesla Inc.", type: "Stock",
      quotes: [
        { issuer: "Backed", token: "xTSLA", network: "Solana", price: 411.9, volume24h: 1210000, marketCap: 27400000, totalTokenized: 11900000 },
        { issuer: "Dinari", token: "dTSLA", network: "Solana", price: 418.2, volume24h: 2980000, marketCap: 61200000, totalTokenized: 27800000 },
        { issuer: "xStocks", token: "TSLAx", network: "Solana", price: 999.0, volume24h: 2650000, marketCap: 55300000, totalTokenized: 24100000 },
      ],
      gapHistory: [2.1, 2.4, 2.2, 2.8, 3.1, 2.9, 3.4, 3.0, 2.7, 3.2, 2.9, 3.1, 3.3, 142.6],
    },
    // 2. The very long name + very long issuer name.
    {
      id: "berkshire-hathaway-b", symbol: "BRK.B", name: "Berkshire Hathaway Inc. Class B Common Stock", type: "Stock",
      quotes: [
        { issuer: "Northwind Industries Holdings Tokenized Securities LLC", token: "xBRKB", network: "Solana", price: 482.1, volume24h: 640000, marketCap: 12100000, totalTokenized: 5800000 },
        { issuer: "Backed", token: "xBRKB", network: "Solana", price: 481.4, volume24h: 410000, marketCap: 8400000, totalTokenized: 3900000 },
      ],
      gapHistory: [1.1, 1.3, 1.2, 1.5, 1.4, 1.6, 1.3, 1.5, 1.7, 1.4, 1.6, 1.5, 1.3, 1.4],
    },
    // 3. The 1-issuer asset — spread 0%, flat history, "1 issuer".
    {
      id: "nvidia-corp", symbol: "NVDA", name: "NVIDIA Corp.", type: "Stock",
      quotes: [
        { issuer: "Backed", token: "xNVDA", network: "Solana", price: 192.3, volume24h: 3120000, marketCap: 68400000, totalTokenized: 30100000 },
      ],
      gapHistory: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    },
    // 4. The 0-issuer asset — no quotes at all. The card and detail
    // must show "No issuers yet", not crash (cheapest/dearest reduce
    // on an empty array throws).
    {
      id: "microsoft-corp", symbol: "MSFT", name: "Microsoft Corp.", type: "Stock",
      quotes: [],
      gapHistory: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    },
    // 5. The huge price + huge volume — the compact formatter's B/T
    // tiers ($1.23M price, $1.23T volume).
    {
      id: "spy-etf", symbol: "SPY", name: "SPDR S&P 500 ETF", type: "ETF",
      quotes: [
        { issuer: "Backed", token: "xSPY", network: "Solana", price: 1234567.89, volume24h: 1230000000000, marketCap: 21400000, totalTokenized: 9600000 },
        { issuer: "Dinari", token: "dSPY", network: "Solana", price: 1234560.12, volume24h: 540000, marketCap: 12800000, totalTokenized: 5400000 },
      ],
      gapHistory: [0.8, 0.9, 0.8, 1.0, 0.9, 0.8, 1.1, 0.9, 0.8, 1.0, 0.9, 0.8, 0.9, 0.8],
    },
    // 6. The 12-issuer asset — a long issuer list in the detail.
    {
      id: "gold-spot", symbol: "XAU", name: "Gold (spot)", type: "Commodity",
      quotes: [
        { issuer: "Backed", token: "xGOLD", network: "Solana", price: 248.3, volume24h: 2210000, marketCap: 47600000, totalTokenized: 21300000 },
        { issuer: "Ondo", token: "XAUMon", network: "Solana", price: 246.9, volume24h: 1340000, marketCap: 28900000, totalTokenized: 12700000 },
        { issuer: "Matrixdock", token: "XAUm", network: "Solana", price: 249.75, volume24h: 1870000, marketCap: 39400000, totalTokenized: 17600000 },
        { issuer: "Dinari", token: "dGOLD", network: "Solana", price: 247.6, volume24h: 980000, marketCap: 21400000, totalTokenized: 9600000 },
        { issuer: "xStocks", token: "GOLDx", network: "Solana", price: 248.9, volume24h: 1120000, marketCap: 24800000, totalTokenized: 10900000 },
        { issuer: "Securitize", token: "sGOLD", network: "Solana", price: 247.2, volume24h: 640000, marketCap: 14200000, totalTokenized: 6100000 },
        { issuer: "RealT", token: "rGOLD", network: "Solana", price: 249.1, volume24h: 720000, marketCap: 15800000, totalTokenized: 6900000 },
        { issuer: "Tokeny", token: "tGOLD", network: "Solana", price: 248.0, volume24h: 510000, marketCap: 11400000, totalTokenized: 4800000 },
        { issuer: "Polymesh", token: "pGOLD", network: "Solana", price: 247.8, volume24h: 460000, marketCap: 10200000, totalTokenized: 4300000 },
        { issuer: "Centrifuge", token: "cGOLD", network: "Solana", price: 248.6, volume24h: 590000, marketCap: 13100000, totalTokenized: 5600000 },
        { issuer: "Maple", token: "mGOLD", network: "Solana", price: 247.4, volume24h: 380000, marketCap: 8600000, totalTokenized: 3600000 },
        { issuer: "Figure", token: "fGOLD", network: "Solana", price: 249.4, volume24h: 670000, marketCap: 14900000, totalTokenized: 6400000 },
      ],
      gapHistory: [1.2, 1.3, 1.1, 1.4, 1.2, 1.3, 1.5, 1.2, 1.4, 1.3, 1.2, 1.4, 1.3, 1.2],
    },
  ],
};

/** Empty test data — the zero-asset state. */
export const EMPTY_DATA: StockSplitData = {
  source: "demo",
  sourceNote: "Empty test data — break-ui fixture. No assets.",
  fetchedAt: new Date().toISOString(),
  assets: [],
};

/** Single-asset test data — the one-card, "1 stock" state. */
export const ONE_DATA: StockSplitData = {
  source: "demo",
  sourceNote: "Single-asset test data — break-ui fixture.",
  fetchedAt: new Date().toISOString(),
  assets: [DEMO_DATA.assets[2]],
};
