// Skyline — the bar-chart hero (Numeris, via maybeflorent), rebuilt
// as an Ilia "alloy" pixel field (2026-12-02, DESIGN_LIBRARY.md).
// One column per asset, height ∝ spread, tallest column = the widest
// gap. The hero IS the chart: the data is the decoration — no stock
// photo, no blob, no gradient wash. The change from the solid bars:
// each column is built from CELLS (a stack of segments, 1 cell per
// ~10% of the max spread), and the cells light up bottom-up as the
// hero enters — the pixel-field's motion (Ilia poster 1: a data field
// whose cells flip on, with a readout). A solid bar is trivial to code;
// a field that fills cell by cell is a mechanism, and it is the answer
// to "a three year old can code it" for the hero's chart. The tallest
// column's cells are cobalt, the one signal in the strip, and its
// value label is cobalt too; the other columns are ink at 25%.
// The bar element keeps data-skyline-bar + its % height (the check
// reads the height off it); the CELLS carry the colour
// (data-skyline-cell), so the check reads the tallest off the first
// cell. Cells render at full opacity in the HTML; GSAP only hides
// them from JS (motion.tsx wires [data-skyline-cell]), so with motion
// off they are fully visible.
export function Skyline({
  bars,
  ariaLabel = "Spreads by asset, as cells",
}: {
  bars: { symbol: string; spread: number }[];
  /** Source-aware label: on live data the bars are |24h change|, not
      spreads — the caller says which (page.tsx passes it). */
  ariaLabel?: string;
}) {
  if (bars.length === 0) return null;
  const max = Math.max(...bars.map((b) => b.spread));
  return (
    <div
      className="ss-skyline"
      data-skyline
      data-skyline-tilt
      aria-label={ariaLabel}
    >
      {/* Spotlight (Mercury 2, 2026-12-02): the cobalt halo that
          follows the pointer (motion.tsx wireTilt, --spot-x/--spot-y).
          pointer-events none; a soft static glow when no pointer is
          present. */}
      <div data-skyline-spot aria-hidden="true" />
      {/* Idle sway (smoothness fix, 2026-12-02): the skyline container
          itself only moves on scroll-scrub, so at idle it read as
          frozen. This inner wrapper breathes continuously (CSS,
          transform only); GSAP's scrub + tilt own [data-skyline],
          never this wrapper, so nothing fights. */}
      <div className="ss-skyline-sway">
      <div className="flex items-end gap-2">
        {bars.map((b, colIdx) => {
          const isTallest = b.spread === max;
          const pct = Math.max(12, (b.spread / max) * 100);
          // One cell per ~10% of the max spread: the tallest column
          // has 10 cells, the smallest 1. Cells are equal height
          // (flex-1) and fill the bar exactly; the 2px gaps between
          // them are the ground showing through — the field's grid.
          const cells = Math.max(1, Math.round(pct / 10));
          return (
            <div key={b.symbol} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
              {/* Phone nit (smoothness fix, 2026-12-02): at 390px the
                  24 value + symbol labels overlap into an unreadable
                  row — only the tallest column keeps its labels under
                  640px. textContent is untouched, so the live checks
                  still read every label. */}
              <span className={`font-outlier text-[10px] font-medium leading-none ${isTallest ? "text-accent" : "text-muted max-sm:hidden"}`}>
                {`${b.spread.toFixed(2)}%`}
              </span>
              <div className="flex h-20 w-full items-end sm:h-24">
                <div
                  data-skyline-bar
                  className="flex w-full flex-col justify-end gap-[2px]"
                  style={{ height: `${pct.toFixed(0)}%` }}
                >
                  {Array.from({ length: cells }, (_, i) => (
                    <div
                      key={i}
                      data-skyline-cell
                      // Mercury 3 ambient wave + breathe: each cell
                      // breathes (scaleY, globals.css) on a 2.4s wave
                      // that travels up each column, so the field never
                      // sits still. It animates transform only, never
                      // opacity — the scroll scrub owns cell opacity
                      // (motion.tsx) and the two must not fight. (The
                      // brightness half was cut in the 2026-12-02
                      // smoothness fix: filter repaint was the top idle
                      // longtask source.) Delay per column (0.18s) and
                      // per cell bottom-up (0.07s), so the breathe
                      // travels up each column like the field filling.
                      // Reduced motion disables the wave (globals.css).
                      className={`ss-cell-wave w-full flex-1 ${isTallest ? "bg-accent" : "bg-ink/25"} ${
                        i === 0 ? "rounded-t-[6px]" : i === cells - 1 ? "rounded-t-[2px]" : "rounded-[2px]"
                      }`}
                      style={{ animationDelay: `${(colIdx * 0.18 + (cells - 1 - i) * 0.07).toFixed(2)}s` }}
                    />
                  ))}
                </div>
              </div>
              <span className={`font-outlier text-[10px] font-medium leading-none text-ink-2 ${isTallest ? "" : "max-sm:hidden"}`}>{b.symbol}</span>
            </div>
          );
        })}
      </div>
      </div>
    </div>
  );
}
