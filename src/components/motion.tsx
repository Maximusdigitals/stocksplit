// Motion — Lenis smooth scroll + GSAP ScrollTrigger (Mercury rebuild,
// 2026-12-02). Maxwell's brief: the site must be DYNAMIC — smooth,
// moving text that travels and vanishes on scroll, lots of motion
// graphics. Static polish alone read as "something a three year old
// can technically code".
//
// Stack: gsap 3.15 + lenis 1.3, installed from the npm registry
// (NOT from the motion-skills clones on disk — those failed an
// execution-risk check and are never copied into the repo).
// Motion personality: Premium (motion-design-skill) — 350–600ms,
// cubic-bezier(0.16,1,0.3,1) signature easing, 0% overshoot, one
// consistent entrance pattern. Three motion moments maximum, from the
// saved scrolltide prompts (duplicates/scrolltide/prompts.md):
//   (1) scroll hero, one move — the headline lines travel and vanish;
//   (2) the gap trace draws as you scroll to it (prompt 01/08);
//   (3) the tape loops at honest speed, ~85px/s (prompt 04) —
//       CSS-driven since the 2026-12-02 smoothness fix (the JS
//       driver used to write its transform every frame).
// Everything else is entrance choreography on the same easing:
// section reveals, count-up figures, staggered cards, alert entrance.
//
// How it wires: data attributes, so page.tsx / stocksplit-app.tsx stay
// declarative and logic-free:
//   data-hero-line   — one H1 line: enters from its mask, then travels
//                      up and vanishes as the hero scrolls away (scrub)
//   data-hero-fade   — lead + CTAs: enter, then fade with the hero
//   data-hero-panel  — the record panel: gentle counter-parallax + a
//                      4° scroll-fold (Madeline, maybeflorent)
//   data-reveal      — any block: y 24 + fade on entering the viewport
//   data-count="1.98" data-count-decimals="2" data-count-prefix="$"
//                      — a figure that counts up once when it enters
//   .ss-trace-scroll  — a GapChart trace: draws (scrub) as it scrolls
//                      into view. Charts that mount fresh (the Trace
//                      moment tab) use .ss-trace-line instead and draw
//                      on mount via CSS. The same draw progress reveals
//                      the Summit route markers + flag ([data-route-
//                      marker] / [data-summit-flag], data-xfrac = share
//                      of the route) as the trace reaches each one.
//   data-stagger-group > [data-stagger-item] — cards enter in a wave
//                      (0.06s stagger, 500ms total budget), converging
//                      from alternating sides (locus swarm, ercankeskinx)
//   [data-skyline-bar] — the Numeris bar-chart hero: bars grow from
//                      the baseline as the hero enters, staggered.
//   [data-thread-fill] — the Tetherline thread (layout.tsx): a dotted
//                      line down the page edge, filling with scroll.
//   [data-text-reveal] — Magic UI text-reveal recipe, in GSAP: the
//                      story line lights up word by word as it scrolls
//                      through, dims back on the way down.
//   .ss-tape-track    — Magic UI scroll-based-velocity recipe, in
//                      GSAP: the tape's speed follows scroll velocity
//                      (base 30px/s + a clamped velocity boost,
//                      reversing on a fast scroll-up). The CSS marquee
//                      stays as the no-JS fallback.
//   [data-highlight]  — Magic UI highlighter recipe (rough-notation):
//                      a hand-drawn cobalt underline that draws itself
//                      when the phrase scrolls into view.
//   [data-spot]        — Mercury 3 pointer spotlight: a cobalt halo
//                      ([data-spot-glow] child) follows the pointer
//                      across asset cards, moment panels, readings
//                      tiles and the record panel. Mouse/pen only —
//                      touch never triggers it.
//   [data-magnetic]    — Mercury 3 magnetic press: CTAs and star
//                      buttons lean toward the pointer (up to
//                      data-magnetic-strength px) and press to
//                      data-magnetic-press scale. quickTo-smoothed.
//   [data-travel]      — Mercury 3 section transitions that travel:
//                      a block slides in from the side (data-travel
//                      left/right, ±32px + 24px y) instead of just
//                      fading up. One direction per section.
//   [data-parallax]    — Mercury 3 extra parallax layers: the element
//                      drifts yPercent ±speed/2 across its own viewport
//                      transit (data-parallax-speed), so strands,
//                      grain and content move at different rates.
//   The Magic UI components themselves are NOT imported: they are
//   built on the `motion` package, and this build has one animation
//   engine (GSAP + Lenis), not two. The recipes are the value; the
//   engine stays single. Declined, with reasons, in PRODUCT.md:
//   number-ticker (the GSAP count-up already does it — Mercury 3
//   gives it an overshoot + pop instead), marquee (the tape IS the
//   marquee), light-rays / shine-border / border-beam (Mercury 3,
//   declined AGAIN: a gradient border is a decorative gradient —
//   DESIGN.md bans them; the record panel's signature is the pointer
//   spotlight instead), scroll-progress (the thread already owns
//   scroll progress), text-animate / hyper-text / word-rotate /
//   typing-animation (the hero lines already have their entrance +
//   vanish), animated-list (data-stagger covers it),
//   animated-circular-progress-bar (the edge gauge is the one
//   gauge), magic-card (desktop-only hover; phone-first), confetti
//   (wrong tone for an alert firing), animated-beam (the race bars
//   already show the issuer flow).
// Content mounts dynamically (the app fetches data client-side), so a
// MutationObserver wires anything that appears later. Nothing is ever
// hidden in the HTML: GSAP only sets initial hidden states from JS,
// so with JS off, motion off, or the import failed, every number,
// line and card renders in its final state. Reduced motion skips
// Lenis + GSAP entirely (the thread still reflects scroll position
// via a plain listener; markers/flags render revealed).
//
// DIAGNOSTIC NOTE (2026-12-02): the first version of this file crashed
// the renderer a few seconds after load (JS-on evaluate timeout, tab
// closes; JS-off and Motion-disabled both fine). The cause was the
// MutationObserver: every ScrollTrigger.refresh() inside the observer
// callback re-measured triggers while count-up textContent writes
// kept firing childList mutations, and the observer re-ran scan +
// refresh on each one — a feedback loop that ran the main thread
// into the ground. Fix: the observer NEVER calls ScrollTrigger.refresh()
// on mutation; it only wires newly added elements, and refresh is
// debounced (single rAF) after wiring batches. Do not re-add an
// unguarded refresh() inside the observer.
"use client";

import { useEffect } from "react";

type LenisLike = {
  on: (event: string, cb: () => void) => void;
  raf: (time: number) => void;
  destroy: () => void;
  scrollTo: (target: string | number, opts?: { offset?: number }) => void;
  velocity: number;
  isScrolling: boolean | string;
  time: number;
};

