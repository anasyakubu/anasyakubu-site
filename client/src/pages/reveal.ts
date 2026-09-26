import { useEffect } from "react";

/** Adds .is-in to .dl-reveal elements as they scroll into view — including ones rendered later. */
export function useReveal(dep: unknown) {
  useEffect(() => {
    const pending = () => Array.from(document.querySelectorAll<HTMLElement>(".dl-reveal:not(.is-in)"));
    if (!("IntersectionObserver" in window)) { pending().forEach((e) => e.classList.add("is-in")); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    pending().forEach((e) => io.observe(e));
    const mo = new MutationObserver(() => pending().forEach((e) => io.observe(e)));
    mo.observe(document.getElementById("main") || document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, [dep]);
}
