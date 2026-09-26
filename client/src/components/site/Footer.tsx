import { Link } from "react-router-dom";
import { useNav } from "../../hooks/useNav";
import { useTheme } from "../../theme/ThemeContext";
import { Arrow, Logo, SmartLink, SocialIcons } from "./ui";
import { NewsletterForm } from "./Newsletter";
import { ThemeToggle } from "./ThemeToggle";
import type { NavItem } from "../../lib/types";

export function Footer() {
  const { theme } = useTheme();
  const { nav } = useNav();
  const ft = theme.footer;
  const email = theme.contactInfo?.email || theme.profile?.email;
  const col = (title: string, items: NavItem[]) => items.length > 0 && (
    <div>
      <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">{title}</p>
      <ul className="space-y-2.5">{items.filter((i) => i.isVisible !== false).map((i) => <li key={i._id}><SmartLink href={i.href} className="font-medium text-ink/80 underline-offset-4 transition hover:text-ink hover:underline">{i.label}</SmartLink></li>)}</ul>
    </div>
  );
  return (
    <footer className="tone-ink grain relative mt-auto overflow-hidden">
      <div className="relative z-[2]">
        <div className="dl-container grid gap-12 pb-12 pt-20 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:pt-28">
          <div>
            <p className="dl-eyebrow">Let's build something</p>
            <h2 className="mt-5 text-[2.8rem] leading-[1.02] sm:text-6xl lg:text-[5.2rem]">Got an idea? <span className="dl-accent">Let's ship it.</span></h2>
            {email && <a href={`mailto:${email}`} className="group mt-8 inline-flex items-center gap-3 break-all font-heading text-2xl font-bold underline decoration-sun decoration-[3px] underline-offset-8 sm:text-3xl">{email}<Arrow className="h-5 w-5" /></a>}
            <SocialIcons className="mt-8" />
          </div>
          <div className="space-y-8 lg:pt-4">
            {ft?.showNewsletter && (
              <div className="rounded-[var(--dl-radius)] border-2 border-ink bg-surface p-6 shadow-hard">
                <p className="font-heading text-xl font-bold">{ft.newsletterTitle}</p>
                <p className="mt-1.5 text-sm text-muted">{ft.newsletterText}</p>
                <NewsletterForm className="mt-5" />
              </div>
            )}
            <div className="grid grid-cols-2 gap-8">{col("Explore", nav?.footerUseful || [])}{col("More", nav?.footerResources || [])}</div>
          </div>
        </div>
        <div className="dl-container flex flex-col gap-5 border-t-2 border-ink/15 py-7 sm:flex-row sm:items-center sm:justify-between">
          <Link to="/" className="group" aria-label="Home"><Logo size="sm" /></Link>
          <p className="max-w-md text-sm text-muted">{ft?.about}</p>
          <div className="flex items-center gap-4"><ThemeToggle /><Link to="/admin" className="font-mono text-[11px] uppercase tracking-wider text-muted hover:text-ink">Admin</Link></div>
        </div>
        <div className="dl-container pb-8 font-mono text-[11px] text-muted">{(ft?.copyright || "").replace("{year}", String(new Date().getFullYear()))}</div>
      </div>
    </footer>
  );
}
