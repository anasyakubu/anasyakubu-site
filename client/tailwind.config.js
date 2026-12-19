/** @type {import('tailwindcss').Config} */
// Every colour is a CSS variable (RGB triplet) from src/index.css. `dark` on <html> flips the
// paper/ink palette; brand colours come from Admin → Design & Settings at runtime.
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
const scale = (p) => Object.fromEntries([50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map((k) => [k, v(`${p}-${k}`)]));

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // Semantic tokens (public site)
        paper: v("paper"), surface: v("surface"), sunken: v("sunken"), ink: v("ink"), muted: v("muted"), line: v("line"),
        accent: v("accent"),
        // Brand colours from the illustration (green sweater, mustard glasses, pink skin)
        primary: { DEFAULT: v("dl-primary"), dark: v("dl-primary-dark"), soft: v("dl-primary-soft") },
        sun: v("dl-sun"), rose: v("dl-rose"), wine: v("dl-wine"),
        // The admin panel is written with zinc/white; remapping them makes it follow dark mode too.
        zinc: scale("zinc"),
        white: v("white"),
        "on-ink": v("on-ink"),
      },
      fontFamily: {
        sans: ["var(--dl-font-body)", "Funnel Sans", "ui-sans-serif", "system-ui", "sans-serif"],
        heading: ["var(--dl-font-heading)", "Funnel Display", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--dl-font-mono)", "Geist Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      maxWidth: { site: "84rem" },
      borderRadius: { card: "var(--dl-radius)", inner: "calc(var(--dl-radius) * .65)" },
      boxShadow: {
        // Layered, low-contrast shadows: cards sit on the page like paper, not stickers.
        card: "0 1px 0 rgb(var(--shadow) / .04), 0 1px 2px rgb(var(--shadow) / .05), 0 12px 32px -18px rgb(var(--shadow) / .22)",
        lift: "0 1px 0 rgb(var(--shadow) / .04), 0 2px 4px rgb(var(--shadow) / .06), 0 30px 60px -28px rgb(var(--shadow) / .38)",
        inset: "inset 0 0 0 1px rgb(var(--ink) / .07)",
        // Old names, kept so saved content and the admin still render.
        hard: "0 1px 2px rgb(var(--shadow) / .05), 0 12px 32px -18px rgb(var(--shadow) / .22)",
        "hard-sm": "0 1px 2px rgb(var(--shadow) / .06), 0 6px 16px -10px rgb(var(--shadow) / .25)",
        "hard-lg": "0 2px 4px rgb(var(--shadow) / .06), 0 30px 60px -28px rgb(var(--shadow) / .38)",
        soft: "0 1px 2px rgb(var(--shadow) / .06), 0 8px 24px -12px rgb(var(--shadow) / .18)",
      },
      transitionTimingFunction: { out: "cubic-bezier(0.22, 1, 0.36, 1)", spring: "cubic-bezier(0.34, 1.4, 0.64, 1)" },
      keyframes: {
        rise: { from: { opacity: "0", transform: "translateY(24px)" }, to: { opacity: "1", transform: "none" } },
        fade: { from: { opacity: "0" }, to: { opacity: "1" } },
        pop: { from: { opacity: "0", transform: "translateY(12px) scale(.97)" }, to: { opacity: "1", transform: "none" } },
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
        spin: { to: { transform: "rotate(360deg)" } },
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-10px)" } },
        blink: { "0%,100%": { opacity: "1" }, "50%": { opacity: "0" } },
        orbit: { from: { transform: "rotateX(-12deg) rotateY(0deg)" }, to: { transform: "rotateX(-12deg) rotateY(-360deg)" } },
        "orbit-flat": { from: { transform: "rotateY(0deg)" }, to: { transform: "rotateY(-360deg)" } },
      },
      animation: {
        rise: "rise .9s cubic-bezier(0.22,1,0.36,1) both",
        fade: "fade .4s ease both",
        pop: "pop .5s cubic-bezier(0.22,1,0.36,1) both",
        marquee: "marquee 38s linear infinite",
        "spin-slow": "spin 26s linear infinite",
        float: "float 7s ease-in-out infinite",
        blink: "blink 1.1s step-end infinite",
        orbit: "orbit 48s linear infinite",
        "orbit-flat": "orbit-flat 40s linear infinite",
      },
    },
  },
  plugins: [],
};
