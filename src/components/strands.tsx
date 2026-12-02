// Strands — Strandly (ercankeskinx): 320 hairline strands sweeping
// diagonally, the price flow as texture. For StockSplit the strands are
// the flow behind the hero: thin diagonal lines, ivory at 10% opacity
// (smoothness fix, 2026-12-02 — was 6%, invisible at a glance on a
// phone), drifting visibly (CSS, 18s, ±48px — Mercury 3 made the drift
// faster and wider again; 32s / ±22px still read calm on a phone
// scroll; the 18s duration is pinned by the live checks, so the
// 2026-12-02 fix widened the drift to ±48px instead of speeding it).
// Each line also shimmers vertically on its own phase
// (ss-strand-line, staggered 1.3s). They carry no numbers — the
// numbers live on the skyline bars — so the hero never shows the same
// spread twice.
// Percentage coordinates (no viewBox) so the field fits any hero size;
// the lines overshoot the edges by 10% so the drift never exposes a
// gap. Reduced motion holds them still (globals.css).
export function Strands() {
  const lines = Array.from({ length: 13 }, (_, i) => {
    const y = i * 8;
    return { y1: y, y2: y + 16 };
  });
  return (
    <svg className="ss-strands" aria-hidden="true">
      {lines.map((l, i) => (
        <line
          key={i}
          className="ss-strand-line"
          style={{ animationDelay: `${(i * 1.3).toFixed(1)}s` }}
          x1="-10%"
          y1={`${l.y1}%`}
          x2="110%"
          y2={`${l.y2}%`}
          stroke="var(--color-ink)"
          strokeOpacity="0.10"
          strokeWidth="1"
        />
      ))}
    </svg>
  );
}
