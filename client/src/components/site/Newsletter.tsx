import { useState, type FormEvent } from "react";
import { api, errMsg } from "../../lib/api";
import { cx } from "../../lib/utils";
import { Icon } from "../ui/Icon";

/** Email signup → Admin → Subscribers. */
export function NewsletterForm({ buttonLabel = "Subscribe", source = "footer", className }: { dark?: boolean; buttonLabel?: string; source?: string; className?: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { setError("Enter a valid email address."); return; }
    setState("busy"); setError("");
    try { await api.post("/subscribe", { email, source }); setState("done"); }
    catch (err) { setError(errMsg(err)); setState("idle"); }
  };
  if (state === "done") return <p className={cx("flex items-center gap-2 font-medium text-ink", className)}><Icon name="circle-check" size={18} className="text-emerald-500" />You're in — talk soon.</p>;
  return (
    <form onSubmit={submit} className={cx("w-full", className)} noValidate>
      <div className="flex gap-1.5 rounded-full border-2 border-ink bg-surface p-1.5 shadow-hard-sm focus-within:shadow-hard">
        <label className="sr-only" htmlFor={`nl-${source}`}>Email address</label>
        <input id={`nl-${source}`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" autoComplete="email"
          className="min-w-0 flex-1 bg-transparent px-3 text-[15px] text-ink outline-none placeholder:text-muted/70" />
        <button type="submit" disabled={state === "busy"} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper transition hover:bg-primary hover:text-[#FFFCF6] disabled:opacity-60">
          {state === "busy" ? "…" : buttonLabel}<Icon name="arrow-right" size={15} strokeWidth={2.2} />
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-rose">{error}</p>}
    </form>
  );
}