export function Motion() {
  useEffect(() => {
    // Tape pauses when the tab is hidden (scrolltide prompt 04) —
    // this runs even when the rest of motion is off.
    const onVisibility = () => {
      document
        .querySelectorAll(".ss-tape")
        .forEach((t) => t.classList.toggle("ss-tape-paused", document.hidden));
    };
    document.addEventListener("visibilitychange", onVisibility);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // No motion: traces fully drawn (CSS does the same), tape static,
      // everything in its final state — including the route markers and
      // the summit flag, which otherwise start at opacity 0.
      document
        .querySelectorAll<SVGPathElement>(".ss-trace-scroll")
        .forEach((p) => {
          p.style.strokeDashoffset = "0";
        });
      document
        .querySelectorAll<SVGElement>("[data-route-marker], [data-summit-flag]")
        .forEach((m) => {
          m.style.opacity = "1";
        });
      // Mercury 3: the Stillwater contours and the area wash are part
      // of the draw — under reduced motion they render fully drawn.
      document
        .querySelectorAll<SVGPathElement>(".ss-contour-scroll")
        .forEach((p) => {
          p.style.strokeDashoffset = "0";
        });
      document
        .querySelectorAll<SVGPathElement>(".ss-area-wash")
        .forEach((p) => {
          p.style.opacity = "0.08";
        });
      // The highlighter is a drawn underline, not motion — it still
      // draws, instantly (animationDuration 0), so the emphasis is
      // present without the animation. The story line stays plain
      // text (no word split) and the tape stays static (its CSS
      // animation is disabled by the reduced-motion rules).
      void import("rough-notation")
        .then(({ annotate }) => {
          document.querySelectorAll<HTMLElement>("[data-highlight]").forEach((el) => {
            annotate(el, {
              type: "underline",
              color: "#5266eb",
              strokeWidth: 2,
              padding: 2,
              iterations: 2,
              animationDuration: 0,
            }).show();
          });
        })
        .catch(() => undefined);
      // The thread is a progress indicator, not an animation: it still
      // reflects the scroll position, driven by a plain listener. The
      // fill is revealed by clip-path (GPU, dots undistorted — see
      // globals.css), not by height (a layout property).
      const fill = document.querySelector<HTMLElement>("[data-thread-fill]");
      const onScroll = () => {
        if (!fill) return;
        const max = document.body.scrollHeight - window.innerHeight;
        const p = max > 0 ? window.scrollY / max : 0;
        fill.style.clipPath = `inset(0 0 ${((1 - p) * 100).toFixed(1)}% 0)`;
      };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      return () => {
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("scroll", onScroll);
      };
    }

    let lenis: LenisLike | null = null;
    let cancelled = false;
    let innerCleanup: (() => void) | null = null;
    // Small listeners registered by individual wirings (tape resize);
    // innerCleanup runs them all.
    const extraCleanups: Array<() => void> = [];

    const showTraces = () => {
      document
        .querySelectorAll<SVGPathElement>(".ss-trace-scroll")
        .forEach((p) => {
          p.style.strokeDashoffset = "0";
        });
      document
        .querySelectorAll<SVGElement>("[data-route-marker], [data-summit-flag]")
        .forEach((m) => {
          m.style.opacity = "1";
        });
      // Mercury 3: contours + area wash render fully drawn when GSAP
      // never runs, like the trace itself.
      document
        .querySelectorAll<SVGPathElement>(".ss-contour-scroll")
        .forEach((p) => {
          p.style.strokeDashoffset = "0";
        });
      document
        .querySelectorAll<SVGPathElement>(".ss-area-wash")
        .forEach((p) => {
          p.style.opacity = "0.08";
        });
    };

    void (async () => {
      try {
        const [{ default: gsap }, { ScrollTrigger }, { default: Lenis }] =
          await Promise.all([
            import("gsap"),
            import("gsap/ScrollTrigger"),
            import("lenis"),
          ]);
        if (cancelled) return;
        gsap.registerPlugin(ScrollTrigger);

        // Scrolltide single-loop engine (2026-12-02): Lenis at lerp
        // 0.09 — the measured value from 317 Scrolltide builds (was
        // 0.1). One rAF loop runs the page: GSAP's ticker drives
        // Lenis (below) and every ScrollTrigger; nothing else spins
        // its own loop while scrolling.
        //
        // Rest gate (smoothness fix, 2026-12-02): at rest the ticker
        // must do NO work — Lenis' raf is only called while a scroll
        // is in flight. Wheel / touch / key / anchor / any Lenis
        // scroll event wakes it; once Lenis reports settled
        // (isScrolling false, velocity ~0) the gate sleeps again.
        // Native scrolls (window.scrollTo, scrollIntoView) sync
        // Lenis via its own listener and ScrollTrigger via its own,
        // so they need no wake — but Lenis still emits 'scroll' for
        // them, which wakes the gate for the 400ms settle window.
        lenis = new Lenis({ lerp: 0.09, smoothWheel: true }) as LenisLike;
        lenis.on("scroll", ScrollTrigger.update);
        // Rest gate (smoothness fix, 2026-12-02): at rest the ticker
        // must do NO work — Lenis' raf is only called while a scroll
        // is in flight. Wheel / touch / key / anchor / any Lenis
        // scroll event wakes it; once Lenis reports settled
        // (isScrolling false, velocity ~0) the gate sleeps again.
        // Native scrolls (window.scrollTo, scrollIntoView) sync
        // Lenis via its own listener and ScrollTrigger via its own,
        // so they need no wake — but Lenis still emits 'scroll' for
        // them, which wakes the gate for the 400ms settle window.
        //
        // Clock rebase (the gate's sharp edge, measured 2026-12-02):
        // Lenis steps its tween off the clock it is handed — raf()
        // advances by (time - this.time) — so a gate that stops
        // calling raf lets this.time go stale, and the first raf
        // after waking would see a seconds-long delta and teleport
        // the scroll to its target in one frame (verified headless:
        // one wheel jumped scrollY 0→300 in a single advance, then
        // the gate slept again). On every asleep→awake transition
        // the gate therefore rebases Lenis's clock to the last GSAP
        // ticker time — the same clock the ticker will hand raf
        // next — so the following advance is one normal ~16ms
        // frame. Without the rebase the gate breaks smooth scroll.
        let lenisActive = true;
        let lastTickerMs = 0;
        const wakeLenis = () => {
          if (!lenisActive && lenis) {
            lenis.time = lastTickerMs || performance.now();
          }
          lenisActive = true;
        };
        const onWheelWake = () => wakeLenis();
        const onTouchWake = () => wakeLenis();
        const onKeyWake = (e: KeyboardEvent) => {
          if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(e.key)) wakeLenis();
        };
        window.addEventListener("wheel", onWheelWake, { passive: true });
        window.addEventListener("touchmove", onTouchWake, { passive: true });
        window.addEventListener("keydown", onKeyWake);
        extraCleanups.push(() => {
          window.removeEventListener("wheel", onWheelWake);
          window.removeEventListener("touchmove", onTouchWake);
          window.removeEventListener("keydown", onKeyWake);
        });
        lenis.on("scroll", wakeLenis);
        gsap.ticker.add((time) => {
          lastTickerMs = time * 1000;
          if (!lenisActive) return;
          lenis?.raf(time * 1000);
          if (lenis && lenis.isScrolling === false && Math.abs(lenis.velocity) < 0.05) {
            lenisActive = false;
          }
        });
        gsap.ticker.lagSmoothing(0);

        // In-page anchors (#runs-on, #see-it-work) glide instead of
        // jumping, under Lenis' control.
        const onAnchorClick = (e: MouseEvent) => {
          const a = (e.target as HTMLElement).closest?.(
            'a[href^="#"]',
          ) as HTMLAnchorElement | null;
          if (!a || !a.hash || a.hash.length < 2) return;
          const target = document.querySelector(a.hash);
          if (!target) return;
          e.preventDefault();
          wakeLenis();
          lenis?.scrollTo(a.hash, { offset: -72 });
        };
        document.addEventListener("click", onAnchorClick);

        // Tape pause button (page.tsx, [data-tape-pause]): the
        // >5s-autoplay rule (web-design-guidelines) wants an explicit
        // pause control, not just hover-pause. Delegated, like the
        // anchors — the button lives in a server component, so it
        // carries a data attribute instead of an onClick.
        const onTapePauseClick = (e: MouseEvent) => {
          const btn = (e.target as HTMLElement).closest?.("[data-tape-pause]") as HTMLButtonElement | null;
          if (!btn) return;
          const section = btn.closest(".ss-tape");
          if (!section) return;
          const paused = section.classList.toggle("ss-tape-paused");
          btn.setAttribute("aria-pressed", String(paused));
          btn.textContent = paused ? "Play ticker" : "Pause ticker";
        };
        document.addEventListener("click", onTapePauseClick);

        const wired = new WeakSet<Element>();

        // Refresh is expensive and must never run inside the observer
        // callback (see the diagnostic note above): one rAF-debounced
        // refresh per wiring batch, at most.
        let refreshQueued = false;
        const queueRefresh = () => {
          if (refreshQueued) return;
          refreshQueued = true;
          requestAnimationFrame(() => {
            refreshQueued = false;
            ScrollTrigger.refresh();
          });
        };

        const wireCount = (el: HTMLElement) => {
          const target = parseFloat(el.dataset.count ?? "0");
          const decimals = parseInt(el.dataset.countDecimals ?? "0", 10);
          const prefix = el.dataset.countPrefix ?? "";
          const suffix = el.dataset.countSuffix ?? "";
          el.textContent = `${prefix}${(0).toFixed(decimals)}${suffix}`;
          // Mercury 3: the figure is inline-block (ss-count-pop) so
          // the count-up lands with a pop — scale 1.12 + 16px rise,
          // back.out overshoot, 0.9s — and the number itself ticks
          // with a back.out(1.15) overshoot (1.6s), the number-ticker
          // recipe: the figure overshoots its value slightly and
          // settles, like a mechanical counter. Final text is exactly
          // the target; the overshoot is only ever in flight.
          // (Probe 2026-12-02: the first pop, 1.06/10px/0.7s, burned
          // through in ~150ms — a flicker, not a pop — so it was
          // turned up to 1.12/16px/0.9s.)
          el.classList.add("ss-count-pop");
          // Start "top bottom" (regression fix, 2026-12-02): the
          // record-panel figure sits at ~92% of an 844px phone
          // viewport at first paint once the tape moved into the
          // hero, so "top 88%" never fired until the user scrolled
          // and the panel read 0.00% on load. "top bottom" fires
          // as soon as the figure's top edge enters the viewport —
          // in-view-on-load counts immediately, below-fold figures
          // still wait for scroll-enter (once:true, unchanged).
          ScrollTrigger.create({
            trigger: el,
            start: "top bottom",
            once: true,
            onEnter: () => {
              gsap.fromTo(
                el,
                { y: 16, scale: 1.12 },
                { y: 0, scale: 1, duration: 0.9, ease: "back.out(1.7)" },
              );
              const obj = { v: 0 };
              gsap.to(obj, {
                v: target,
                duration: 1.6,
                ease: "back.out(1.15)",
                onUpdate: () => {
                  el.textContent = `${prefix}${obj.v.toFixed(decimals)}${suffix}`;
                },
              });
            },
          });
        };

        const wireReveal = (el: HTMLElement) => {
          // Mercury 3: reveals travel harder — 48px up (was 32), so
          // a section visibly arrives instead of fading in place.
          // NOTE: NO scale on reveals (Mercury 3 fix, 2026-12-02):
          // a 0.985 settle scale left every not-yet-entered 44px
          // touch target inside the reveal at 43.3px — below the
          // 44px rule — until the section first entered. The travel
          // is the effect; the scale was a 1px tax on every button
          // below the fold. Scale lives only where it cannot touch a
          // touch target (chart zoom, count pop).
          gsap.from(el, {
            y: 48,
            opacity: 0,
            duration: 0.7,
            ease: "power3.out",
            // Mercury 2: clear the transform when the entrance ends,
            // so the CSS hover lift (.ss-lift) can work afterwards —
            // an inline transform would override :hover.
            clearProps: "transform",
            scrollTrigger: { trigger: el, start: "top 88%", once: true },
          });
        };

        // Mercury 3 section transitions that travel: a block slides in
        // from the side (±32px x + 24px y) instead of just fading up.
        // One direction per section (data-travel left/right); the
        // light band's two sections travel from opposite sides, the
        // runs-on grid and the gap board from opposite sides too —
        // the page feels like it is being laid out as you scroll.
        const wireTravel = (root: ParentNode = document) => {
          root.querySelectorAll<HTMLElement>("[data-travel]:not([data-wired])").forEach((el) => {
            el.dataset.wired = "1";
            const dir = el.dataset.travel === "right" ? 1 : -1;
            gsap.from(el, {
              x: dir * 32,
              y: 24,
              opacity: 0,
              duration: 0.8,
              ease: "power3.out",
              clearProps: "transform",
              scrollTrigger: { trigger: el, start: "top 88%", once: true },
            });
          });
        };

        // Mercury 3 extra parallax layers: the element drifts yPercent
        // ±speed/2 across its own viewport transit (scrubbed), so
        // strands, grain and content move at different rates — the
        // hero has depth, not one flat scroll. Strands ride at -14
        // (up 7% → down 7% is the sign convention: speed -14 means
        // from +7 to -7), grain at +10 the other way.
        const wireParallax = (root: ParentNode = document) => {
          root.querySelectorAll<HTMLElement>("[data-parallax]:not([data-wired])").forEach((el) => {
            el.dataset.wired = "1";
            const speed = parseFloat(el.dataset.parallaxSpeed ?? "10");
            gsap.fromTo(
              el,
              { yPercent: -speed / 2 },
              {
                yPercent: speed / 2,
                ease: "none",
                scrollTrigger: {
                  trigger: el,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: 0.5,
                },
              },
            );
          });
        };

        // Mercury 3 pointer spotlight: the hero skyline's halo,
        // generalised to any [data-spot] surface. The glow child
        // carries --spot-x/--spot-y (globals.css paints the radial
        // gradient from them); the host gets .ss-spot-active while
        // the pointer is over it. Mouse/pen only: a glow flashing
        // under a scrolling touch finger would read as a bug. Direct
        // style writes, not tweens — the halo must track the hand
        // with no lag; the 300ms CSS opacity transition is the only
        // smoothing, on entry/exit.
        const wireSpotlight = (root: ParentNode = document) => {
          // scan() is fed added nodes by the MutationObserver, and
          // querySelectorAll never matches the root itself — a card
          // inserted on its own (the radar's data swap) would never
          // get its glow. Include the root when it IS a spot surface.
          const spots: HTMLElement[] = [];
          if (root instanceof HTMLElement && root.matches("[data-spot]:not([data-wired])")) spots.push(root);
          spots.push(...root.querySelectorAll<HTMLElement>("[data-spot]:not([data-wired])"));
          spots.forEach((el) => {
            el.dataset.wired = "1";
            const glow = el.querySelector<HTMLElement>("[data-spot-glow]");
            if (!glow) return;
            const onMove = (e: PointerEvent) => {
              if (e.pointerType === "touch") return;
              const rect = el.getBoundingClientRect();
              const nx = (e.clientX - rect.left) / rect.width;
              const ny = (e.clientY - rect.top) / rect.height;
              glow.style.setProperty("--spot-x", `${(nx * 100).toFixed(1)}%`);
              glow.style.setProperty("--spot-y", `${(ny * 100).toFixed(1)}%`);
              el.classList.add("ss-spot-active");
            };
            const onLeave = () => {
              el.classList.remove("ss-spot-active");
            };
            el.addEventListener("pointermove", onMove);
            el.addEventListener("pointerleave", onLeave);
            extraCleanups.push(() => {
              el.removeEventListener("pointermove", onMove);
              el.removeEventListener("pointerleave", onLeave);
            });
          });
        };

        // Mercury 3 magnetic press (emil-design-eng): CTAs and star
        // buttons lean toward the pointer — up to `strength` px in
        // each axis (quickTo, 0.4s, so it trails the hand) — and
        // press to `press` scale on pointerdown, springing back on
        // release/leave. Touch pointers skip the lean (a finger has
        // no hover position) but keep the press: the press is the
        // feedback a tap needs. quickTo x/y and the scale tween own
        // different transform properties, so nothing fights.
        const wireMagnetic = (root: ParentNode = document) => {
          root.querySelectorAll<HTMLElement>("[data-magnetic]:not([data-wired])").forEach((el) => {
            el.dataset.wired = "1";
            const strength = parseFloat(el.dataset.magneticStrength ?? "6");
            const press = parseFloat(el.dataset.magneticPress ?? "0.97");
            const xTo = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3" });
            const yTo = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3" });
            const onMove = (e: PointerEvent) => {
              if (e.pointerType === "touch") return;
              // beamnxw §8: if the pointer crosses a card while its
              // entrance is still running, delay the magnetic event —
              // the entrance owns x/y until data-entering clears.
              if (el.closest("[data-entering]")) return;
              const rect = el.getBoundingClientRect();
              const nx = (e.clientX - rect.left) / rect.width - 0.5;
              const ny = (e.clientY - rect.top) / rect.height - 0.5;
              xTo(nx * 2 * strength);
              yTo(ny * 2 * strength);
            };
            const onDown = () => {
              gsap.to(el, { scale: press, duration: 0.12, ease: "power2.out", overwrite: "auto" });
            };
            const onUp = () => {
              gsap.to(el, { scale: 1, duration: 0.3, ease: "power2.out", overwrite: "auto" });
            };
            const onLeave = () => {
              // Same guard: a leave mid-entrance must not yank x/y
              // to 0 while the entrance tween still owns them.
              if (!el.closest("[data-entering]")) {
                xTo(0);
                yTo(0);
              }
              onUp();
            };
            el.addEventListener("pointermove", onMove);
            el.addEventListener("pointerdown", onDown);
            el.addEventListener("pointerup", onUp);
            el.addEventListener("pointerleave", onLeave);
            extraCleanups.push(() => {
              el.removeEventListener("pointermove", onMove);
              el.removeEventListener("pointerdown", onDown);
              el.removeEventListener("pointerup", onUp);
              el.removeEventListener("pointerleave", onLeave);
            });
          });
        };

        // The trace draws from ScrollTrigger progress, driven by plain
        // JS — NOT by a GSAP fromTo on strokeDashoffset. Verified
        // 2026-12-02: a scrubbed fromTo on this property snaps (the
        // ScrollTrigger's own progress runs 0→1 smoothly and the hero
        // scrub tweens interpolate fine, but the rendered
        // stroke-dashoffset jumped 1→0 at ~50% progress — a GSAP
        // quirk with this property on SVG). onUpdate gives us the
        // proven-smooth progress; a small lerp on GSAP's ticker keeps
        // the buttery scrub catch-up feel — the ticker is the page's
        // one rAF loop (Scrolltide engine discipline, 2026-12-02:
        // the catch-up used to run on its own raw rAF loop).
        const wireTrace = (path: SVGPathElement) => {
          const panel = path.closest("svg") ?? path;
          const svg = path.closest("svg");
          // Summit Orbit route markers + flag (ercankeskinx): they appear
          // as the draw reaches them. The draw progress is the lerped
          // `current` (1 = hidden, 0 = drawn), so `drawn = 1 - current`
          // is the share of the route revealed; each marker's data-xfrac
          // is its share of the route. The 300ms CSS opacity transition
          // (globals.css) is the pop. The markers are static, so they
          // are queried once here — syncRoute runs every animation
          // frame and must not query the DOM per frame.
          const markers = [...(svg?.querySelectorAll<SVGElement>("[data-route-marker]") ?? [])];
          const flag = svg?.querySelector<SVGElement>("[data-summit-flag]");
          // Mercury 3 Stillwater redraw: the echo contours redraw with
          // the scroll too, trailing the trace — the mountain redraws
          // itself as you climb it — and the area wash fades in with
          // the draw. The contours are static paths with pathLength 1
          // (gap-chart.tsx), so their offset is the same 1→0 geometry
          // as the trace. The lag is a DELAYED START, not a permanent
          // offset: contour i draws over the trace interval [lag, 1],
          // so offset = current / (1 - lag) — at full draw (current
          // 0) the contours are fully drawn too. (The first version
          // used current + lag, which stranded the contours at 0.12 /
          // 0.25 when the trace finished — the rAF loop stops when
          // current hits its target, so nothing ever closed the gap.)
          const contours = [...(svg?.querySelectorAll<SVGPathElement>(".ss-contour-scroll") ?? [])];
          const area = svg?.querySelector<SVGPathElement>(".ss-area-wash");
          // SELENE rider + counter (scrolltide drawn pattern,
          // 2026-12-02): a ring rides the draw head and a counter
          // reads the value there (Day N · X.XX%), so the draw is
          // legible, not just a line appearing. The series comes from
          // the svg's data-draw-points (gap-chart.tsx writes it); the
          // rider position is the path's own geometry —
          // getPointAtLength(total * drawn) — the real length, not
          // the pathLength=1 dash units. The rider shows only
          // mid-draw: before the draw there is no head, and at full
          // draw the summit belongs to the flag. While the pointer
          // scrubs, the rider hides — the pointer owns the chart then
          // (data-scrubbing on the svg). The counter is a data
          // readout, not copy; aria-live off, it changes every frame.
          const rider = svg?.querySelector<SVGGElement>("[data-draw-rider]");
          const counter = svg?.querySelector<SVGTextElement>("[data-draw-counter]");
          const series = (svg?.dataset.drawPoints ?? "").split(",").map(Number).filter((n) => Number.isFinite(n));
          const totalLen = path.getTotalLength();
          const vbW = svg?.viewBox.baseVal.width || 360;
          const paint = () => {
            path.style.strokeDashoffset = current.toFixed(3);
            syncRoute(1 - current);
            contours.forEach((c, i) => {
              const lag = 0.12 + i * 0.13;
              c.style.strokeDashoffset = Math.max(0, Math.min(1, current / (1 - lag))).toFixed(3);
            });
            if (area) area.style.opacity = ((1 - current) * 0.08).toFixed(3);
            if (rider && counter && series.length > 1) {
              const drawn = 1 - current;
              // Fade in over the first 5% of the draw, out over the
              // last 5% — the rider is a mid-draw instrument. While
              // the pointer scrubs, the rider hides via CSS
              // ([data-scrubbing] in globals.css), NOT here: paint()
              // only runs while the draw is catching up, so it cannot
              // react to a scrub that starts mid-draw at rest — and a
              // stale inline 0 here would strand the rider hidden
              // after the scrub ends.
              const vis = Math.max(0, Math.min(1, Math.min(drawn / 0.05, (1 - drawn) / 0.05)));
              const pt = path.getPointAtLength(totalLen * drawn);
              rider.setAttribute("transform", `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
              rider.style.opacity = vis.toFixed(2);
              const dayF = drawn * (series.length - 1);
              const i = Math.min(series.length - 2, Math.floor(dayF));
              const frac = dayF - i;
              const val = series[i] + (series[i + 1] - series[i]) * frac;
              counter.textContent = `Day ${Math.round(dayF) + 1} · ${val.toFixed(2)}%`;
              // Clamped to 48 (not 44): the counter is ~88px wide, so
              // a 44 clamp lets its tail slip 1px past the svg edge
              // at the far right — the same clip the scrub readout had.
              counter.setAttribute("x", String(Math.min(Math.max(pt.x, 48), vbW - 48)));
              counter.setAttribute("y", String(Math.max(12, pt.y - 24)));
              counter.style.opacity = vis.toFixed(2);
            }
          };
          const syncRoute = (drawn: number) => {
            markers.forEach((m) => {
              const frac = parseFloat(m.dataset.xfrac ?? "0");
              m.style.opacity = drawn >= frac ? "1" : "0";
            });
            if (flag) {
              const frac = parseFloat(flag.dataset.xfrac ?? "1");
              flag.style.opacity = drawn >= frac ? "1" : "0";
            }
          };
          let target = 1;
          let current = 1;
          // One loop: the catch-up lerp rides GSAP's ticker (the same
          // rAF loop that drives Lenis and the tape), not its own raw
          // requestAnimationFrame loop. The tick is subscribed once
          // and early-returns at rest — one comparison per frame per
          // chart, nothing spinning while the draw sits still. The
          // ScrollTrigger only ever moves `target`; the tick chases
          // it at 0.2/frame, which is the buttery catch-up.
          const tick = () => {
            if (current === target) return;
            current += (target - current) * 0.2;
            if (Math.abs(target - current) < 0.0015) current = target;
            paint();
          };
          gsap.ticker.add(tick);
          extraCleanups.push(() => gsap.ticker.remove(tick));
          const st = ScrollTrigger.create({
            trigger: panel,
            start: "top 85%",
            end: "top 35%",
            onUpdate: (self) => {
              target = 1 - self.progress;
            },
          });
          // The page can load already scrolled past the start — honour it.
          target = 1 - st.progress;
          current = target;
          paint();
        };

        // Tetherline thread + mazewright path (ercankeskinx): one dotted
        // line down the page's left edge (layout.tsx), filling as you
        // scroll — the journey through the radar, drawn as you go. The
        // fill is ivory, not cobalt: cobalt stays reserved for the
        // primary action and the widest gap. A plain ScrollTrigger with
        // onUpdate, no tween — the fill height IS the progress.
        const wireThread = () => {
          const fill = document.querySelector<HTMLElement>("[data-thread-fill]");
          if (!fill) return;
          // clip-path, not height: height is a layout property and
          // scaleY would squash the dots as the fill grows.
          const st = ScrollTrigger.create({
            trigger: document.body,
            start: "top top",
            end: "bottom bottom",
            onUpdate: (self) => {
              fill.style.clipPath = `inset(0 0 ${((1 - self.progress) * 100).toFixed(1)}% 0)`;
            },
          });
          fill.style.clipPath = `inset(0 0 ${((1 - st.progress) * 100).toFixed(1)}% 0)`;
        };

        // Magic UI scroll-based-velocity recipe, in GSAP — rebuilt
        // 2026-12-02 (smoothness fix) so the BASE motion runs on the
        // compositor, not the main thread. The tape is a CSS marquee
        // (ss-ticker, globals.css): the animation itself advances the
        // track every frame with zero JS. JS only does two things,
        // both off the per-frame path:
        //   (1) duration: set once (re-set on resize / font arrival)
        //       so the base speed is ~85px/s whatever the content
        //       width — duration = one copy's width / 85. A fixed
        //       40s would crawl on the 6-asset demo tape and race on
        //       the 24-asset live one.
        //   (2) boost: on Lenis scroll events only, the running CSS
        //       animation's playbackRate is raised with scroll
        //       velocity (×1 + |v|·0.3, clamped ×6 — the old ×6
        //       boost, now as a rate, not a per-frame transform
        //       write) and restored to ×1 400ms after the last
        //       scroll event. At rest there are no scroll events, so
        //       no JS writes at all — the compositor owns the tape.
        // Pause still works in pure CSS (.ss-tape-paused /
        // :hover set animation-play-state: paused); the pause
        // button and the visibility handler only toggle the class.
        const wireTape = () => {
          const track = document.querySelector<HTMLElement>(".ss-tape-track:not([data-wired])");
          if (!track) return;
          track.dataset.wired = "1";
          const setDuration = () => {
            const half = track.scrollWidth / 2;
            if (half > 0) track.style.animationDuration = `${(half / 85).toFixed(2)}s`;
          };
          setDuration();
          window.addEventListener("resize", setDuration);
          document.fonts?.ready.then(setDuration);
          extraCleanups.push(() => window.removeEventListener("resize", setDuration));
          let restoreTimer: ReturnType<typeof setTimeout> | null = null;
          const onScroll = () => {
            const anim = track.getAnimations()[0] as CSSAnimation | undefined;
            if (!anim) return;
            const v = Math.abs(lenis?.velocity ?? 0);
            anim.playbackRate = Math.min(6, 1 + v * 0.3);
            if (restoreTimer) clearTimeout(restoreTimer);
            restoreTimer = setTimeout(() => {
              anim.playbackRate = 1;
            }, 400);
          };
          lenis?.on("scroll", onScroll);
          extraCleanups.push(() => {
            if (restoreTimer) clearTimeout(restoreTimer);
          });
        };

        // Ambient background layer (2026-12-02, Maxwell's explicit
        // ask — background movement across the whole site). Two
        // motions on the one [data-ambient-drift] SVG:
        //   (1) ticker drift: slow x sine, ±40px on a ~24s cycle;
        //   (2) scroll drift: yPercent ±4 across the whole page
        //       (ScrollTrigger scrub, trigger document.body — the
        //       element is fixed, so its own viewport transit is
        //       meaningless; same fromTo/scrub pattern as
        //       wireParallax, different trigger).
        // Smoothness fix (2026-12-02): the x sine used to run on
        // GSAP's ticker (gsap.set every frame). It now runs as a
        // Web Animations API animation with composite "add" — the
        // compositor advances it, and it ADDS its translateX on top
        // of GSAP's inline transform, so the yPercent scrub (which
        // GSAP still owns, scroll-driven only) is untouched and the
        // computed transform carries both (x from WAAPI, y from
        // GSAP — verified in Chromium before wiring it this way:
        // a replace-composite WAAPI transform would clobber the
        // inline y, and the individual `translate` property is
        // invisible to getComputedStyle().transform). The CSS
        // ss-ambient-drift animation stays the no-JS fallback and
        // is still switched off here (animation:none), so the
        // element keeps data-wired=1 and animationName "none" —
        // the live checks read the drift off the computed
        // transform. The dots and grain are CSS-only — GSAP never
        // touches them.
        // Reduced-motion guard, explicit: do not start the drift
        // when reduced motion is on. (The early return at the top of
        // this effect already skips ALL GSAP wiring under reduced
        // motion, so this is belt-and-braces — stated, not relied on.)
        const wireAmbient = () => {
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          const el = document.querySelector<HTMLElement>("[data-ambient-drift]:not([data-wired])");
          if (!el) return;
          el.dataset.wired = "1";
          el.style.animation = "none";
          // GSAP first, with a clean x=0, so its transform cache
          // never bakes in a WAAPI offset; the WAAPI animation
          // starts after, adding x on top.
          gsap.set(el, { x: 0 });
          const drift = el.animate(
            [{ transform: "translateX(-40px)" }, { transform: "translateX(40px)" }],
            { duration: 24000, iterations: Infinity, direction: "alternate", easing: "ease-in-out", composite: "add" },
          );
          extraCleanups.push(() => drift.cancel());
          gsap.fromTo(
            el,
            { yPercent: -4 },
            {
              yPercent: 4,
              ease: "none",
              scrollTrigger: {
                trigger: document.body,
                start: "top top",
                end: "bottom bottom",
                scrub: 0.5,
              },
            },
          );
        };

        // Magic UI text-reveal recipe, in GSAP: the story line lights
        // up word by word as it scrolls through the viewport (scrubbed,
        // so it dims again on the way back down — the words travel and
        // vanish with the scroll, like the hero). Words are split in JS
        // so the HTML still ships plain text (readable with JS off);
        // element children keep their class, so the two-tone survives
        // the split.
        const wireTextReveal = (root: ParentNode = document) => {
          root.querySelectorAll<HTMLElement>("[data-text-reveal]:not([data-wired])").forEach((el) => {
            el.dataset.wired = "1";
            const words: HTMLElement[] = [];
            const splitText = (text: string, cls: string) => {
              text.split(/(\s+)/).forEach((part) => {
                if (!part) return;
                if (/^\s+$/.test(part)) {
                  el.appendChild(document.createTextNode(part));
                  return;
                }
                const s = document.createElement("span");
                s.className = `ss-word${cls ? ` ${cls}` : ""}`;
                s.textContent = part;
                el.appendChild(s);
                words.push(s);
              });
            };
            Array.from(el.childNodes).forEach((node) => {
              if (node.nodeType === Node.TEXT_NODE) {
                splitText(node.textContent ?? "", "");
                node.remove();
              } else if (node.nodeType === Node.ELEMENT_NODE) {
                splitText((node as HTMLElement).textContent ?? "", (node as HTMLElement).className);
                node.remove();
              }
            });
            if (words.length === 0) return;
            gsap.set(words, { opacity: 0.14 });
            // beamnxw §8 reading hold (2026-12-02): the scrub ends at
            // top 50% (was 40%), so the settled text holds for ~355px
            // of scroll before the element leaves the viewport top
            // (measured 270px at 40% — too short to read aloud). The
            // words reveal left-to-right across the 85%→50% range.
            gsap.to(words, {
              opacity: 1,
              stagger: 0.14,
              ease: "none",
              scrollTrigger: { trigger: el, start: "top 85%", end: "top 50%", scrub: true },
            });
          });
        };

        // Magic UI highlighter recipe (rough-notation): a hand-drawn
        // cobalt underline that draws itself when the phrase scrolls
        // into view. The motion package is NOT imported — the
        // highlighter only needs rough-notation + an observer, and
        // this build has one animation engine (GSAP), not two. The
        // data-wired guard is set before the import resolves, so a
        // second scan never double-wires; if the import fails, the
        // text simply stays un-underlined (still fully readable).
        const wireHighlighter = (root: ParentNode = document) => {
          const els = Array.from(root.querySelectorAll<HTMLElement>("[data-highlight]:not([data-wired])"));
          if (els.length === 0) return;
          els.forEach((el) => {
            el.dataset.wired = "1";
          });
          void import("rough-notation")
            .then(({ annotate }) => {
              els.forEach((el) => {
                const a = annotate(el, {
                  type: "underline",
                  color: "#5266eb",
                  strokeWidth: 2,
                  padding: 2,
                  iterations: 2,
                  animationDuration: 600,
                });
                const io = new IntersectionObserver((entries) => {
                  entries.forEach((e) => {
                    if (e.isIntersecting) {
                      a.show();
                      io.disconnect();
                    }
                  });
                }, { threshold: 0.6 });
                io.observe(el);
              });
            })
            .catch(() => undefined);
        };

        const wireStaggerGroup = (group: HTMLElement) => {
          const items = Array.from(
            group.querySelectorAll<HTMLElement>("[data-stagger-item]"),
          );
          if (items.length === 0) return;
          // Locus swarm (ercankeskinx): cards converge on their places
          // from alternating sides — the flock settling into the grid.
          // Mercury 3 (2026-12-02): ±26px / 32px, 0.6s — the old
          // ±18px / 24px still read as a plain fade once the page got
          // busier; the convergence is now unmistakable. Transforms
          // never change scrollWidth, so nothing overflows; a card
          // briefly overlaps its neighbour mid-flight and settles
          // into place — that is the swarm.
          // beamnxw spring (2026-12-02): the landing is a spring now,
          // not a deceleration — back.out(1.7), one parameter changed
          // (the ease), destination fixed (x 0, y 0, opacity 1).
          // Timing, 30fps: duration 0.6s = 18f, stagger 0.06s = 2f
          // between cards; a 3-card group lands its last card at
          // 0.72s = 22f. Overshoot ~2px past the destination, then
          // settle — measured live, not assumed.
          // The group also flies a data-entering flag while the
          // entrance runs: magnetic (wireMagnetic) defers to it —
          // beamnxw §8, delay one event instead of letting the
          // pointer fight the entrance. The flag clears in
          // onComplete, when the last card has landed.
          items.forEach((item) => {
            item.dataset.entering = "1";
          });
          gsap.from(items, {
            x: (i: number) => (i % 2 === 0 ? -26 : 26),
            y: 32,
            opacity: 0,
            duration: 0.6,
            ease: "back.out(1.7)",
            stagger: 0.06,
            // Mercury 2: clear the transform when the entrance ends,
            // so the CSS hover lift (.ss-lift) can work afterwards.
            clearProps: "transform",
            scrollTrigger: { trigger: group, start: "top 88%", once: true },
            onComplete: () => {
              items.forEach((item) => {
                delete item.dataset.entering;
              });
            },
          });
          // beamnxw §7: the main object lands first, the supporting
          // label 0.1s (3f) later. [data-stagger-support] children —
          // the step's line, a tile's label + sublabel, a card's
          // name line — rise a further 8px over 0.5s (15f), ending
          // the moment the card itself settles (0.1 + 0.5 = 0.6s).
          // They inherit the card's own travel, so the label's total
          // path is 40px: it visibly trails the figure instead of
          // riding along. Items without a support marker (moment
          // tabs) just take the whole-card tween above.
          items.forEach((item, i) => {
            const supports = item.querySelectorAll<HTMLElement>("[data-stagger-support]");
            if (supports.length === 0) return;
            gsap.from(supports, {
              y: 8,
              opacity: 0,
              duration: 0.5,
              ease: "power2.out",
              delay: i * 0.06 + 0.1,
              clearProps: "transform,opacity",
              scrollTrigger: { trigger: group, start: "top 88%", once: true },
            });
          });
        };

        // Numeris bar-chart hero (maybeflorent), rebuilt as an Ilia
        // "alloy" pixel field (2026-12-02): each column is a stack of
        // cells, and the cells light up bottom-up, column by column —
        // the pixel-field's motion (cells flipping on), not a solid
        // bar growing. The tallest column has the most cells, so it
        // finishes last — the "tallest last" the old scaleY version
        // claimed but never did. The bar's height is static (set in
        // %); only the cells animate (opacity), so a failed import
        // leaves the field fully visible.
        const wireSkyline = () => {
          const bars = gsap.utils.toArray<HTMLElement>("[data-skyline-bar]:not([data-wired])");
          if (bars.length === 0) return;
          bars.forEach((b) => {
            b.dataset.wired = "1";
          });
          bars.forEach((bar, i) => {
            // DOM order is top-to-bottom; reverse so the fill runs
            // from the baseline upward, as a field fills.
            const cells = [...bar.querySelectorAll<HTMLElement>("[data-skyline-cell]")].reverse();
            gsap.from(cells, {
              opacity: 0,
              duration: 0.3,
              ease: "power2.out",
              stagger: 0.05,
              delay: 0.35 + i * 0.06,
              scrollTrigger: { trigger: "[data-skyline]", start: "top 90%", once: true },
            });
          });
        };

        // Pointer tilt (Mercury 2, 2026-12-02; emil-design-eng):
        // the skyline leans toward the pointer, max 6°/9° — a visible
        // lean, not a whisper — and a cobalt halo follows the hand
        // through --spot-x/--spot-y (globals.css). quickTo smooths
        // the follow (0.5s) so it trails the finger instead of
        // snapping; on leave it settles back to flat. This is the
        // interactive half of the hero: the graphic answers the
        // pointer. (An earlier tilt lived in an unused hook and never
        // ran — that is why Maxwell saw no interactivity. All live
        // motion in this file is wired here, in the scan functions.)
        const wireTilt = () => {
          const tilt = document.querySelector<HTMLElement>("[data-skyline-tilt]:not([data-wired])");
          if (!tilt) return;
          tilt.dataset.wired = "1";
          const spot = tilt.querySelector<HTMLElement>("[data-skyline-spot]");
          gsap.set(tilt, { transformPerspective: 800 });
          const rotX = gsap.quickTo(tilt, "rotationX", { duration: 0.5, ease: "power3" });
          const rotY = gsap.quickTo(tilt, "rotationY", { duration: 0.5, ease: "power3" });
          const onMove = (e: PointerEvent) => {
            const rect = tilt.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width - 0.5;
            const ny = (e.clientY - rect.top) / rect.height - 0.5;
            rotY(nx * 9);
            rotX(-ny * 6);
            spot?.style.setProperty("--spot-x", `${((nx + 0.5) * 100).toFixed(1)}%`);
            spot?.style.setProperty("--spot-y", `${((ny + 0.5) * 100).toFixed(1)}%`);
          };
          const onLeave = () => {
            rotX(0);
            rotY(0);
            spot?.style.setProperty("--spot-x", "50%");
            spot?.style.setProperty("--spot-y", "30%");
          };
          tilt.addEventListener("pointermove", onMove);
          tilt.addEventListener("pointerleave", onLeave);
          extraCleanups.push(() => {
            tilt.removeEventListener("pointermove", onMove);
            tilt.removeEventListener("pointerleave", onLeave);
          });
        };

        // Scroll-linked chart zoom (Mercury 3, 2026-12-02): the gap
        // chart grows from 0.88 as it scrolls into view (was 0.92),
        // rising 28px and un-tilting from -1°, alongside the trace
        // drawing itself (wireTrace) — the chart visibly transforms
        // with the scroll instead of sitting static while its line
        // draws. Scale + y + rotation only; the trace, contours, flag
        // and scrub cursor inside are untouched.
        const wireChartZoom = () => {
          const charts = gsap.utils.toArray<HTMLElement>("[data-chart-zoom]:not([data-wired])");
          if (charts.length === 0) return;
          charts.forEach((chart) => {
            chart.dataset.wired = "1";
            gsap.fromTo(
              chart,
              { scale: 0.88, y: 28, rotation: -1 },
              {
                scale: 1,
                y: 0,
                rotation: 0,
                ease: "none",
                scrollTrigger: {
                  trigger: chart,
                  start: "top 92%",
                  end: "top 45%",
                  scrub: 0.5,
                },
              },
            );
          });
        };

        const wireHero = () => {
          const lines = gsap.utils.toArray<HTMLElement>(
            "[data-hero-line]:not([data-wired])",
          );
          if (lines.length === 0) return;
          lines.forEach((l) => {
            l.dataset.wired = "1";
          });
          gsap.from(lines, {
            yPercent: 110,
            duration: 0.7,
            ease: "power3.out",
            stagger: 0.09,
            delay: 0.1,
          });
          // The lines travel up and vanish as the hero scrolls away.
          // Mercury 3 (2026-12-02): -95% of their own height (was
          // -85%), stagger 0.06, scrub 0.4 — the exit tracks the
          // finger and is unmistakable. fromTo with immediateRender
          // false: the entrance above owns the values until the scroll
          // tween first renders.
          gsap.fromTo(
            lines,
            { yPercent: 0, opacity: 1 },
            {
              yPercent: -95,
              opacity: 0,
              ease: "none",
              stagger: 0.06,
              immediateRender: false,
              overwrite: "auto",
              scrollTrigger: {
                trigger: "[data-hero]",
                start: "top top",
                end: "bottom 25%",
                scrub: 0.4,
              },
            },
          );
          const fades = gsap.utils.toArray<HTMLElement>("[data-hero-fade]");
          if (fades.length > 0) {
            gsap.from(fades, {
              y: 12,
              opacity: 0,
              duration: 0.6,
              ease: "power3.out",
              stagger: 0.08,
              delay: 0.45,
            });
            gsap.fromTo(
              fades,
              { y: 0, opacity: 1 },
              {
                y: -24,
                opacity: 0,
                ease: "none",
                immediateRender: false,
                overwrite: "auto",
                scrollTrigger: {
                  trigger: "[data-hero]",
                  start: "top top",
                  end: "bottom 35%",
                  scrub: 0.5,
                },
              },
            );
          }
          const panel = document.querySelector<HTMLElement>("[data-hero-panel]");
          if (panel) {
            // Madeline scroll-fold (maybeflorent): the panel parallaxes
            // AND folds as the hero scrolls away — the top edge
            // receding 10°, like a page turning. Mercury 3 (2026-12-02):
            // 10° / -48px (was 7° / -36px). The chart inside stays
            // legible while it is on screen; the fold only finishes
            // as the hero leaves.
            gsap.fromTo(
              panel,
              { y: 24, rotationX: 0 },
              {
                y: -48,
                rotationX: 10,
                transformPerspective: 1000,
                ease: "none",
                scrollTrigger: {
                  trigger: "[data-hero]",
                  start: "top top",
                  end: "bottom top",
                  scrub: 0.5,
                },
              },
            );
          }
          const skyline = document.querySelector<HTMLElement>("[data-skyline]");
          if (skyline) {
            // Scroll-linked skyline transform (Mercury 3): as the hero
            // scrolls away the skyline itself shrinks, tilts and
            // recedes — the big graphic visibly transforms with the
            // scroll, not just the title above it. Scale 0.86 / 2.5° /
            // -10% (was 0.90 / 1.5° / -6%). Scale / rotate / yPercent
            // only: the cell opacities belong to wireSkyline's
            // entrance and the tilt (wireTilt) owns rotationX/Y — all
            // different transform properties, so nothing fights.
            gsap.fromTo(
              skyline,
              { scale: 1, rotate: 0, yPercent: 0 },
              {
                scale: 0.86,
                rotate: 2.5,
                yPercent: -10,
                ease: "none",
                scrollTrigger: {
                  trigger: "[data-hero]",
                  start: "top top",
                  end: "bottom top",
                  scrub: 0.5,
                },
              },
            );
          }
        };

        // Returns how many elements were newly wired in this pass.
        const scan = (root: ParentNode = document): number => {
          let wired = 0;
          // Hero lines can remount on navigation (layout persists,
          // pages don't) — re-wire them when fresh ones appear. Stale
          // triggers on detached nodes never fire; harmless.
          if (root.querySelector?.("[data-hero-line]:not([data-wired])")) {
            wireHero();
            wired += 1;
          }
          root
            .querySelectorAll<HTMLElement>("[data-count]:not([data-wired])")
            .forEach((el) => {
              el.dataset.wired = "1";
              wireCount(el);
              wired += 1;
            });
          root
            .querySelectorAll<HTMLElement>("[data-reveal]:not([data-wired])")
            .forEach((el) => {
              el.dataset.wired = "1";
              wireReveal(el);
              wired += 1;
            });
          root
            .querySelectorAll<SVGPathElement>(".ss-trace-scroll:not([data-wired])")
            .forEach((el) => {
              el.dataset.wired = "1";
              wireTrace(el);
              wired += 1;
            });
          if (root.querySelector?.("[data-skyline-bar]:not([data-wired])")) {
            wireSkyline();
            wired += 1;
          }
          if (root.querySelector?.("[data-skyline-tilt]:not([data-wired])")) {
            wireTilt();
            wired += 1;
          }
          if (root.querySelector?.("[data-chart-zoom]:not([data-wired])")) {
            wireChartZoom();
            wired += 1;
          }
          root
            .querySelectorAll<HTMLElement>(
              "[data-stagger-group]:not([data-wired])",
            )
            .forEach((el) => {
              if (el.querySelector("[data-stagger-item]")) {
                el.dataset.wired = "1";
                wireStaggerGroup(el);
                wired += 1;
              }
            });
          // Late stagger items: the radar renders its cards only
          // after the fetch resolves, into a group scan saw empty.
          // When an added node IS an item, wire its group now —
          // otherwise the entrance + entering flag never run for
          // live data. Guarded to once per group; the observer
          // fires after the commit, so batch siblings are in-DOM.
          if (root instanceof HTMLElement && root.matches("[data-stagger-item]")) {
            const g = root.closest<HTMLElement>("[data-stagger-group]:not([data-wired])");
            if (g) {
              g.dataset.wired = "1";
              wireStaggerGroup(g);
              wired += 1;
            }
          }
          if (root.querySelector?.(".ss-tape-track:not([data-wired])")) {
            wireTape();
            wired += 1;
          }
          if (root.querySelector?.("[data-ambient-drift]:not([data-wired])")) {
            wireAmbient();
            wired += 1;
          }
          if (root.querySelector?.("[data-text-reveal]:not([data-wired])")) {
            wireTextReveal(root);
            wired += 1;
          }
          if (root.querySelector?.("[data-highlight]:not([data-wired])")) {
            wireHighlighter(root);
            wired += 1;
          }
          if (root.querySelector?.("[data-travel]:not([data-wired])")) {
            wireTravel(root);
            wired += 1;
          }
          if (root.querySelector?.("[data-parallax]:not([data-wired])")) {
            wireParallax(root);
            wired += 1;
          }
          if (
            (root instanceof HTMLElement && root.matches("[data-spot]:not([data-wired])")) ||
            root.querySelector?.("[data-spot]:not([data-wired])")
          ) {
            wireSpotlight(root);
            wired += 1;
          }
          if (root.querySelector?.("[data-magnetic]:not([data-wired])")) {
            wireMagnetic(root);
            wired += 1;
          }
          return wired;
        };

        wireHero();
        scan();
        wireThread();
        wireTape();
        wireAmbient();
        wireTextReveal();
        wireHighlighter();
        wireTravel();
        wireParallax();
        wireSpotlight();
        wireMagnetic();
        // Trigger positions go stale when webfonts arrive (layout
        // shifts as Inter replaces the fallback): re-measure once the
        // fonts are ready and once the window finishes loading.
        if (document.fonts?.ready) {
          document.fonts.ready.then(() => ScrollTrigger.refresh());
        }
        window.addEventListener("load", () => ScrollTrigger.refresh());
        const observer = new MutationObserver((mutations) => {
          let wiredAnything = 0;
          for (const m of mutations) {
            m.addedNodes.forEach((n) => {
              if (n instanceof HTMLElement) {
                wiredAnything += scan(n);
              }
            });
          }
          // Only re-measure when wiring actually added triggers, and
          // only once per frame — never an unguarded refresh() here.
          if (wiredAnything > 0) queueRefresh();
        });
        observer.observe(document.body, { childList: true, subtree: true });

        innerCleanup = () => {
          document.removeEventListener("click", onAnchorClick);
          document.removeEventListener("click", onTapePauseClick);
          extraCleanups.forEach((fn) => fn());
          observer.disconnect();
        };
      } catch {
        // GSAP/Lenis failed to load: show everything in final state.
        showTraces();
      }
    })();

    return () => {
      cancelled = true;
      innerCleanup?.();
      document.removeEventListener("visibilitychange", onVisibility);
      lenis?.destroy();
    };
  }, []);

  return null;
}
