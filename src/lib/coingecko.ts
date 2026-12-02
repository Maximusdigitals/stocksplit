// CoinGecko RWA API — server-side only. The API key never leaves the server:
// the browser only ever talks to our own /api/rwas route handler.
//
// Plan tiers (verified 1 Dec 2026, docs.coingecko.com/changelog + RWA guide):
//   /rwas/list, /rwas/markets, /rwas/{id}, /rwas/issuers/list, /rwas/issuers/{id}
//     → every plan, including the free Demo key.
//   /rwas/{id}/tickers, /rwas/{id}/market_chart
//     → Basic plan and above ($29/mo; the free Analyst plan Long Tail builders
//       claim sits above Basic, so it covers these too).
// Demo key uses https://api.coingecko.com/api/v3 + header x-cg-demo-api-key.
// Paid keys use https://pro-api.coingecko.com/api/v3 + x-cg-pro-api-key.
// Set COINGECKO_API_KEY in .env.local; set COINGECKO_API_BASE to the Pro URL
// only when the key is a paid/Pro key.

import { DEMO_DATA, type IssuerQuote, type RwaAsset, type StockSplitData } from "./stocksplit";

const DEMO_BASE = "https://api.coingecko.com/api/v3";
const DEMO_HEADER = "x-cg-demo-api-key";
const PRO_HEADER = "x-cg-pro-api-key";

function apiConfig(): { base: string; header: string; key: string } | null {
  const key = process.env.COINGECKO_API_KEY;
  if (!key) return null;
  const base = process.env.COINGECKO_API_BASE?.replace(/\/$/, "") || DEMO_BASE;
  return { base, header: base.includes("pro-api") ? PRO_HEADER : DEMO_HEADER, key };
}

async function cgGet<T>(path: string): Promise<{ ok: boolean; status: number; data: T | null }> {
  const cfg = apiConfig();
  if (!cfg) return { ok: false, status: 0, data: null };
  try {
    const res = await fetch(`${cfg.base}${path}`, {
      headers: { [cfg.header]: cfg.key, Accept: "application/json" },
      // Fresh data each request; the route handler adds its own 60s cache.
      cache: "no-store",
    });
    if (!res.ok) return { ok: false, status: res.status, data: null };
    return { ok: true, status: res.status, data: (await res.json()) as T };
  } catch {
    return { ok: false, status: 0, data: null };
  }
}

type RwaMarketRow = {
  id?: string;
  symbol?: string;
  name?: string;
  asset_type?: string;
  // Real /rwas/markets shape (verified 2 Dec 2026 against the live API):
  // prices live under tokenized_market_data, NOT top-level and NOT in a
  // tokens[] array (no row in the 100-row response carries either).
  tokenized_market_data?: {
    current_price?: number;
    market_cap?: number;
    total_volume?: number;
    price_change_percentage_24h?: number;
  };
  current_price?: number;
  market_cap?: number;
  total_volume?: number;
  tokens?: Array<{
    id?: string;
    symbol?: string;
    issuer?: string;
    name?: string;
    current_price?: number;
    market_cap?: number;
    total_volume?: number;
    platform?: string;
    network?: string;
  }>;
};

function typeOf(row: RwaMarketRow): RwaAsset["type"] {
  const t = (row.asset_type || "").toLowerCase();
  if (t.includes("etf")) return "ETF";
  if (t.includes("commod") || t.includes("gold") || t.includes("metal")) return "Commodity";
  if (t.includes("pre-ipo") || t.includes("preipo")) return "Pre-IPO";
  return "Stock";
}

/** Turn one /rwas/markets row into an asset with per-issuer quotes. */
function toAsset(row: RwaMarketRow): RwaAsset | null {
  if (!row.id || !row.symbol || !row.name) return null;
  const pricedTokens = (row.tokens || []).filter(
    (t) => typeof t.current_price === "number" && (t.current_price as number) > 0,
  );
  // Real /rwas/markets shape: one aggregated quote per asset under
  // tokenized_market_data (verified live 2 Dec 2026 — 100/100 rows).
  // Per-issuer prices only exist in /rwas/{id}/tickers (Basic+), so on
  // a Demo key every asset has exactly one "Aggregated" quote and the
  // spread reads 0% — the issuer comparison stays demo until Analyst.
  const tmd = row.tokenized_market_data;
  const aggPrice =
    typeof tmd?.current_price === "number" && (tmd.current_price as number) > 0
      ? (tmd.current_price as number)
      : typeof row.current_price === "number" && row.current_price > 0
        ? row.current_price
        : null;
  // 24h change, live on every plan incl. Demo — the movers sort.
  const change24h =
    typeof tmd?.price_change_percentage_24h === "number"
      ? (tmd.price_change_percentage_24h as number)
      : undefined;
  let quotes: IssuerQuote[];
  if (pricedTokens.length > 0) {
    quotes = pricedTokens.map((t) => ({
      issuer: t.issuer || t.name || t.symbol || "Unknown issuer",
      token: t.symbol || t.id || row.symbol || "",
      network: t.network || t.platform || "Solana",
      price: t.current_price as number,
      volume24h: t.total_volume || 0,
      marketCap: t.market_cap || 0,
      totalTokenized: t.market_cap || 0,
    }));
  } else if (aggPrice !== null) {
    // Aggregated quote only: the markets endpoint aggregates across issuers.
    // Per-issuer prices come from /rwas/{id}/tickers (Basic+).
    quotes = [
      {
        issuer: "Aggregated (all issuers)",
        token: row.symbol,
        network: "Solana",
        price: aggPrice,
        volume24h: tmd?.total_volume ?? row.total_volume ?? 0,
        marketCap: tmd?.market_cap ?? row.market_cap ?? 0,
        totalTokenized: tmd?.market_cap ?? row.market_cap ?? 0,
      },
    ];
  } else {
    return null;
  }
  return {
    id: row.id,
    symbol: row.symbol.toUpperCase(),
    name: row.name,
    type: typeOf(row),
    quotes,
    gapHistory: [], // filled by the detail route from /market_chart when available
    change24h,
  };
}

