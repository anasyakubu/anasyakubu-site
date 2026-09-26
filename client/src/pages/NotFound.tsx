import { Link } from "react-router-dom";
import { useSeo } from "../components/site/ui";
import { useTheme } from "../theme/ThemeContext";
import { assetUrl } from "../lib/api";

export default function NotFound() {
  useSeo("Page not found");
  const { theme } = useTheme();
  return (
    <section className="grain relative flex min-h-[78vh] items-center overflow-hidden py-16">
      <div className="dl-container relative z-[2] grid items-center gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div>
          <p className="dl-eyebrow">Error 404 · route not found</p>
          <h1 className="dl-h1 mt-6">This endpoint <span className="dl-accent">returned nothing.</span></h1>
          <pre className="mt-6 inline-block rounded-xl border-2 border-ink bg-[#151413] px-4 py-3 font-mono text-[13px] text-[#EDE7DB] shadow-hard"><span className="text-[#F2A91E]">GET</span> {window.location.pathname} <span className="text-[#F07C9A]">→ 404</span></pre>
          <p className="dl-lead mt-6">The link may be old or mistyped. Try one of these instead.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/" className="dl-btn-primary">Back home</Link>
            <Link to="/work" className="dl-btn-secondary">Work</Link>
            <Link to="/writing" className="dl-btn-secondary">Writing</Link>
            <Link to="/contact" className="dl-btn-secondary">Contact</Link>
          </div>
        </div>
        <div className="relative mx-auto aspect-square w-full max-w-sm">
          <div className="absolute inset-[8%] rounded-full border-2 border-ink bg-rose shadow-hard-lg" />
          <img src={assetUrl(theme.portrait)} alt="" className="absolute bottom-0 left-1/2 w-[95%] -translate-x-[45%] rotate-[-4deg]" />
        </div>
      </div>
    </section>
  );
}
