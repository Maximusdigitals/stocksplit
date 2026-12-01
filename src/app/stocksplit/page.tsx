// StockSplit — the main app screen.
// The page shell is static (Cache Components is on); all data loads
// client-side from /api/rwas, so live/demo mode is decided at request time.
import type { Metadata } from "next";
import StockSplitApp from "@/components/stocksplit-app";

export const metadata: Metadata = {
  title: "StockSplit — tokenized-stocks arbitrage radar",
  description:
    "Same stock, different issuer, different price. StockSplit compares tokenized stocks, ETFs and gold across issuers on Solana and alerts you when the misprice gap gets wide. CoinGecko Long Tail hackathon entry.",
};

export default function StockSplitPage() {
  return <StockSplitApp />;
}
