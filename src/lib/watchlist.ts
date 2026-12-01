// Watchlist persistence for StockSplit.
// Primary store: localStorage (works with zero setup, incl. the demo).
// Best-effort sync: Supabase table `stocksplit_watchlist` when keys are set.
// SQL (run once in the Supabase SQL editor):
//   create table if not exists stocksplit_watchlist (
//     asset_id text primary key,
//     threshold_pct numeric not null default 2,
//     created_at timestamptz default now()
//   );
// If Supabase is not configured, or the table does not exist yet, the sync
// is skipped silently — localStorage is the source of truth either way.
import { isSupabaseConfigured, supabase } from "./supabase";

export type WatchItem = { assetId: string; thresholdPct: number };

const KEY = "stocksplit-watchlist-v1";

export function loadWatchlist(): WatchItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as WatchItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWatchlist(items: WatchItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    // Storage full/blocked — the in-memory list still works for the session.
  }
  void syncToSupabase(items);
}

async function syncToSupabase(items: WatchItem[]) {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    await supabase.from("stocksplit_watchlist").upsert(
      items.map((i) => ({ asset_id: i.assetId, threshold_pct: i.thresholdPct })),
      { onConflict: "asset_id" },
    );
  } catch {
    // Table missing / offline — localStorage already has the data.
  }
}
