import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useNav } from "../../hooks/useNav";
import { useTheme } from "../../theme/ThemeContext";
import { Arrow, Chip, SmartLink, SocialIcons, useScrollProgress } from "./ui";
import { NewsletterForm } from "./Newsletter";
import { ThemeToggle } from "./ThemeToggle";
import type { NavItem } from "../../lib/types";

/** The time where Anas is, so visitors know when a reply is likely. */
function LocalTime({ zone, place }: { zone: string; place: string }) {
  const fmt = () => { try { return new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: zone }); } catch { return ""; } };
  // Rendered after mount so the prerendered HTML never contains the build machine's time.
  const [t, setT] = useState("");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setT(fmt()); const id = window.setInterval(() => setT(fmt()), 15000); return () => window.clearInterval(id); }, [zone]);
  if (!t) return null;
  return <span className="inline-flex items-center gap-2 text-sm text-muted"><span className="font-mono tabular-nums text-ink">{t}</span>in {place}</span>;
}

export function Footer() {
  const { theme } = useTheme();
  const { nav } = useNav();
  const ft = theme.footer;
  const email = theme.contactInfo?.email || theme.profile?.email;
  const name = theme.profile?.name || theme.siteName;
  const [ref, p] = useScrollProgress<HTMLDivElement>("enter");
  const col = (title: string, items: NavItem[]) => items.length > 0 && (
    <div>
      <p className="mb-4 text-sm text-muted">{title}</p>
      <ul className="space-y-2">{items.filter((i) => i.isVisible !== false).map((i) => <li key={i._id}><SmartLink href={i.href} className="text-[15px] font-medium text-ink/85 transition hover:text-ink">{i.label}</SmartLink></li>)}</ul>
    </div>
  );
  return (
    <footer className="relative mt-auto overflow-hidden bg-paper pt-6">
      <div className="dl-container">
        <div className="dl-card overflow-hidden">
          <div className="grid gap-12 p-7 sm:p-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:p-14">
            <div>
              <h2 className="dl-h2 max-w-xl">Got an idea? <span className="dl-accent">Let's ship it.</span></h2>
              {ft?.about && <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted">{ft.about}</p>}
              <div className="mt-8 flex flex-wrap items-center gap-3">
                {email && <a href={`mailto:${email}`} className="group dl-btn-primary">{email}<Chip /></a>}
                <Link to="/book" className="dl-btn-secondary">Book a call</Link>
              </div>
              <SocialIcons className="mt-8" />
            </div>
            <div className="space-y-10">
              {ft?.showNewsletter && (
                <div>
                  <p className="font-heading text-xl font-medium tracking-[-0.02em]">{ft.newsletterTitle}</p>
                  <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{ft.newsletterText}</p>
                  <NewsletterForm className="mt-5" />
                </div>
              )}
              <div className="grid grid-cols-2 gap-8">{col("Explore", nav?.footerUseful || [])}{col("More", nav?.footerResources || [])}</div>
            </div>
          </div>
          <div className="flex flex-col gap-4 border-t border-ink/[.07] px-7 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-10 lg:px-14">
            <LocalTime zone={theme.booking?.timezone || "Africa/Lagos"} place={(theme.profile?.location || "Kano").split(",")[0]} />
            <p className="text-sm text-muted">{(ft?.copyright || "").replace("{year}", String(new Date().getFullYear()))}</p>
            <div className="flex items-center gap-4"><ThemeToggle /><Link to="/admin" className="text-sm text-muted transition hover:text-ink">Admin</Link></div>
          </div>
        </div>
      </div>
      {/* Oversized name, rising into place as the footer scrolls in */}
      <div ref={ref} aria-hidden className="pointer-events-none select-none overflow-hidden px-3 pt-6">
        <p className="whitespace-nowrap text-center font-heading font-semibold leading-[.78] tracking-[-0.06em] text-ink"
          style={{ fontSize: "clamp(3rem, 15.5vw, 17rem)", transform: `translateY(${(1 - p) * 45}%)`, opacity: 0.08 + p * 0.92 }}>
          {name}
        </p>
      </div>
      <a href="#main" className="sr-only focus:not-sr-only">Back to top <Arrow /></a>
    </footer>
  );
}
