import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { api, setToken, errMsg, assetUrl } from "../../lib/api";
import { useAdminAuth } from "../components/auth";
import { useTheme } from "../../theme/ThemeContext";
import { Logo } from "../../components/site/ui";

export default function Login() {
  const { user, setUser } = useAdminAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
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
    <div className="grid min-h-screen bg-paper font-sans lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <div className="tone-green grain relative hidden overflow-hidden border-r-2 border-zinc-950 p-12 lg:flex lg:flex-col">
        <div className="relative z-[2]"><Logo /></div>
        <div className="relative z-[2] mt-auto max-w-md space-y-5">
          <p className="dl-eyebrow">Content studio</p>
          <h1 className="text-[2.8rem] leading-[1] text-ink">Your portfolio, <span className="dl-accent">your way.</span></h1>
          <p className="text-[15px] leading-relaxed text-muted">Projects, writing with code, pages, bookings and visitor analytics for {theme.siteName} — all in one place.</p>
        </div>
        <div className="absolute -right-10 bottom-0 z-[1] w-[46%]">
          <div className="absolute inset-x-[6%] bottom-[8%] aspect-square rounded-full border-2 border-[#111010] bg-sun" />
          <img src={assetUrl(theme.portrait)} alt="" className="relative w-full" />
        </div>
      </div>

      {/* Form */}
      <div className="relative flex items-center justify-center p-6 sm:p-12">
        <div className="dl-grid-bg pointer-events-none absolute inset-0 lg:hidden" />
        <form onSubmit={submit} className="relative w-full max-w-[380px] animate-rise">
          <img src={assetUrl(theme.mark)} alt="" className="mb-8 h-14 w-14 rounded-full border-2 border-zinc-950" />
          <h2 className="text-2xl font-bold tracking-tight text-zinc-950">Welcome back</h2>
          <p className="mt-1.5 text-sm text-zinc-500">Sign in to manage {theme.siteName}.</p>
          <div className="mt-8 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-zinc-600">Email</span>
              <span className="relative block"><Mail size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input type="email" required autoFocus autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="dl-input !pl-9" placeholder="you@email.com" /></span>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-zinc-600">Password</span>
              <span className="relative block"><Lock size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input type={show ? "text" : "password"} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="dl-input !px-9" placeholder="••••••••" />
                <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-zinc-400 hover:text-zinc-700">{show ? <EyeOff size={15} /> : <Eye size={15} />}</button></span>
            </label>
          </div>
          {err && <p className="mt-4 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-700 ring-1 ring-inset ring-red-200">{err}</p>}
          <button type="submit" disabled={busy} className="dl-btn-primary mt-6 w-full !py-3">{busy ? <><Loader2 size={15} className="animate-spin" />Signing in…</> : "Sign in"}</button>
          <p className="mt-8 text-center text-xs text-zinc-400">Forgot your password? Ask a superadmin to reset it under <span className="font-medium text-zinc-500">Admin users</span>.</p>
        </form>
      </div>
    </div>
  );
}
