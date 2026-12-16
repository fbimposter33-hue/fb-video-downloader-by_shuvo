"use client";

/* sa-anim-r2: bold motion-graphics layer (library-free).
   Scroll reveals with overshoot ([data-sa-reveal], variants
   left/right/pop/wipe), staggered children of [data-sa-stagger],
   count-ups on real numbers already on the page ([data-sa-count]),
   and a scroll progress bar. MutationObserver picks up sections
   mounted later (client-side page switches) so nothing stays hidden.
   Download logic untouched. */
import { useEffect } from "react";

export function AnimReveal() {
  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const seen = new WeakSet<Element>();
    const staggerSeen = new WeakSet<Element>();

    const tagStagger = () => {
      document
        .querySelectorAll<HTMLElement>("[data-sa-stagger]")
        .forEach((parent) => {
          if (staggerSeen.has(parent)) return;
          staggerSeen.add(parent);
          const variant = parent.dataset.saStagger || "pop";
          Array.from(parent.children).forEach((child, i) => {
            const el = child as HTMLElement;
            if (!el.hasAttribute("data-sa-reveal")) {
              el.setAttribute(
                "data-sa-reveal",
                variant === "cycle"
                  ? ["left", "pop", "right"][i % 3]
                  : variant
              );
            }
          });
        });
      document.querySelectorAll<HTMLElement>("footer").forEach((el) => {
        if (!el.hasAttribute("data-sa-reveal")) {
          el.setAttribute("data-sa-reveal", "wipe");
        }
      });
    };

    const countUp = (el: HTMLElement) => {
      const target = Number(el.dataset.saCount || "0");
      const suffix = el.dataset.saSuffix || "";
      if (!target) return;
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / 1500);
        const eased = 1 - Math.pow(1 - p, 4);
        el.textContent = `${Math.round(target * eased)}${suffix}`;
        if (p < 1) {
          requestAnimationFrame(tick);
        } else {
          el.classList.add("sa-count-pop");
        }
      };
      requestAnimationFrame(tick);
    };

    if (reduced || !("IntersectionObserver" in window)) {
      tagStagger();
      document
        .querySelectorAll<HTMLElement>("[data-sa-reveal]")
        .forEach((el) => el.classList.add("sa-in"));
      return;
    }

    document.documentElement.classList.add("sa-anim-on");

    /* Scroll progress bar */
    let bar = document.querySelector<HTMLElement>(".sa-progress");
    if (!bar) {
      bar = document.createElement("div");
      bar.className = "sa-progress";
      bar.setAttribute("aria-hidden", "true");
      document.body.appendChild(bar);
    }
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      if (bar) bar.style.transform = `scaleX(${p})`;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    const io = new IntersectionObserver(
      (entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .forEach((entry, i) => {
            const el = entry.target as HTMLElement;
            el.style.setProperty("--sa-delay", `${Math.min(i, 7) * 95}ms`);
            el.classList.add("sa-in");
            if (el.dataset.saCount) countUp(el);
            io.unobserve(el);
          });
      },
      { threshold: 0.1, rootMargin: "0px 0px -4% 0px" }
    );

    const scan = () => {
      tagStagger();
      document
        .querySelectorAll<HTMLElement>("[data-sa-reveal], [data-sa-count]")
        .forEach((el) => {
          if (seen.has(el)) return;
          seen.add(el);
          io.observe(el);
        });
    };
    scan();

    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.documentElement.classList.remove("sa-anim-on");
    };
  }, []);

  return null;
}
