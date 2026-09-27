import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Eye, RotateCcw, Save, Plus, Trash2 } from "lucide-react";
import { api, errMsg } from "../../lib/api";
import type { BookingType, Theme } from "../../lib/types";
import { DEFAULT_THEME, PREVIEW_THEME_KEY, applyThemeToDocument, useTheme } from "../../theme/ThemeContext";
import { BODY_FONTS, HEADING_FONTS, MONO_FONTS, googleFontsHref } from "../../lib/fonts";
import { cx } from "../../lib/utils";
import { PageHeader } from "../components/AdminLayout";
import { Btn, Card, Field, Select, TextArea, TextInput, Toggle } from "../components/fields";
import { ImagePicker } from "../components/MediaPicker";

const TABS = ["Profile", "Brand", "Colours & type", "Header", "Booking", "Contact & social", "Footer", "SEO & analytics"] as const;
type Tab = (typeof TABS)[number];
type ObjKeys = { [K in keyof Theme]: Theme[K] extends object ? (Theme[K] extends unknown[] ? never : K) : never }[keyof Theme];
const COLORS: { key: keyof Theme["colors"]; label: string; hint: string }[] = [
  { key: "primary", label: "Primary (sweater green)", hint: "The logo disc, brand buttons, links" }, { key: "sun", label: "Highlight (glasses mustard)", hint: "Marker highlights, stickers, focus rings" },
  { key: "rose", label: "Accent (pink)", hint: "Stickers and tags" }, { key: "wine", label: "Deep accent (wine)", hint: "Inline code and details" },
  { key: "paper", label: "Paper — light mode", hint: "Page background in light mode" }, { key: "night", label: "Night — dark mode", hint: "Page background in dark mode" },
];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const lines = (a: string[] = []) => a.join("\n");
const unlines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const Grid = ({ children }: { children: ReactNode }) => <div className="grid gap-5 md:grid-cols-2">{children}</div>;
const Note = ({ children }: { children: ReactNode }) => <p className="rounded-lg bg-zinc-50 px-4 py-3 text-[13px] leading-relaxed text-zinc-600 ring-1 ring-inset ring-zinc-200 md:col-span-2">{children}</p>;
const H = ({ children }: { children: ReactNode }) => <h3 className="border-t border-zinc-100 pt-5 text-sm font-semibold text-zinc-900 md:col-span-2">{children}</h3>;

