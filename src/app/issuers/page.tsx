// Issuers directory — /issuers. Client component: reads the
// build-time snapshot public/issuers.json (scripts/fetch-rwas.mjs),
// the same BASE pattern as the radar. A failed fetch shows one
// honest line, never invented numbers — zero means "—".
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { fmtCompactUsd, type IssuersData, type IssuerInfo } from "@/lib/stocksplit";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

// A failed detail fetch leaves 0s — zero is "—", never a made-up number.
function fmtOrDash(n: number): string {
  return n === 0 ? "—" : fmtCompactUsd(n);
}

function IssuerCard({ issuer }: { issuer: IssuerInfo }) {
  const shown = issuer.tokens.slice(0, 6);
  const extra = issuer.tokens.length - shown.length;
  return (
    <article
      className="ss-spot rounded-card bg-paper-2 p-6"
      data-spot
      data-stagger-item
    >
      <h2 className="font-display text-lg font-medium leading-snug">{issuer.name}</h2>
      <dl className="mt-4 flex flex-col gap-2 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-muted">Market cap</dt>
          <dd className="font-outlier">{fmtOrDash(issuer.marketCap)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">24h volume</dt>
          <dd className="font-outlier">{fmtOrDash(issuer.volume24h)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted">Tokens</dt>
          <dd className="font-outlier">{issuer.tokenCount === 0 ? "—" : issuer.tokenCount}</dd>
        </div>
      </dl>
      {issuer.tokens.length > 0 && (
        <p className="mt-4 text-sm leading-relaxed text-muted">
          {shown.map((t) => t.symbol).join(" · ")}
          {extra > 0 ? ` · +${extra} more` : ""}
        </p>
      )}
      <Link
        href="/stocksplit"
        data-magnetic
        data-magnetic-strength="4"
        className="mt-4 inline-flex min-h-11 items-center rounded-pill border border-rule-2 bg-paper-3 px-4 text-sm font-medium text-ink hover:bg-paper-2"
      >
        Open the radar
      </Link>
      <span data-spot-glow aria-hidden="true" />
    </article>
  );
}

export default function IssuersPage() {
  const [data, setData] = useState<IssuersData | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch(`${BASE}/issuers.json`)
      .then((res) => {
        if (!res.ok) throw new Error("issuers snapshot missing");
        return res.json() as Promise<IssuersData>;
      })
      .then((json) => {
        if (cancelled) return;
        if (!json || !Array.isArray(json.issuers)) throw new Error("bad snapshot");
        setData(json);
      })
      .catch(() => {
        if (!cancelled) setUnavailable(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const list = data?.issuers ?? [];
    const q = query.trim().toLowerCase();
    const matches = q ? list.filter((i) => i.name.toLowerCase().includes(q)) : list;
    return [...matches].sort((a, b) => b.marketCap - a.marketCap);
  }, [data, query]);

  return (
    <div className="dark ss-dark min-h-screen bg-paper font-sans text-ink">
      {/* Same masthead as the radar — wordmark, no rules. */}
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
              href="/stocksplit"
              className="hidden min-h-11 items-center px-2 text-sm font-medium text-muted hover:text-ink sm:flex"
            >
              Radar
            </Link>
            <span className="hidden rounded-[4px] bg-paper-3 px-2 py-1 text-xs font-medium text-muted md:block">
              Issuers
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

      <main id="main" className="container flex flex-1 flex-col gap-6 py-8 sm:gap-8 sm:py-10">
        <header className="flex flex-col gap-4">
          <p className="running-head micro micro--muted">
            <span>StockSplit · Issuers</span>
          </p>
          <h1 className="font-display text-3xl font-semibold leading-[1.08] tracking-[-0.02em] sm:text-4xl">Issuers</h1>
          <p className="max-w-[65ch] text-base leading-relaxed text-ink-2">
            Every issuer tokenizing stocks, ETFs and gold on the radar.
          </p>
          {data && (
            <p className="text-sm text-muted">{`${data.issuers.length} issuers`}</p>
          )}
        </header>

        {loading && !data && !unavailable && (
          <p className="text-sm text-muted" aria-live="polite">Loading issuers…</p>
        )}
        {unavailable && (
          <p className="rounded-card bg-paper-2 p-6 text-sm leading-relaxed text-muted">
            Issuers list unavailable — the snapshot was built without it.
          </p>
        )}

        {data && (
          <>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search issuers…"
                aria-label="Search issuers"
                className="h-12 rounded-pill border-rule bg-paper-2 pl-10 text-base text-ink placeholder:text-muted"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-stagger-group>
              {filtered.map((issuer) => (
                <IssuerCard key={issuer.id} issuer={issuer} />
              ))}
            </div>
            {filtered.length === 0 && (
              <p className="py-6 text-center text-sm text-muted">No issuers match that search.</p>
            )}
          </>
        )}

        <footer className="pt-5 text-sm leading-relaxed text-muted">
          <p>
            CoinGecko Long Tail hackathon entry. Data by CoinGecko API.
            Not investment advice.
          </p>
        </footer>
      </main>
    </div>
  );
}
