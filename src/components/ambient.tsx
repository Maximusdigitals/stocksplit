// Ambient — site-wide background motion (2026-12-02, Maxwell's explicit
// ask: "a little bit of movement in the background of the site itself…
// so the site is more dynamic"). The first motion that exists on EVERY
// page, behind everything. A texture, not a second hero — restrained
// and Mercury-safe (DESIGN.md rule 5's counter-rule cuts decorative
// motion that carries no information; this one addition is authorised
// by that explicit user ask, and kept to 5–8% opacity so it reads as
// texture).
//
// Contents, transform/opacity only — never layout properties:
//   (a) 9 thin diagonal cobalt hairlines (the hero strands' site-wide
//       cousin — strands.tsx is ivory 6% in the hero; these are cobalt
//       6% everywhere). Oversized ±10% past the edges so the drift
//       never exposes a gap. Carries [data-ambient-drift] — GSAP
//       drives it (motion.tsx wireAmbient: ticker x-drift + scroll
//       y-drift). The ss-ambient-drift CSS animation is the NO-JS
//       fallback only: wireAmbient sets animation:none when it takes
//       over (same pattern as wireTape), so CSS and GSAP never fight
//       over the same transform.
//   (b) Three soft cobalt dots, slow CSS breathe/drift keyframes
//       (26–32s, transform/opacity only). No gradients, no glass.
//   (c) A grain-shift layer reusing the existing .ss-grain dot pattern
//       (radial-gradient dots, not a wash) with a slow
//       background-position keyframe (60s).
// NO decorative gradient washes, NO glass, NO new hues — cobalt +
// ivory only. NOTE: the dots use explicit #5266eb, not bg-accent —
// the --accent token is #1e1e2a (card ground), not cobalt; bg-accent
// would paint dark-grey blobs. bg-primary would also resolve to
// cobalt, but the literal keeps the colour unmistakable.
// Fixed, z-0 (below the sticky header z-20, the Vaul sheet z-50,
// Sonner toasts and the skip link), pointer-events-none, and
// overflow-hidden so the oversized SVG can never cause horizontal
// overflow. With JS off the layer renders static except for the CSS
// keyframes, which still run — intended. Under reduced motion the
// keyframes are disabled (globals.css) and wireAmbient never starts.
export function Ambient() {
  const lines = Array.from({ length: 9 }, (_, i) => {
    const y = i * 12;
    return { y1: y, y2: y + 20 };
  });
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* (a) Cobalt hairlines — GSAP-driven ([data-ambient-drift]). */}
      <svg
        data-ambient-drift
        className="ss-ambient-drift absolute -left-[10%] -top-[10%] h-[120%] w-[120%]"
        aria-hidden="true"
      >
        {lines.map((l, i) => (
          <line
            key={i}
            x1="-10%"
            y1={`${l.y1}%`}
            x2="110%"
            y2={`${l.y2}%`}
            stroke="#5266eb"
            strokeOpacity="0.06"
            strokeWidth="1"
          />
        ))}
      </svg>
      {/* (b) Three soft cobalt dots — slow CSS breathe (26–32s).
          Inline opacity 0.06 is the reduced-motion / no-animation
          fallback: the breathe keyframe overrides it while running,
          and when the animation is disabled the dot rests at 0.06
          instead of full opacity. */}
      <div
        data-ambient-dot
        className="ss-ambient-dot absolute left-[6%] top-[10%] h-56 w-56 rounded-full bg-[#5266eb] blur-3xl"
        style={{ opacity: 0.06, animationDuration: "26s" }}
      />
      <div
        data-ambient-dot
        className="ss-ambient-dot absolute right-[4%] top-[48%] h-72 w-72 rounded-full bg-[#5266eb] blur-3xl"
        style={{ opacity: 0.05, animationDuration: "29s", animationDelay: "-9s" }}
      />
      <div
        data-ambient-dot
        className="ss-ambient-dot absolute bottom-[8%] left-[32%] h-64 w-64 rounded-full bg-[#5266eb] blur-2xl"
        style={{ opacity: 0.07, animationDuration: "32s", animationDelay: "-17s" }}
      />
      {/* (c) Grain shift — the existing .ss-grain dot pattern, drifting. */}
      <div data-ambient-grain className="ss-grain ss-ambient-grain" aria-hidden="true" />
    </div>
  );
}
