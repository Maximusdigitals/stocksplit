// fetch-rwas.mjs — build-time CoinGecko snapshot for StockSplit.
//
// GitHub Pages has no server, so the live site cannot call CoinGecko
// with a secret key. This script fetches the RWA table (and, when the
// key's plan allows it, the 14-day chart per asset) at build time and
// writes public/rwas.json — the exact shape the client already
// consumes from /api/rwas. The client tries rwas.json first, then
// /api/rwas (dev server), then the demo data in its bundle.
//
// Run once the key arrives:
//   COINGECKO_API_KEY=<key> node scripts/fetch-rwas.mjs && npm run build
// or put the key in .env.local (COINGECKO_API_KEY=...) and run:
//   node scripts/fetch-rwas.mjs && npm run build
// For a Pages export, run the fetch BEFORE the export build, with
// GITHUB_PAGES=true NEXT_PUBLIC_BASE_PATH=/stocksplit — the snapshot
// is copied into out/ with the rest of public/ and ships on gh-pages.
//
// Plan tiers (verified 1 Dec 2026): /rwas/markets works on EVERY plan
// including the free Demo key. /rwas/{id}/tickers and
// /rwas/{id}/market_chart need Basic plan and above — the free Long
// Tail Analyst plan covers them, the Demo key does not. The script
// fetches what the key allows and records per-section freshness in the
// JSON (sections: prices / charts / tickers) so the badge never lies:
// table prices can be live while the 14-day charts stay on demo.
//
// Safety: the API key is NEVER written to any output file, never
// printed (not even partially), and never leaves this process except
// in the Authorization header to CoinGecko. The script fails loudly
// (non-zero exit, clear message) when no key is set or the API call
// fails, and writes nothing — the build then still passes on demo data.
// The output file is public (it ships on gh-pages), so it must contain
// prices only, never credentials — see the key-leak check in STOCKSPLIT.md.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_PATH = path.join(ROOT, "public", "rwas.json");
const DEMO_BASE = "https://api.coingecko.com/api/v3";
const DEMO_HEADER = "x-cg-demo-api-key";
const PRO_HEADER = "x-cg-pro-api-key";
// Demo plan: 100 req/min. 1 markets + up to 24 charts + 1 tickers probe
// = 26 calls, sequential with a pause — comfortably inside the limit.
const CALL_GAP_MS = 200;
const REQUEST_TIMEOUT_MS = 20_000;
const MAX_ASSETS = 24;

function fail(message) {
  console.error(`fetch-rwas: ERROR: ${message}`);
  process.exit(1);
}

