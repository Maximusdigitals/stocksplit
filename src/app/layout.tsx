import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./gradients.css";

// Fonts load from Google Fonts at runtime (a <link>, not next/font):
// next/font/google self-hosts woff2 files into _next/static/media, and
// binary woff2 files cannot be pushed to GitHub with the snapshot tool,
// so on GitHub Pages the site fell back to system fonts — and, worse,
// the old --font-sans variable was self-referential (var(--font-sans)),
// which is invalid CSS and collapsed to the browser's default serif.
// The CDN link sidesteps both: no build output, real fonts on Pages.
//   Display/headlines — Space Grotesk (tight, bold grotesque)
//   Body/UI           — Inter
//   Prices/spreads    — IBM Plex Mono (tabular numerals)
// Fallbacks are sans/mono only — serif must never appear.
const FONT_LINK =
  "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&family=IBM+Plex+Mono:wght@500;600;700&display=swap";

export const metadata: Metadata = {
  title: "StockSplit — tokenized-stocks arbitrage radar",
  description:
    "Same stock, different issuer, different price. StockSplit compares tokenized stocks, ETFs and gold across issuers on Solana and alerts you when the misprice gap gets wide. CoinGecko Long Tail hackathon entry.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#081120",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href={FONT_LINK} rel="stylesheet" />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
