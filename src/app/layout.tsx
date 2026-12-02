import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./gradients.css";
import { Toaster } from "sonner";
import { Motion } from "@/components/motion";
import { Ambient } from "@/components/ambient";

// Fonts: the Apple system stack is primary (tokens.css) — on Apple
// hardware -apple-system resolves to real SF Pro Display / SF Pro
// Text, including Maxwell's iPhone. SF Pro is never downloaded or
// self-hosted (Apple's licence forbids redistributing it). The Google
// Fonts <link> below loads Inter + IBM Plex Mono ONLY as the
// non-Apple fallback, so the stack still resolves on Linux/Windows/
// Android — and so this VM's Chromium renders the same metrics in
// verification. next/font/google self-hosts woff2 files into
// _next/static/media, and binary woff2 files cannot be pushed to
// GitHub with the snapshot tool, so on GitHub Pages the site would
// fall back to system fonts. The CDN link sidesteps that: no build
// output, real fallback fonts on Pages.
//   Mercury 2 (2026-12-02): -apple-system / "SF Pro Display" /
//   "SF Pro Text" first, Inter as fallback; "SF Mono" first for
//   values, IBM Plex Mono as fallback (ui-monospace sits AFTER it:
//   the generic would shadow the webfont fallback on Linux/Windows
//   and IBM Plex Mono would never load). Prices stay mono,
//   never serif. Fallbacks keep the same roles: display for display,
//   sans for body, mono for numbers.
const FONT_LINK =
  "https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,100..900&family=IBM+Plex+Mono:wght@400;500;600&display=swap";

export const metadata: Metadata = {
  title: "StockSplit — tokenized-stocks arbitrage radar",
  description:
    "Same stock, different issuer, different price. StockSplit compares tokenized stocks, ETFs and gold across issuers on Solana and alerts you when the misprice gap gets wide. CoinGecko Long Tail hackathon entry.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#171721",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href={FONT_LINK} rel="stylesheet" />
      </head>
      <body className="min-h-full flex flex-col">
        <Motion />
        {/* Skip link (web-design-guidelines): the first focusable
            element; lands on #main in both pages. */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-pill focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
        >
          Skip to content
        </a>
        {/* Tetherline thread (ercankeskinx): one dotted line down the
            page edge, filling as you scroll — driven by motion.tsx.
            aria-hidden: decoration; it never takes a touch target. */}
        <div className="ss-thread" aria-hidden="true">
          <div className="ss-thread-fill" data-thread-fill />
        </div>
        {/* Ambient background motion (2026-12-02, Maxwell's explicit
            ask): one fixed layer behind everything, z-0 — below the
            sticky header (z-20), the Vaul sheet (z-50), Sonner toasts
            and the skip link. pointer-events-none, never intercepts
            input; overflow-hidden so the oversized hairlines can
            never cause horizontal overflow. */}
        <Ambient />
        {children}
        {/* Sonner (kevindatas, ask-sonner skill): ONE Toaster, at the
            root, mounted once — never per-page, or every toast
            duplicates. Mercury styling: the card ground, ivory ink,
            hairline rule, cobalt action. bottom-center so it sits
            above the thumb on a phone. Toasts fire from event
            handlers in stocksplit-app.tsx (star / threshold), never
            from effects — effects double-fire under StrictMode. */}
        <Toaster
          position="bottom-center"
          theme="dark"
          gap={8}
          duration={4000}
          toastOptions={{
            style: {
              background: "#1e1e2a",
              color: "#ededf3",
              border: "1px solid #262633",
              borderRadius: "12px",
              fontFamily: "var(--font-sans)",
            },
            classNames: {
              actionButton: "bg-[#5266eb]! text-white!",
            },
          }}
        />
      </body>
    </html>
  );
}