// .env.local parser (env vars win). Only COINGECKO_API_KEY and
// COINGECKO_API_BASE are read; nothing else from the file is used.
function readDotEnvLocal() {
  const out = {};
  const p = path.join(ROOT, ".env.local");
  if (!fs.existsSync(p)) return out;
  for (const line of fs.readFileSync(p, "utf-8").split("\n")) {
    const m = line.match(/^\s*(COINGECKO_API_KEY|COINGECKO_API_BASE)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    out[m[1]] = v;
  }
  return out;
}

const dotEnv = readDotEnvLocal();
const KEY = process.env.COINGECKO_API_KEY || dotEnv.COINGECKO_API_KEY || "";
const BASE_URL = (process.env.COINGECKO_API_BASE || dotEnv.COINGECKO_API_BASE || DEMO_BASE).replace(/\/$/, "");

if (!KEY) {
  fail(
    "COINGECKO_API_KEY is not set (env var or .env.local). " +
      "Get a free Demo key from https://www.coingecko.com/en/api/pricing " +
      "or claim the free Analyst plan on the Long Tail hackathon page, " +
      "then re-run: COINGECKO_API_KEY=<key> node scripts/fetch-rwas.mjs. " +
      "No snapshot was written — the site still builds on demo data.",
  );
}

const HEADER = BASE_URL.includes("pro-api") ? PRO_HEADER : DEMO_HEADER;

async function cgGet(pathname) {
  const res = await fetch(`${BASE_URL}${pathname}`, {
    headers: { [HEADER]: KEY, Accept: "application/json" },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) return { ok: false, status: res.status, data: null };
  return { ok: true, status: res.status, data: await res.json() };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// --- Transform: kept in sync with src/lib/coingecko.ts (toAsset) —
// same mapping, plain JS so node can run it without a TS loader. ---

function typeOf(row) {
  const t = (row.asset_type || "").toLowerCase();
  if (t.includes("etf")) return "ETF";
  if (t.includes("commod") || t.includes("gold") || t.includes("metal")) return "Commodity";
  if (t.includes("pre-ipo") || t.includes("preipo")) return "Pre-IPO";
  return "Stock";
}

function toAsset(row) {
  if (!row.id || !row.symbol || !row.name) return null;
  const pricedTokens = (row.tokens || []).filter(
    (t) => typeof t.current_price === "number" && t.current_price > 0,
  );
  // Real /rwas/markets shape (verified live 2 Dec 2026 — 100/100 rows):
  // prices live under tokenized_market_data, NOT top-level and NOT in a
  // tokens[] array. Per-issuer prices only exist in /rwas/{id}/tickers
  // (Basic+), so on a Demo key every asset has exactly one "Aggregated"
  // quote and the spread reads 0% — the issuer comparison stays demo
  // until the Analyst key lands.
  const tmd = row.tokenized_market_data;
  const aggPrice =
    typeof tmd?.current_price === "number" && tmd.current_price > 0
      ? tmd.current_price
      : typeof row.current_price === "number" && row.current_price > 0
        ? row.current_price
        : null;
  // 24h change, live on every plan incl. Demo — the movers sort.
  const change24h =
    typeof tmd?.price_change_percentage_24h === "number"
      ? tmd.price_change_percentage_24h
      : undefined;
  let quotes;
  if (pricedTokens.length > 0) {
    quotes = pricedTokens.map((t) => ({
      issuer: t.issuer || t.name || t.symbol || "Unknown issuer",
      token: t.symbol || t.id || row.symbol || "",
      network: t.network || t.platform || "Solana",
      price: t.current_price,
      volume24h: t.total_volume || 0,
      marketCap: t.market_cap || 0,
      totalTokenized: t.market_cap || 0,
    }));
  } else if (aggPrice !== null) {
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
    gapHistory: [], // filled below from /market_chart when the plan allows
    change24h,
  };
}

const BASIC_PLAN_NOTE =
  "Tickers + chart need a Basic plan or above (the free Long Tail Analyst plan covers this). Showing the table spread instead.";
const CHART_LIVE_NOTE = "14-day price move (%) from the CoinGecko market_chart endpoint.";

// --- Issuers directory: /rwas/issuers/list + /rwas/issuers/{id} ---
// Both endpoints work on the free Demo key (verified live 2 Dec 2026:
// 34 issuers; detail carries market_cap, volume_24h and tokens[]).
// The list gives id + name only; the detail adds market cap, 24h
// volume and the tokens (id/symbol/name, capped at 12 stored — the
// count is the full length). Only what the API returns, nothing
// invented. A failed issuers fetch warns and skips issuers.json — it
// never fails the price snapshot.
const ISSUERS_OUT_PATH = path.join(ROOT, "public", "issuers.json");
const MAX_STORED_TOKENS = 12;

async function fetchIssuers() {
  const list = await cgGet("/rwas/issuers/list");
  if (!list.ok || !Array.isArray(list.data)) {
    console.log(
      `fetch-rwas: WARN: /rwas/issuers/list failed (HTTP ${list.status}) — skipping issuers.json`,
    );
    return null;
  }
  const issuers = [];
  for (const row of list.data) {
    if (!row.id || !row.name) continue;
    await sleep(CALL_GAP_MS);
    const detail = await cgGet(`/rwas/issuers/${encodeURIComponent(row.id)}`);
    const d = detail.ok ? detail.data : null;
    const tokens = Array.isArray(d?.tokens) ? d.tokens : [];
    issuers.push({
      id: row.id,
      name: row.name,
      marketCap: typeof d?.market_cap === "number" ? d.market_cap : 0,
      volume24h: typeof d?.volume_24h === "number" ? d.volume_24h : 0,
      tokenCount: tokens.length,
      tokens: tokens.slice(0, MAX_STORED_TOKENS).map((t) => ({
        id: t.id || "",
        symbol: t.symbol || "",
        name: t.name || "",
      })),
    });
  }
  return issuers;
}

async function main() {
  console.log("fetch-rwas: fetching /rwas/markets (vs_currency=usd) …");
  const markets = await cgGet("/rwas/markets?vs_currency=usd");
  if (!markets.ok || !Array.isArray(markets.data)) {
    const hint =
      markets.status === 401 || markets.status === 403
        ? "CoinGecko rejected the key (401/403) — check COINGECKO_API_KEY and that COINGECKO_API_BASE matches the key type (Demo key → api.coingecko.com, paid key → pro-api.coingecko.com)."
        : `CoinGecko API did not answer (HTTP ${markets.status || "no response"}).`;
    fail(`${hint} No snapshot was written — the site still builds on demo data.`);
  }

  const assets = markets.data
    .map(toAsset)
    .filter((a) => a !== null)
    .sort((a, b) => {
      const va = a.quotes.reduce((s, q) => s + q.volume24h, 0);
      const vb = b.quotes.reduce((s, q) => s + q.volume24h, 0);
      return vb - va;
    })
    .slice(0, MAX_ASSETS);

  if (assets.length === 0) {
    fail("CoinGecko returned no usable RWA assets (empty /rwas/markets). No snapshot was written — the site still builds on demo data.");
  }

  // 14-day chart per asset — Basic plan and above only. A 401/403 means
  // a Demo key: charts stay demo, the table is still live. Any other
  // failure leaves that asset's chart demo too, and says so.
  let chartsLive = 0;
  let chartPlanBlocked = false;
  for (const asset of assets) {
    await sleep(CALL_GAP_MS);
    const chart = await cgGet(
      `/rwas/${encodeURIComponent(asset.id)}/market_chart?vs_currency=usd&days=14`,
    );
    if (chart.ok && Array.isArray(chart.data?.prices) && chart.data.prices.length > 1) {
      const prices = chart.data.prices.map((p) => p[1]);
      const base = prices[0] || 1;
      asset.gapHistory = prices.map((p) => Math.round(((p - base) / base) * 10000) / 100);
      asset.chartNote = CHART_LIVE_NOTE;
      chartsLive += 1;
    } else {
      asset.gapHistory = [];
      if (chart.status === 401 || chart.status === 403) {
        chartPlanBlocked = true;
        asset.chartNote = BASIC_PLAN_NOTE;
      } else {
        asset.chartNote = "Live chart unavailable right now — showing the table spread instead.";
      }
    }
  }

  // Tickers probe (first asset only): tells us whether the key's plan
  // covers the Basic+ endpoints at all — the Analyst-vs-Demo signal.
  // The snapshot's issuer quotes already come from /rwas/markets, so
  // tickers are probed, not fetched per asset.
  let tickersLive = false;
  if (assets.length > 0) {
    await sleep(CALL_GAP_MS);
    const tickers = await cgGet(`/rwas/${encodeURIComponent(assets[0].id)}/tickers`);
    tickersLive = tickers.ok && Array.isArray(tickers.data?.tickers);
  }

  // Issuers directory (best effort — never blocks the price snapshot).
  const issuers = await fetchIssuers();
  if (issuers) {
    const issuersDoc = { source: "live", fetchedAt: new Date().toISOString(), issuers };
    const tmpIssuers = `${ISSUERS_OUT_PATH}.tmp-${process.pid}`;
    fs.writeFileSync(tmpIssuers, JSON.stringify(issuersDoc, null, 2) + "\n", "utf-8");
    fs.renameSync(tmpIssuers, ISSUERS_OUT_PATH);
    console.log(
      `fetch-rwas: wrote ${path.relative(ROOT, ISSUERS_OUT_PATH)} (${issuers.length} issuers)`,
    );
  }

  const fetchedAt = new Date().toISOString();
  const chartsStatus = chartsLive === assets.length ? "live" : chartsLive > 0 ? "partial" : "demo";
  const chartNote =
    chartsStatus === "live"
      ? " 14-day charts are live for every asset."
      : chartsStatus === "partial"
        ? ` 14-day charts are live for ${chartsLive} of ${assets.length} assets; the rest show the table spread.`
        : chartPlanBlocked
          ? " 14-day charts need a Basic plan or above (the free Long Tail Analyst plan covers this) — showing the table spread instead."
          : " 14-day charts are unavailable right now — showing the table spread instead.";

  const snapshot = {
    source: "live",
    sourceNote:
      "Live prices from the CoinGecko API (RWA endpoints). Prices are the aggregated onchain tokenized market, not the underlying spot price. Data by CoinGecko API." +
      (tickersLive
        ? ""
        : " Issuer spreads need the Analyst plan (per-issuer prices are Basic+) — the table shows the live aggregated price per asset, spreads read 0% until then.") +
      chartNote,
    fetchedAt,
    assets,
    sections: {
      prices: "live",
      charts: chartsStatus,
      tickers: tickersLive ? "live" : "demo",
    },
  };

  // Atomic write: temp file, then rename — a failed run never leaves a
  // half-written snapshot behind. The file is public (ships on
  // gh-pages): prices only, no credentials — the key is never in it.
  const tmpPath = `${OUT_PATH}.tmp-${process.pid}`;
  fs.writeFileSync(tmpPath, JSON.stringify(snapshot, null, 2) + "\n", "utf-8");
  fs.renameSync(tmpPath, OUT_PATH);

  console.log(`fetch-rwas: wrote ${path.relative(ROOT, OUT_PATH)} (${fs.statSync(OUT_PATH).size} bytes)`);
  console.log(`fetch-rwas: ${assets.length} assets, prices live, charts ${chartsStatus} (${chartsLive}/${assets.length}), tickers ${tickersLive ? "live" : "demo"} (plan: ${tickersLive ? "Basic+ (Analyst covers this)" : "Demo key — Basic+ endpoints blocked"})`);
  console.log(`fetch-rwas: fetchedAt ${fetchedAt}`);
}

main().catch((err) => fail(`unexpected error: ${err && err.message ? err.message : String(err)}`));
