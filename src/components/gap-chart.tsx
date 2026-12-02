// GapChart — the ledger's trace. One series, drawn once on load
// (the pen draws the line: stroke-dashoffset animation, pathLength 1)
// — or, when drawOnScroll is set, drawn by GSAP scrub as the chart
// scrolls into view (see motion.tsx; .ss-trace-scroll). The ink is the
// trace; the accent is the latest reading and the alert line. Gridlines
// and % labels on the left, day labels along the bottom, first/last
// values marked. When a watch threshold is passed, a dashed signal line
// marks it (dashed + labelled, never distinguished by hue alone).
// A screen-reader table carries the same points.
// Mercury 2 (2026-12-02): the chart is interactive — drag (or hover)
// across it and a cursor follows the trace, showing the day and the
// value at that point (data-chart-cursor). The chart also scales
// slightly as it scrolls into view (data-chart-zoom, motion.tsx).
// The cursor is direct manipulation, not autoplay, so it stays under
// prefers-reduced-motion; touch-action pan-y lets vertical page
// scrolls pass while horizontal drags scrub.
import { useId, useState } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

export function GapChart({
  points,
  label,
  thresholdPct,
  drawOnScroll,
}: {
  points: number[];
  label: string;
  thresholdPct?: number;
  drawOnScroll?: boolean;
}) {
  if (points.length < 2) {
    return <p className="text-sm text-muted">{label}</p>;
  }
  const w = 360;
  const h = 180;
  const padL = 44;
  const padR = 12;
  // padT is 34, not 16: the summit flag (ercankeskinx) flies 18 units
  // above the max point, and the max point always sits at the plot top
  // (y(max) = padT by construction), so the flag needs the headroom.
  const padT = 34;
  const padB = 26;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const x = (i: number) => padL + (i / (points.length - 1)) * plotW;
  const y = (v: number) => padT + (1 - (v - min) / span) * plotH;
  const line = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p).toFixed(1)}`)
    .join(" ");
  const area = `${line} L${x(points.length - 1).toFixed(1)},${padT + plotH} L${x(0).toFixed(1)},${padT + plotH} Z`;
  const first = points[0];
  const last = points[points.length - 1];
  const up = last >= first;
  const mid = (min + max) / 2;
  const midIdx = Math.floor(points.length / 2);
  // Summit Orbit (ercankeskinx): the summit is the widest gap in the
  // series — the flag flies there, and the route markers sit at Day 1
  // and Day 7 (never on the summit itself; the flag already marks it).
  const maxIdx = points.indexOf(max);
  const maxX = x(maxIdx);
  const maxY = y(max);
  const flagLabelX = Math.min(Math.max(maxX, 28), w - 28);
  const markerIdx = [0, midIdx].filter((i) => i !== maxIdx);
  // Clip id for the Stillwater contours (unique per chart instance —
  // several GapCharts share a page).
  const clipId = useId().replace(/:/g, "");
  const thresholdY =
    thresholdPct !== undefined && thresholdPct >= min && thresholdPct <= max
      ? y(thresholdPct)
      : null;
  // Drag-to-scrub cursor (Mercury 2): the chart answers the finger.
  // Pointer position maps to the nearest day; a dashed guide, a dot
  // on the trace and a day+value label follow it. Hover scrubs on a
  // mouse; on touch, press-and-drag scrubs (pointer capture keeps
  // the drag on the chart while the finger moves).
  const [cursor, setCursor] = useState<number | null>(null);
  const onScrub = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * w;
    const i = Math.round(((px - padL) / plotW) * (points.length - 1));
    setCursor(Math.max(0, Math.min(points.length - 1, i)));
  };
  return (
    <div data-chart-zoom>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full"
        role="img"
        aria-label={`${label}: ${first.toFixed(2)}% to ${last.toFixed(2)}% over 14 days. Drag across the chart to read a day.`}
        data-chart-scrub
        style={{ touchAction: "pan-y" }}
        onPointerMove={onScrub}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          onScrub(e);
        }}
        onPointerLeave={() => setCursor(null)}
      >
        <defs>
          <clipPath id={`ss-plot-${clipId}`}>
            <rect x={padL} y={padT} width={plotW} height={plotH} />
          </clipPath>
        </defs>
        {/* Gridlines: deduped — a flat series (min = mid = max, e.g. a
            0% spread history) would otherwise stack three identical
            "0.0%" lines and labels on top of each other. */}
        {[...new Set([min, mid, max])].map((v) => (
          <g key={v}>
            <line x1={padL} x2={w - padR} y1={y(v)} y2={y(v)} stroke="var(--color-rule)" strokeWidth="1" />
            <text x={padL - 8} y={y(v) + 3.5} textAnchor="end" fontSize="10" fill="var(--color-muted)" fontFamily="var(--font-outlier)">
              {`${v.toFixed(1)}%`}
            </text>
          </g>
        ))}
        {thresholdY !== null && (
          <g>
            <line x1={padL} x2={w - padR} y1={thresholdY} y2={thresholdY} stroke="var(--color-accent)" strokeWidth="1.5" strokeDasharray="5 4" />
            <text x={w - padR} y={thresholdY - 5} textAnchor="end" fontSize="10" fontWeight="500" fill="var(--color-accent)" fontFamily="var(--font-outlier)">
              {`alert ${thresholdPct!.toFixed(1)}%`}
            </text>
          </g>
        )}
        {/* Stillwater terrain (ercankeskinx): two faint echo contours
            under the trace — the chart as a landscape, the route drawing
            over it. Clipped to the plot so the echoes never touch the
            day labels. Static; the main trace is the moving part. */}
        <g clipPath={`url(#ss-plot-${clipId})`}>
          <path d={line} transform="translate(0 8)" fill="none" stroke="var(--color-ink)" strokeWidth="1.5" opacity="0.1" className="ss-contour" />
          <path d={line} transform="translate(0 16)" fill="none" stroke="var(--color-ink)" strokeWidth="1.5" opacity="0.05" className="ss-contour" />
        </g>
        <path d={area} fill="var(--color-accent)" opacity={0.08} />
        <path
          d={line}
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          pathLength={1}
          className={drawOnScroll ? "ss-trace-scroll" : "ss-trace-line"}
        />
        <circle cx={x(0)} cy={y(first)} r="3.5" fill="var(--color-ink)" />
        <circle cx={x(points.length - 1)} cy={y(last)} r="4.5" fill="var(--color-accent)" stroke="var(--color-paper)" strokeWidth="1.5" />
        <text x={x(points.length - 1)} y={y(last) - 10} textAnchor="end" fontSize="11" fontWeight="500" fill="var(--color-ink)" fontFamily="var(--font-outlier)">
          {`${last.toFixed(2)}%`}
        </text>
        {/* Summit Orbit route markers + flag (ercankeskinx): triangles at
            Day 1 / Day 7, a cobalt pennant at the summit. Scroll charts:
            motion.tsx reveals each one as the draw reaches its point
            (data-xfrac = its share of the route). Mount charts: a CSS
            delay matched to the 1.4s draw. The flag is the summit — the
            widest gap — and the label names it; the value is already
            printed at the last point. */}
        {markerIdx.map((i) => (
          <path
            key={`marker-${i}`}
            d={`M ${x(i).toFixed(1)} ${(y(points[i]) - 9).toFixed(1)} L ${(x(i) + 4).toFixed(1)} ${(y(points[i]) - 2).toFixed(1)} L ${(x(i) - 4).toFixed(1)} ${(y(points[i]) - 2).toFixed(1)} Z`}
            fill="var(--color-ink)"
            className={drawOnScroll ? "ss-route-marker" : "ss-route-marker ss-route-marker-mount"}
            data-route-marker={drawOnScroll ? "" : undefined}
            data-xfrac={drawOnScroll ? (i / (points.length - 1)).toFixed(3) : undefined}
            style={drawOnScroll ? { opacity: 0 } : { animationDelay: `${(0.3 + (i / (points.length - 1)) * 1.1).toFixed(2)}s` }}
          />
        ))}
        <g
          className={drawOnScroll ? "ss-summit-flag" : "ss-summit-flag ss-summit-flag-mount"}
          data-summit-flag={drawOnScroll ? "" : undefined}
          data-xfrac={drawOnScroll ? (maxIdx / (points.length - 1)).toFixed(3) : undefined}
          style={drawOnScroll ? { opacity: 0 } : { animationDelay: `${(0.3 + (maxIdx / (points.length - 1)) * 1.1).toFixed(2)}s` }}
        >
          <line x1={maxX} y1={maxY} x2={maxX} y2={maxY - 18} stroke="var(--color-ink)" strokeWidth="1.5" />
          <path d={`M ${maxX} ${maxY - 18} L ${maxX + 11} ${maxY - 14.5} L ${maxX} ${maxY - 11} Z`} fill="var(--color-accent)" />
          <text x={flagLabelX} y={maxY - 22} textAnchor="middle" fontSize="9" fill="var(--color-muted)" fontFamily="var(--font-outlier)">
            summit
          </text>
        </g>
        {[
          [0, "Day 1"],
          [midIdx, "Day 7"],
          [points.length - 1, "Day 14"],
        ].map(([i, t]) => (
          <text
            key={t}
            x={x(i as number)}
            y={h - 8}
            textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}
            fontSize="10"
            fill="var(--color-muted)"
            fontFamily="var(--font-outlier)"
          >
            {t}
          </text>
        ))}
        {/* Scrub cursor (Mercury 2): dashed guide + dot on the trace +
            day/value label, following the pointer. Rendered last so it
            sits above the trace, the contours and the flag. */}
        {cursor !== null && (
          <g data-chart-cursor>
            <line
              x1={x(cursor)}
              x2={x(cursor)}
              y1={padT}
              y2={padT + plotH}
              stroke="var(--color-accent)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <circle
              cx={x(cursor)}
              cy={y(points[cursor])}
              r="5"
              fill="var(--color-accent)"
              stroke="var(--color-paper)"
              strokeWidth="2"
            />
            <text
              x={Math.min(Math.max(x(cursor), 44), w - 44)}
              y={Math.max(padT, y(points[cursor]) - 12)}
              textAnchor="middle"
              fontSize="10"
              fontWeight="500"
              fill="var(--color-ink)"
              fontFamily="var(--font-outlier)"
            >
              {`Day ${cursor + 1} · ${points[cursor].toFixed(2)}%`}
            </text>
          </g>
        )}
      </svg>
      <table className="sr-only">
        <caption>{`${label} over 14 days, in percent`}</caption>
        <tbody>
          {points.map((p, i) => (
            <tr key={i}>
              <th scope="row">{`Day ${i + 1}`}</th>
              <td>{`${p.toFixed(2)}%`}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-2">
        {up ? (
          <ArrowUpRight className="size-4 shrink-0 text-accent" aria-hidden="true" />
        ) : (
          <ArrowDownRight className="size-4 shrink-0 text-muted" aria-hidden="true" />
        )}
        <span>
          {`${label}: ${first.toFixed(2)}% → ${last.toFixed(2)}% over 14 days`}
        </span>
      </p>
    </div>
  );
}
