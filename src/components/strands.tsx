// Strands — Strandly (ercankeskinx): 320 hairline strands sweeping
// diagonally, the price flow as texture. For StockSplit the strands are
// the flow behind the hero: thin diagonal lines, ivory at 6% opacity,
// drifting visibly (CSS, 32s, ±22px — Mercury 2 made the drift faster
// and wider; the old 60s / ±14px could not be seen). They carry no
// numbers — the numbers live on the skyline bars — so the hero never
// shows the same spread twice.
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
          x1="-10%"
          y1={`${l.y1}%`}
          x2="110%"
          y2={`${l.y2}%`}
          stroke="var(--color-ink)"
          strokeOpacity="0.06"
          strokeWidth="1"
        />
      ))}
    </svg>
  );
}
