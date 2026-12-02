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
//   (3) the tape loops at honest speed, 40s (prompt 04).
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
//   The Magic UI components themselves are NOT imported: they are
//   built on the `motion` package, and this build has one animation
//   engine (GSAP + Lenis), not two. The recipes are the value; the
//   engine stays single. Declined, with reasons, in PRODUCT.md:
//   number-ticker (the GSAP count-up already does it), marquee (the
//   tape IS the marquee), light-rays / shine-border / border-beam
//   (hero already at its motion budget; a gradient border is a
//   decorative gradient), scroll-progress (the thread already owns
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

        lenis = new Lenis({ lerp: 0.1, smoothWheel: true }) as LenisLike;
        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add((time) => {
          lenis?.raf(time * 1000);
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
          ScrollTrigger.create({
            trigger: el,
            start: "top 88%",
            once: true,
            onEnter: () => {
              const obj = { v: 0 };
              gsap.to(obj, {
                v: target,
                duration: 1.4,
                ease: "power2.out",
                onUpdate: () => {
                  el.textContent = `${prefix}${obj.v.toFixed(decimals)}${suffix}`;
                },
              });
            },
          });
        };

        const wireReveal = (el: HTMLElement) => {
          gsap.from(el, {
            y: 32,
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

        // The trace draws from ScrollTrigger progress, driven by plain
        // JS — NOT by a GSAP fromTo on strokeDashoffset. Verified
        // 2026-12-02: a scrubbed fromTo on this property snaps (the
        // ScrollTrigger's own progress runs 0→1 smoothly and the hero
        // scrub tweens interpolate fine, but the rendered
        // stroke-dashoffset jumped 1→0 at ~50% progress — a GSAP
        // quirk with this property on SVG). onUpdate gives us the
        // proven-smooth progress; a small rAF lerp keeps the buttery
        // scrub catch-up feel.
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
          let raf = 0;
          const render = () => {
            current += (target - current) * 0.2;
            if (Math.abs(target - current) < 0.0015) current = target;
            path.style.strokeDashoffset = current.toFixed(3);
            syncRoute(1 - current);
            raf = current === target ? 0 : requestAnimationFrame(render);
          };
          const st = ScrollTrigger.create({
            trigger: panel,
            start: "top 85%",
            end: "top 35%",
            onUpdate: (self) => {
              target = 1 - self.progress;
              if (!raf) raf = requestAnimationFrame(render);
            },
          });
          // The page can load already scrolled past the start — honour it.
          target = 1 - st.progress;
          current = target;
          path.style.strokeDashoffset = current.toFixed(3);
          syncRoute(1 - current);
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

        // Magic UI scroll-based-velocity recipe, in GSAP. The tape is
        // a CSS marquee in the HTML, so it still loops with JS off;
        // the JS driver takes over when motion is on. Base 60px/s
        // (Mercury 2, 2026-12-02: was 30px/s — too slow to read as
        // motion; Maxwell could not see it), speeding up with scroll
        // velocity — the "text moves as you scroll" effect, literally
        // — and reversing on a fast scroll-up. The boost is clamped
        // so a fling never turns it into a blur. x wraps at one copy's
        // width; the track holds exactly two copies (page.tsx). The
        // ticker's own time param drives dt (it pauses when the tab is
        // hidden, and dt is clamped so the resume jump never teleports
        // the tape).
        const wireTape = () => {
          const track = document.querySelector<HTMLElement>(".ss-tape-track:not([data-wired])");
          if (!track) return;
          track.dataset.wired = "1";
          track.style.animation = "none";
          // The wrap point is one copy's width — a layout read. The
          // track's content is static, so measure once and re-measure
          // on resize / font arrival; reading scrollWidth every frame
          // would force a layout per frame.
          let half = track.scrollWidth / 2;
          const recompute = () => {
            half = track.scrollWidth / 2;
          };
          window.addEventListener("resize", recompute);
          document.fonts?.ready.then(recompute);
          extraCleanups.push(() => window.removeEventListener("resize", recompute));
          let x = 0;
          let last = 0;
          const tick = (time: number) => {
            const dt = Math.min(0.05, Math.max(0, time - last));
            last = time;
            // The pause button (page.tsx, [data-tape-pause]) toggles
            // .ss-tape-paused on the section — the JS driver honours
            // it the same way the CSS marquee does (hover / tab-hide).
            // Keep `last` current so resuming never teleports the tape.
            if (track.closest(".ss-tape")?.classList.contains("ss-tape-paused")) return;
            const v = lenis?.velocity ?? 0;
            const speed = Math.min(500, Math.max(-200, 60 + v * 4));
            x -= speed * dt;
            if (half > 0) {
              x %= half;
              if (x > 0) x -= half;
            }
            track.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
          };
          gsap.ticker.add(tick);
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
            gsap.to(words, {
              opacity: 1,
              stagger: 0.18,
              ease: "none",
              scrollTrigger: { trigger: el, start: "top 85%", end: "top 40%", scrub: true },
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
          // Mercury 2 (2026-12-02): ±18px / 24px, 0.6s — the old
          // ±14px / 16px read as a plain fade; the convergence is now
          // visible. Transforms never change scrollWidth, so nothing
          // overflows; a card briefly overlaps its neighbour mid-flight
          // and settles into place — that is the swarm.
          gsap.from(items, {
            x: (i: number) => (i % 2 === 0 ? -18 : 18),
            y: 24,
            opacity: 0,
            duration: 0.6,
            ease: "power3.out",
            stagger: 0.06,
            // Mercury 2: clear the transform when the entrance ends,
            // so the CSS hover lift (.ss-lift) can work afterwards.
            clearProps: "transform",
            scrollTrigger: { trigger: group, start: "top 88%", once: true },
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

        // Scroll-linked chart zoom (Mercury 2, 2026-12-02): the gap
        // chart grows from 0.92 as it scrolls into view, alongside
        // the trace drawing itself (wireTrace) — the chart visibly
        // transforms with the scroll instead of sitting static while
        // its line draws. Scale + y only; the trace, contours, flag
        // and scrub cursor inside are untouched.
        const wireChartZoom = () => {
          const charts = gsap.utils.toArray<HTMLElement>("[data-chart-zoom]:not([data-wired])");
          if (charts.length === 0) return;
          charts.forEach((chart) => {
            chart.dataset.wired = "1";
            gsap.fromTo(
              chart,
              { scale: 0.92, y: 20 },
              {
                scale: 1,
                y: 0,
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
          // Mercury 2 (2026-12-02): -85% of their own height (was
          // -70%), stagger 0.06, scrub 0.4 — the exit tracks the
          // finger and is unmistakable. fromTo with immediateRender
          // false: the entrance above owns the values until the scroll
          // tween first renders.
          gsap.fromTo(
            lines,
            { yPercent: 0, opacity: 1 },
            {
              yPercent: -85,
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
            // receding 7°, like a page turning. Mercury 2 (2026-12-02):
            // 7° / -36px (was 4° / -24px, "subtle on purpose" — too
            // subtle; Maxwell could not see it). The chart inside
            // stays legible while it is on screen; the fold only
            // finishes as the hero leaves.
            gsap.fromTo(
              panel,
              { y: 24, rotationX: 0 },
              {
                y: -36,
                rotationX: 7,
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
            // Scroll-linked skyline transform (Mercury 2): as the hero
            // scrolls away the skyline itself shrinks, tilts and
            // recedes — the big graphic visibly transforms with the
            // scroll, not just the title above it. Scale / rotate /
            // yPercent only: the cell opacities belong to wireSkyline's
            // entrance and the tilt (wireTilt) owns rotationX/Y — all
            // different transform properties, so nothing fights.
            gsap.fromTo(
              skyline,
              { scale: 1, rotate: 0, yPercent: 0 },
              {
                scale: 0.9,
                rotate: 1.5,
                yPercent: -6,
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
          if (root.querySelector?.(".ss-tape-track:not([data-wired])")) {
            wireTape();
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
          return wired;
        };

        wireHero();
        scan();
        wireThread();
        wireTape();
        wireTextReveal();
        wireHighlighter();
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
