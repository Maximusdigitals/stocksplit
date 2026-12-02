// Alert history persistence for StockSplit — mirrors src/lib/watchlist.ts.
// localStorage only, no server sync: a firing is a local event.
// Cap 20 entries, newest first; the same asset+threshold firing again
// within 24h is a duplicate, not a new entry.
export type AlertHistoryEntry = {
  id: string;
  assetId: string;
  symbol: string;
  thresholdPct: number;
  spread: number;
  firedAt: string; // ISO
};

const KEY = "stocksplit-alert-history-v1";
const MAX_ENTRIES = 20;
const DEDUPE_WINDOW_MS = 24 * 60 * 60 * 1000;

export function loadAlertHistory(): AlertHistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AlertHistoryEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAlertHistory(items: AlertHistoryEntry[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(items.slice(0, MAX_ENTRIES)));
  } catch {
    // Storage full/blocked — the in-memory list still works for the session.
  }
}

/**
 * Record a firing. Returns the updated list (newest first, capped at
 * 20) when a new entry was recorded, or null when the same
 * asset+threshold already fired within the last 24h — never invent
 * or seed entries; only real firings reach this function.
 */
export function recordAlertFiring(input: {
  assetId: string;
  symbol: string;
  thresholdPct: number;
  spread: number;
}): AlertHistoryEntry[] | null {
  const now = Date.now();
  const prev = loadAlertHistory();
  const dup = prev.some(
    (e) =>
      e.assetId === input.assetId &&
      e.thresholdPct === input.thresholdPct &&
      now - new Date(e.firedAt).getTime() < DEDUPE_WINDOW_MS,
  );
  if (dup) return null;
  const entry: AlertHistoryEntry = {
    id: `${input.assetId}-${input.thresholdPct}-${now}`,
    assetId: input.assetId,
    symbol: input.symbol,
    thresholdPct: input.thresholdPct,
    spread: input.spread,
    firedAt: new Date(now).toISOString(),
  };
  const next = [entry, ...prev].slice(0, MAX_ENTRIES);
  saveAlertHistory(next);
  return next;
}