function Color({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <div className="flex items-center gap-2"><input type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#000000"} onChange={(e) => onChange(e.target.value)} className="h-10 w-12 cursor-pointer rounded-lg border border-zinc-200 bg-white p-1" /><TextInput value={value} onChange={(e) => onChange(e.target.value)} className="font-mono" /></div>;
}

export default function ThemeSettingsPage() {
  const { theme, reload } = useTheme();
  const [t, setT] = useState<Theme>(theme);
  const [synced, setSynced] = useState(theme);
  const [tab, setTab] = useState<Tab>("Brand");
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  if (theme !== synced) { setSynced(theme); setT(theme); setDirty(false); }

  const up = (patch: Partial<Theme>) => { setT((p) => ({ ...p, ...patch })); setDirty(true); };
  const upN = <K extends ObjKeys>(k: K, patch: Partial<Theme[K]>) => { setT((p) => ({ ...p, [k]: { ...(p[k] as object), ...patch } })); setDirty(true); };
  const b = t.booking;
  const setType = (i: number, patch: Partial<BookingType>) => upN("booking", { types: b.types.map((x, j) => (j === i ? { ...x, ...patch } : x)) });

  const save = async () => { setBusy(true); try { await api.patch("/admin/theme", t); toast.success("Settings saved"); reload(); setDirty(false); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); } };
  const preview = () => { try { localStorage.setItem(PREVIEW_THEME_KEY, JSON.stringify(t)); } catch { /* ignore */ } window.open("/?preview=1", "_blank", "noopener"); };

  return (
    <div>
      <PageHeader eyebrow="Site" title="Design & Settings" description="Logo, colours, fonts, booking hours, contact details and everything shared across the website."
        actions={<>{dirty && <Btn variant="subtle" onClick={() => { setT(theme); applyThemeToDocument(theme); setDirty(false); }}><RotateCcw size={15} />Discard</Btn>}<Btn variant="ghost" onClick={preview}><Eye size={15} />Preview</Btn><Btn onClick={save} disabled={busy || !dirty}><Save size={15} />{busy ? "Saving…" : "Save changes"}</Btn></>} />
      <div className="grid items-start gap-6 lg:grid-cols-[200px_1fr]">
        <nav className="flex gap-1 overflow-x-auto lg:sticky lg:top-6 lg:flex-col">
          {TABS.map((x) => <button key={x} onClick={() => setTab(x)} className={cx("whitespace-nowrap rounded-lg px-3 py-2 text-left text-[13px] font-medium transition", tab === x ? "bg-white text-zinc-950 shadow-[0_1px_2px_rgba(0,0,0,.06),0_0_0_1px_rgba(0,0,0,.05)]" : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900")}>{x}</button>)}
        </nav>
        <Card className="p-6">
          {tab === "Profile" && (
            <Grid>
              <Field label="Full name"><TextInput value={t.profile.name} onChange={(e) => upN("profile", { name: e.target.value })} /></Field>
              <Field label="Short name"><TextInput value={t.profile.shortName} onChange={(e) => upN("profile", { shortName: e.target.value })} /></Field>
              <Field label="Role line" hint="Also used on the spinning stamp in the hero"><TextInput value={t.profile.role} onChange={(e) => upN("profile", { role: e.target.value })} /></Field>
              <Field label="Location"><TextInput value={t.profile.location} onChange={(e) => upN("profile", { location: e.target.value })} /></Field>
              <Field label="GitHub username" hint="Used by the GitHub activity section"><TextInput value={t.profile.github} onChange={(e) => upN("profile", { github: e.target.value })} /></Field>
              <Field label="Email"><TextInput type="email" value={t.profile.email} onChange={(e) => upN("profile", { email: e.target.value })} /></Field>
              <Field label="CV / résumé link (optional)"><TextInput value={t.profile.resumeUrl} onChange={(e) => upN("profile", { resumeUrl: e.target.value })} placeholder="https://… or an uploaded PDF" /></Field>
              <div className="space-y-3"><Toggle checked={t.profile.available} onChange={(v) => upN("profile", { available: v })} label="Available for work" />
                <Field label="Availability text"><TextInput value={t.profile.availabilityText} onChange={(e) => upN("profile", { availabilityText: e.target.value })} /></Field></div>
              <div className="md:col-span-2 rounded-xl border border-zinc-200 p-4"><ImagePicker generate={false} label="Portrait / illustration" value={t.portrait} onChange={(v) => up({ portrait: v })} hint="Transparent PNG. Used in the hero, CTA banners, 404 page and footer." /></div>
            </Grid>
          )}

          {tab === "Brand" && (
            <Grid>
              <Field label="Site name"><TextInput value={t.siteName} onChange={(e) => up({ siteName: e.target.value })} /></Field>
              <Field label="Tagline"><TextInput value={t.tagline} onChange={(e) => up({ tagline: e.target.value })} /></Field>
              <Note>By default the logo is your round mark plus your name, set in the heading font — it adapts to light and dark mode automatically. Upload image logos below only if you want to replace it.</Note>
              <div className="rounded-xl border border-zinc-200 p-4"><ImagePicker generate={false} label="Image logo — light mode (optional)" value={t.logo} onChange={(v) => up({ logo: v })} hint="Leave empty to use mark + name" /></div>
              <div className="rounded-xl border border-zinc-200 p-4"><ImagePicker generate={false} label="Image logo — dark mode (optional)" value={t.logoLight} onChange={(v) => up({ logoLight: v })} /></div>
              <ImagePicker generate={false} label="Round mark / avatar" value={t.mark} onChange={(v) => up({ mark: v })} hint="Square image, shown in a circle: logo, author avatar, admin" />
              <ImagePicker generate={false} label="Favicon" value={t.favicon} onChange={(v) => up({ favicon: v })} hint="Square PNG, at least 64×64" />
            </Grid>
          )}

          {tab === "Colours & type" && (
            <div className="space-y-8">
              <link rel="stylesheet" href={googleFontsHref(t.fonts.heading, t.fonts.body, t.fonts.mono)} />
              <Grid>{COLORS.map((c) => <Field key={c.key} label={c.label} hint={c.hint}><Color value={t.colors[c.key]} onChange={(v) => upN("colors", { [c.key]: v } as Partial<Theme["colors"]>)} /></Field>)}</Grid>
              <Grid>
                <Field label="Heading font"><Select value={t.fonts.heading} onChange={(e) => upN("fonts", { heading: e.target.value })}>{HEADING_FONTS.map((f) => <option key={f}>{f}</option>)}</Select></Field>
                <Field label="Body font"><Select value={t.fonts.body} onChange={(e) => upN("fonts", { body: e.target.value })}>{BODY_FONTS.map((f) => <option key={f}>{f}</option>)}</Select></Field>
                <Field label="Mono font" hint="Labels, stats and code"><Select value={t.fonts.mono} onChange={(e) => upN("fonts", { mono: e.target.value })}>{MONO_FONTS.map((f) => <option key={f}>{f}</option>)}</Select></Field>
                <Field label="Heading weight"><Select value={t.typography.headingWeight} onChange={(e) => upN("typography", { headingWeight: e.target.value })}>{[["600", "Semibold"], ["700", "Bold"], ["750", "Heavy"], ["800", "Extra bold"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
                <Field label={`Base text size — ${t.typography.baseSize}px`}><input type="range" min={14} max={19} value={t.typography.baseSize} onChange={(e) => upN("typography", { baseSize: Number(e.target.value) })} className="w-full accent-zinc-900" /></Field>
                <Field label={`Corner roundness — ${t.typography.radius}px`}><input type="range" min={0} max={24} value={t.typography.radius} onChange={(e) => upN("typography", { radius: Number(e.target.value) })} className="w-full accent-zinc-900" /></Field>
                <Toggle checked={t.typography.italicAccent} onChange={(v) => upN("typography", { italicAccent: v })} label="Marker highlight on accent words" />
                <Toggle checked={t.motion.reveal} onChange={(v) => upN("motion", { reveal: v })} label="Fade sections in while scrolling" />
              </Grid>
              <div className="grid overflow-hidden rounded-xl border-2 border-zinc-950 sm:grid-cols-2" style={{ borderRadius: t.typography.radius + 6 }}>
                {([["Light", t.colors.paper, "#111010"], ["Dark", t.colors.night, "#F3EEE4"]] as const).map(([label, bg, ink]) => (
                  <div key={label} className="p-6" style={{ background: bg, color: ink }}>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] opacity-60" style={{ fontFamily: `"${t.fonts.mono}"` }}>{label} mode</p>
                    <p className="mt-3 text-3xl leading-[1.02]" style={{ fontFamily: `"${t.fonts.heading}"`, fontWeight: Number(t.typography.headingWeight), letterSpacing: "-0.035em" }}>I build software that works <span style={{ background: `linear-gradient(transparent 58%, ${t.colors.sun} 58%, ${t.colors.sun} 92%, transparent 92%)`, color: ink }}>beyond the interface.</span></p>
                    <p className="mt-3 text-sm opacity-70" style={{ fontFamily: `"${t.fonts.body}"` }}>APIs, cloud infrastructure and AI-powered products.</p>
                    <div className="mt-5 flex flex-wrap items-center gap-2">
                      <span className="rounded-full px-4 py-2 text-[13px] font-semibold" style={{ background: ink, color: bg, border: `2px solid ${ink}`, boxShadow: `3px 3px 0 ${ink}` }}>View projects →</span>
                      <span className="rounded-full px-3 py-1 text-[11px] font-semibold uppercase" style={{ background: t.colors.sun, color: "#111010", border: "2px solid #111010" }}>TypeScript</span>
                      <span className="rounded-full px-3 py-1 text-[11px] font-semibold uppercase" style={{ background: t.colors.rose, color: "#111010", border: "2px solid #111010" }}>AWS</span>
                      <span className="h-8 w-8 rounded-full" style={{ background: t.colors.primary, border: `2px solid ${ink}` }} />
                    </div>
                  </div>
                ))}
              </div>
              <Btn variant="ghost" onClick={() => up({ colors: { ...DEFAULT_THEME.colors }, fonts: { ...DEFAULT_THEME.fonts }, typography: { ...DEFAULT_THEME.typography } })}><RotateCcw size={14} />Restore the illustration palette</Btn>
            </div>
          )}

          {tab === "Header" && (
            <Grid>
              <Field label="Main button label"><TextInput value={t.header.ctaLabel} onChange={(e) => upN("header", { ctaLabel: e.target.value })} /></Field>
              <Field label="Main button link"><TextInput value={t.header.ctaHref} onChange={(e) => upN("header", { ctaHref: e.target.value })} /></Field>
              <Field label="Second link label"><TextInput value={t.header.secondaryLabel} onChange={(e) => upN("header", { secondaryLabel: e.target.value })} /></Field>
              <Field label="Second link"><TextInput value={t.header.secondaryHref} onChange={(e) => upN("header", { secondaryHref: e.target.value })} /></Field>
              <H>Announcement bar</H>
              <div className="md:col-span-2"><Toggle checked={t.announcement.show} onChange={(v) => upN("announcement", { show: v })} label="Show a thin announcement bar above the menu" /></div>
              <Field label="Label"><TextInput value={t.announcement.label} onChange={(e) => upN("announcement", { label: e.target.value })} placeholder="New" /></Field>
              <Field label="Link"><TextInput value={t.announcement.href} onChange={(e) => upN("announcement", { href: e.target.value })} /></Field>
              <Field label="Text" className="md:col-span-2"><TextInput value={t.announcement.text} onChange={(e) => upN("announcement", { text: e.target.value })} /></Field>
              <Note>Menu links are managed under <strong>Menus</strong>.</Note>
            </Grid>
          )}

          {tab === "Booking" && (
            <Grid>
              <div className="md:col-span-2"><Toggle checked={b.enabled} onChange={(v) => upN("booking", { enabled: v })} label="Accept online bookings" /></div>
              <Field label="Title"><TextInput value={b.title} onChange={(e) => upN("booking", { title: e.target.value })} /></Field>
              <Field label="Time zone" hint="e.g. Africa/Lagos"><TextInput value={b.timezone} onChange={(e) => upN("booking", { timezone: e.target.value })} /></Field>
              <Field label="Introduction" className="md:col-span-2"><TextArea rows={2} value={b.intro} onChange={(e) => upN("booking", { intro: e.target.value })} /></Field>
              <H>Availability</H>
              <div className="md:col-span-2"><span className="mb-1.5 block text-xs font-semibold text-zinc-600">Working days</span><div className="flex flex-wrap gap-1.5">{DAYS.map((d, i) => <button key={d} type="button" onClick={() => upN("booking", { workingDays: b.workingDays.includes(i) ? b.workingDays.filter((x) => x !== i) : [...b.workingDays, i].sort() })} className={cx("w-12 rounded-lg border py-2 text-xs font-semibold", b.workingDays.includes(i) ? "border-zinc-950 bg-zinc-950 text-white" : "border-zinc-200 text-zinc-500")}>{d}</button>)}</div></div>
              <Field label="Day starts (hour, 24h)"><TextInput type="number" min={0} max={23} value={b.startHour} onChange={(e) => upN("booking", { startHour: Number(e.target.value) })} /></Field>
              <Field label="Day ends (hour, 24h)"><TextInput type="number" min={1} max={24} value={b.endHour} onChange={(e) => upN("booking", { endHour: Number(e.target.value) })} /></Field>
              <Field label="Slot length (minutes)"><Select value={b.slotMinutes} onChange={(e) => upN("booking", { slotMinutes: Number(e.target.value) })}>{[15, 20, 30, 45, 60, 90].map((n) => <option key={n} value={n}>{n}</option>)}</Select></Field>
              <Field label="Minimum notice (hours)"><TextInput type="number" min={0} value={b.leadHours} onChange={(e) => upN("booking", { leadHours: Number(e.target.value) })} /></Field>
              <Field label="Book up to (days ahead)"><TextInput type="number" min={1} max={365} value={b.maxDaysAhead} onChange={(e) => upN("booking", { maxDaysAhead: Number(e.target.value) })} /></Field>
              <Field label="Days off" hint="One date per line (YYYY-MM-DD) — holidays, leave"><TextArea rows={3} value={lines(b.blockedDates)} onChange={(e) => upN("booking", { blockedDates: unlines(e.target.value) })} /></Field>
              <H>What people can book</H>
              <div className="space-y-3 md:col-span-2">
                {b.types.map((x, i) => (
                  <div key={i} className="grid gap-3 rounded-xl border border-zinc-200 p-4 md:grid-cols-[1fr_1fr_90px_110px_auto]">
                    <TextInput value={x.label} onChange={(e) => setType(i, { label: e.target.value })} placeholder="Label" />
                    <TextInput value={x.key} onChange={(e) => setType(i, { key: e.target.value.replace(/[^a-z0-9-]/gi, "").toLowerCase() })} placeholder="key (for links)" className="font-mono" />
                    <TextInput type="number" value={x.duration} onChange={(e) => setType(i, { duration: Number(e.target.value) })} title="Minutes" />
                    <TextInput value={x.icon} onChange={(e) => setType(i, { icon: e.target.value })} placeholder="icon" />
                    <Btn variant="ghost" onClick={() => upN("booking", { types: b.types.filter((_, j) => j !== i) })} title="Remove"><Trash2 size={14} /></Btn>
                    <TextInput className="md:col-span-5" value={x.description} onChange={(e) => setType(i, { description: e.target.value })} placeholder="Short description" />
                  </div>
                ))}
                <Btn variant="ghost" onClick={() => upN("booking", { types: [...b.types, { key: "new-type", label: "New booking type", description: "", duration: 30, icon: "calendar" }] })}><Plus size={14} />Add a booking type</Btn>
              </div>
              <Field label="Meeting options" hint="One per line"><TextArea rows={4} value={lines(b.meetingModes)} onChange={(e) => upN("booking", { meetingModes: unlines(e.target.value) })} /></Field>
              <Field label="Budget options" hint="One per line"><TextArea rows={4} value={lines(b.budgets)} onChange={(e) => upN("booking", { budgets: unlines(e.target.value) })} /></Field>
              <Field label="Timeline options" hint="One per line"><TextArea rows={4} value={lines(b.timelines)} onChange={(e) => upN("booking", { timelines: unlines(e.target.value) })} /></Field>
              <div className="space-y-4"><Field label="Success title"><TextInput value={b.successTitle} onChange={(e) => upN("booking", { successTitle: e.target.value })} /></Field><Field label="Success message"><TextArea rows={3} value={b.successMessage} onChange={(e) => upN("booking", { successMessage: e.target.value })} /></Field></div>
              <Note>Link straight to a booking type from anywhere: <code className="rounded bg-white px-1">/book?type=web-design</code>. Booking notifications go to the email in <strong>Contact & social</strong>.</Note>
            </Grid>
          )}

          {tab === "Contact & social" && (
            <Grid>
              <Field label="Email" hint="Also receives booking and message notifications"><TextInput type="email" value={t.contactInfo.email} onChange={(e) => upN("contactInfo", { email: e.target.value })} /></Field>
              <Field label="Support email"><TextInput value={t.contactInfo.supportEmail} onChange={(e) => upN("contactInfo", { supportEmail: e.target.value })} /></Field>
              <Field label="Phone"><TextInput value={t.contactInfo.phone} onChange={(e) => upN("contactInfo", { phone: e.target.value })} /></Field>
              <Field label="Opening hours"><TextInput value={t.contactInfo.hours} onChange={(e) => upN("contactInfo", { hours: e.target.value })} /></Field>
              <Field label="WhatsApp number" hint="International format, e.g. +2348012345678"><TextInput value={t.contactInfo.whatsapp} onChange={(e) => upN("contactInfo", { whatsapp: e.target.value })} /></Field>
              <Field label="Address" hint="Line breaks are kept"><TextArea rows={3} value={t.contactInfo.address} onChange={(e) => upN("contactInfo", { address: e.target.value })} /></Field>
              <Field label="Google Maps embed link" className="md:col-span-2"><TextInput value={t.contactInfo.mapEmbedUrl} onChange={(e) => upN("contactInfo", { mapEmbedUrl: e.target.value })} /></Field>
              <Field label="Message subjects" hint="One per line — options in the contact form" className="md:col-span-2"><TextArea rows={4} value={lines(t.contactSubjects)} onChange={(e) => up({ contactSubjects: unlines(e.target.value) })} /></Field>
              <H>Social links (leave empty to hide)</H>
              {(Object.keys(t.socialLinks) as (keyof Theme["socialLinks"])[]).map((k) => <Field key={k} label={k === "x" ? "X (Twitter)" : k[0].toUpperCase() + k.slice(1)}><TextInput placeholder="https://…" value={t.socialLinks[k]} onChange={(e) => upN("socialLinks", { [k]: e.target.value } as Partial<Theme["socialLinks"]>)} /></Field>)}
            </Grid>
          )}

          {tab === "Footer" && (
            <Grid>
              <Field label="About text" className="md:col-span-2"><TextArea rows={3} value={t.footer.about} onChange={(e) => upN("footer", { about: e.target.value })} /></Field>
              <Field label="Copyright" hint="{year} becomes the current year" className="md:col-span-2"><TextInput value={t.footer.copyright} onChange={(e) => upN("footer", { copyright: e.target.value })} /></Field>
              <div className="md:col-span-2"><Toggle checked={t.footer.showNewsletter} onChange={(v) => upN("footer", { showNewsletter: v })} label="Show the newsletter signup in the footer" /></div>
              <Field label="Newsletter title"><TextInput value={t.footer.newsletterTitle} onChange={(e) => upN("footer", { newsletterTitle: e.target.value })} /></Field>
              <Field label="Newsletter text"><TextInput value={t.footer.newsletterText} onChange={(e) => upN("footer", { newsletterText: e.target.value })} /></Field>
            </Grid>
          )}

          {tab === "SEO & analytics" && (
            <Grid>
              <Field label="Default description" className="md:col-span-2"><TextArea rows={3} value={t.seo.metaDescription} onChange={(e) => upN("seo", { metaDescription: e.target.value })} /></Field>
              <Field label="Title suffix" hint="Added after page titles: “Work · Anas Yakubu”"><TextInput value={t.seo.titleSuffix} onChange={(e) => upN("seo", { titleSuffix: e.target.value })} /></Field>
              <ImagePicker label="Default share image" value={t.seo.ogImage} onChange={(v) => upN("seo", { ogImage: v })} />
              <H>Visitor analytics</H>
              <Toggle checked={t.analytics.enabled} onChange={(v) => upN("analytics", { enabled: v })} label="Record visits for Admin → Analytics" />
              <Toggle checked={t.analytics.respectDoNotTrack} onChange={(v) => upN("analytics", { respectDoNotTrack: v })} label="Skip visitors whose browser sends “Do Not Track”" />
              <Note>Location (country, region, city) is worked out on the server from the visitor's IP address. Mention analytics in your privacy policy — the built-in Privacy page already does.</Note>
            </Grid>
          )}
        </Card>
      </div>
    </div>
  );
}
