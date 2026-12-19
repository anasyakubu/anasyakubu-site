import { useEffect, useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { api, setToken, errMsg, assetUrl } from "../../lib/api";
import { useAdminAuth } from "../components/auth";
import { useTheme } from "../../theme/ThemeContext";
import { SEO } from "../../seo/config";
import { inputCls } from "../components/fields";
import { cx } from "../../lib/utils";

const host = (() => { try { return new URL(SEO.siteUrl).host; } catch { return ""; } })();

export default function Login() {
  const { user, setUser } = useAdminAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { document.title = `Sign in · ${theme.siteName} Studio`; }, [theme.siteName]);
  if (user) return <Navigate to="/admin" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr(""); setBusy(true);
    try {
      const r = await api.post("/admin/auth/login", { email, password });
      setToken(r.data.token);
      setUser({ id: r.data.id, name: r.data.name, email: r.data.email, role: r.data.role });
      navigate("/admin", { replace: true });
    } catch (e2) { setErr(errMsg(e2)); } finally { setBusy(false); }
  };

  return (
    <div className="grid min-h-screen bg-paper p-3 font-sans text-ink lg:grid-cols-[1fr_minmax(420px,.9fr)] lg:gap-3">
      {/* Form */}
      <div className="flex flex-col px-5 py-6 sm:px-10 lg:px-16">
        <div className="flex items-center gap-3">
          <img src={assetUrl(theme.mark)} alt="" className="h-10 w-10 rounded-full bg-primary object-cover" />
          <span className="font-heading text-[17px] tracking-[-.02em]">{theme.siteName} <span className="text-muted">Studio</span></span>
        </div>

        <form onSubmit={submit} className="my-auto w-full max-w-[400px] animate-rise py-12">
          <h1 className="font-heading text-[2.8rem] leading-[.98] tracking-[-.045em]">Sign in to<span className="block text-muted">your studio.</span></h1>
          <p className="mt-4 text-[15px] leading-relaxed text-muted">Edit pages, publish writing and projects, answer bookings and messages.</p>

          <div className="mt-10 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium">Email</span>
              <input type="email" required autoFocus autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={cx(inputCls, "h-12 text-[15px]")} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium">Password</span>
              <span className="relative block">
                <input type={show ? "text" : "password"} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={cx(inputCls, "h-12 pr-12 text-[15px]")} />
                <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full p-2 text-muted hover:bg-ink/5 hover:text-ink">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
              </span>
            </label>
          </div>
          {err && <p role="alert" className="mt-4 rounded-xl bg-[#C8352E]/10 px-4 py-3 text-sm text-[#B02C26] dark:text-[#FF8A80]">{err}</p>}
          <button type="submit" disabled={busy} className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink text-[15px] font-medium text-paper transition hover:bg-ink/85 active:scale-[.99] disabled:opacity-60">
            {busy ? <><Loader2 size={16} className="animate-spin" />Signing in…</> : <>Sign in<ArrowRight size={16} /></>}
          </button>
          <p className="mt-6 text-[13px] leading-relaxed text-muted">Forgot your password? A superadmin can reset it under Admin users.</p>
        </form>

        <a href="/" className="text-[13px] text-muted hover:text-ink">← Back to {host || "the website"}</a>
      </div>

      {/* The portrait on the site's green, as on the social cards */}
      <div className="relative hidden overflow-hidden rounded-[28px] bg-primary lg:block" aria-hidden="true">
        <div className="absolute inset-0" style={{ backgroundImage: "radial-gradient(rgb(255 255 255 / .16) 1.4px, transparent 1.6px)", backgroundSize: "18px 18px" }} />
        <p className="absolute left-7 top-6 text-[14px] text-white/80">{host}</p>
        <img src={assetUrl(theme.portrait)} alt="" className="absolute bottom-0 left-1/2 w-[118%] max-w-none -translate-x-[58%]" />
      </div>
    </div>
  );
}
