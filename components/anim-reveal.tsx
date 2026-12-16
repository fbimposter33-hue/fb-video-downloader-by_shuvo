"use client";

/* sa-anim-2026: library-free scroll reveals + count-ups.
   Observes [data-sa-reveal] (staggered per intersection batch) and
   [data-sa-count] (real numbers already on the page only).
   A MutationObserver picks up sections mounted later (client-side
   page switches), so nothing stays hidden. Download logic untouched. */
import { useEffect } from "react";

export function AnimReveal() {
  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const seen = new WeakSet<Element>();

    const countUp = (el: HTMLElement) => {
      const target = Number(el.dataset.saCount || "0");
      const suffix = el.dataset.saSuffix || "";
      if (!target) return;
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / 900);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = `${Math.round(target * eased)}${suffix}`;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    if (reduced || !("IntersectionObserver" in window)) {
      document
        .querySelectorAll<HTMLElement>("[data-sa-reveal]")
        .forEach((el) => el.classList.add("sa-in"));
      return;
    }

    document.documentElement.classList.add("sa-anim-on");

    const io = new IntersectionObserver(
      (entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .forEach((entry, i) => {
            const el = entry.target as HTMLElement;
            el.style.setProperty("--sa-delay", `${Math.min(i, 5) * 70}ms`);
            el.classList.add("sa-in");
            if (el.dataset.saCount) countUp(el);
            io.unobserve(el);
          });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );

    const scan = () => {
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
      document.documentElement.classList.remove("sa-anim-on");
    };
  }, []);

  return null;
}
