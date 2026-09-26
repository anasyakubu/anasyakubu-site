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
        // Brand (from the illustration)
        primary: { DEFAULT: v("dl-primary"), dark: v("dl-primary-dark"), soft: v("dl-primary-soft") },
        sun: v("dl-sun"), rose: v("dl-rose"), wine: v("dl-wine"),
        // The admin panel is written with zinc/white; remapping them makes it follow dark mode too.
        zinc: scale("zinc"),
        white: v("white"),
        "on-ink": v("on-ink"),
      },
      fontFamily: {
        sans: ["var(--dl-font-body)", "Instrument Sans", "ui-sans-serif", "system-ui", "sans-serif"],
        heading: ["var(--dl-font-heading)", "Bricolage Grotesque", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--dl-font-mono)", "JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      maxWidth: { site: "76rem" },
      boxShadow: {
        hard: "4px 4px 0 0 rgb(var(--ink))",
        "hard-sm": "3px 3px 0 0 rgb(var(--ink))",
        "hard-lg": "8px 8px 0 0 rgb(var(--ink))",
        soft: "0 1px 2px rgb(var(--shadow) / .06), 0 8px 24px -12px rgb(var(--shadow) / .18)",
      },
      transitionTimingFunction: { out: "cubic-bezier(0.22, 1, 0.36, 1)" },
      keyframes: {
        rise: { from: { opacity: "0", transform: "translateY(16px)" }, to: { opacity: "1", transform: "none" } },
        fade: { from: { opacity: "0" }, to: { opacity: "1" } },
        pop: { from: { opacity: "0", transform: "translateY(12px) scale(.98)" }, to: { opacity: "1", transform: "none" } },
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
        spin: { to: { transform: "rotate(360deg)" } },
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-8px)" } },
        blink: { "0%,100%": { opacity: "1" }, "50%": { opacity: "0" } },
      },
      animation: {
        rise: "rise .7s cubic-bezier(0.22,1,0.36,1) both",
        fade: "fade .4s ease both",
        pop: "pop .45s cubic-bezier(0.22,1,0.36,1) both",
        marquee: "marquee 38s linear infinite",
        "spin-slow": "spin 26s linear infinite",
        float: "float 6s ease-in-out infinite",
        blink: "blink 1.1s step-end infinite",
      },
    },
  },
  plugins: [],
};
