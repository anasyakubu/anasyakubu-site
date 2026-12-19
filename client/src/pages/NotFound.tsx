import { Link, useLocation } from "react-router-dom";
import { Chip } from "../components/site/ui";
import { useSeo } from "../seo/useSeo";
import { notFoundMeta } from "../seo/meta";
import { useTheme } from "../theme/ThemeContext";
import { assetUrl } from "../lib/api";

export default function NotFound() {
  const { theme } = useTheme();
  const { pathname } = useLocation();
  useSeo(notFoundMeta(theme, pathname));
  return (
    <section className="relative flex min-h-[88vh] items-center overflow-hidden pb-16 pt-32">
      <div className="dl-container grid items-center gap-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div>
          <p className="dl-eyebrow">Error 404</p>
          <h1 className="dl-h1 mt-7">This page <span className="dl-accent">doesn't exist.</span></h1>
          <pre className="mt-7 inline-block rounded-[14px] bg-[#0E0E0E] px-4 py-3 font-mono text-[13px] text-[#ECECE8]"><span className="text-[#F2A91E]">GET</span> {pathname} <span className="text-[#F07C9A]">404 Not Found</span></pre>
          <p className="dl-lead mt-7">The link may be old or mistyped. These pages are a good place to start.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/" className="group dl-btn-primary">Go to the homepage<Chip /></Link>
            <Link to="/work" className="dl-btn-secondary">Work</Link>
            <Link to="/writing" className="dl-btn-secondary">Writing</Link>
            <Link to="/contact" className="dl-btn-secondary">Contact</Link>
          </div>
        </div>
        <div className="relative mx-auto aspect-[4/4.4] w-full max-w-sm overflow-hidden rounded-card bg-rose">
          <div className="dl-dots absolute inset-0 opacity-30" />
          <img src={assetUrl(theme.portrait)} alt="" className="absolute bottom-0 left-1/2 w-[95%] -translate-x-[45%] rotate-[-4deg] animate-float" />
        </div>
      </div>
    </section>
  );
}