/** Live fetch of the RWA table. Falls back to demo data on any failure. */
export async function getStockSplitData(): Promise<StockSplitData> {
  const cfg = apiConfig();
  if (!cfg) return { ...DEMO_DATA, fetchedAt: new Date().toISOString() };

  const { ok, status, data } = await cgGet<RwaMarketRow[]>("/rwas/markets?vs_currency=usd");
  if (!ok || !Array.isArray(data)) {
    const reason =
      status === 401 || status === 403
        ? "CoinGecko key was rejected (401/403) — check COINGECKO_API_KEY and that the base URL matches the key type."
        : "CoinGecko API did not answer — showing demo data instead.";
    return { ...DEMO_DATA, sourceNote: `${reason} ${DEMO_DATA.sourceNote}`, fetchedAt: new Date().toISOString() };
  }

  const assets = data
    .map(toAsset)
    .filter((a): a is RwaAsset => a !== null)
    .sort((a, b) => {
      const va = a.quotes.reduce((s, q) => s + q.volume24h, 0);
      const vb = b.quotes.reduce((s, q) => s + q.volume24h, 0);
      return vb - va;
    })
    .slice(0, 24);

  if (assets.length === 0) {
    return { ...DEMO_DATA, fetchedAt: new Date().toISOString() };
  }

  return {
    source: "live",
    sourceNote:
      "Live prices from the CoinGecko API (RWA endpoints). Prices are the aggregated onchain tokenized market, not the underlying spot price. Data by CoinGecko API.",
    fetchedAt: new Date().toISOString(),
    assets,
  };
}

/** Per-asset detail: venue-level quotes from /tickers + chart from /market_chart. */
export async function getAssetDetail(id: string): Promise<{
  quotes: IssuerQuote[] | null;
  chart: number[] | null;
  chartNote: string;
}> {
  const tickers = await cgGet<{ tickers?: Array<{ market?: { name?: string }; last?: number; volume?: number }> }>(
    `/rwas/${encodeURIComponent(id)}/tickers`,
  );
  let quotes: IssuerQuote[] | null = null;
  if (tickers.ok && Array.isArray(tickers.data?.tickers)) {
    const rows = tickers.data.tickers.filter((t) => typeof t.last === "number" && (t.last as number) > 0);
    if (rows.length > 0) {
      quotes = rows.slice(0, 12).map((t) => ({
        issuer: t.market?.name || "Unknown venue",
        token: id,
        network: "Solana",
        price: t.last as number,
        volume24h: t.volume || 0,
        marketCap: 0,
        totalTokenized: 0,
      }));
    }
  }

  const chart = await cgGet<{ prices?: Array<[number, number]> }>(
    `/rwas/${encodeURIComponent(id)}/market_chart?vs_currency=usd&days=14`,
  );
  if (chart.ok && Array.isArray(chart.data?.prices) && (chart.data?.prices?.length || 0) > 1) {
    const prices = (chart.data as { prices: Array<[number, number]> }).prices.map((p) => p[1]);
    // Convert price series into a spread series: % move from the first price.
    const base = prices[0] || 1;
    return {
      quotes,
      chart: prices.map((p) => Math.round(((p - base) / base) * 10000) / 100),
      chartNote: "14-day price move (%) from the CoinGecko market_chart endpoint.",
    };
  }
  return {
    quotes,
    chart: null,
    chartNote:
      tickers.status === 401 || tickers.status === 403 || chart.status === 401 || chart.status === 403
        ? "Tickers + chart need a Basic plan or above (the free Long Tail Analyst plan covers this). Showing the table spread instead."
        : "Live chart unavailable right now — showing the table spread instead.",
  };
}
