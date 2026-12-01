// GET /api/rwas — StockSplit data, server-side only.
//   GET /api/rwas            → full table (live from CoinGecko if a key is set,
//                               otherwise clearly-labelled demo data)
//   GET /api/rwas?id=<rwa-id> → per-asset venue quotes + 14-day chart
// The CoinGecko key lives in the server env only; the browser never sees it.
// 60s in-memory cache keeps us well inside the Demo plan's 100 req/min.
import { NextResponse } from "next/server";
import { getAssetDetail, getStockSplitData } from "@/lib/coingecko";
import type { StockSplitData } from "@/lib/stocksplit";

// NOTE (Next.js 16, Cache Components on): do NOT add
// `export const dynamic = "force-dynamic"` here — it is incompatible with
// cacheComponents and breaks the build. The handler is dynamic anyway:
// the CoinGecko fetch uses cache: "no-store".

let cached: { at: number; data: StockSplitData } | null = null;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (id) {
    const detail = await getAssetDetail(id);
    return NextResponse.json(detail);
  }

  const now = Date.now();
  if (cached && now - cached.at < 60_000) {
    return NextResponse.json(cached.data);
  }
  const data = await getStockSplitData();
  cached = { at: now, data };
  return NextResponse.json(data);
}
